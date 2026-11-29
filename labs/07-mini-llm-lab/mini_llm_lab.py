"""第 12–15 周的小模型实验。"""

import json
import platform
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

GROUP = 16
NF4 = np.array([-1, -.6961928, -.5250731, -.3949175, -.2844414, -.1847734,
                -.09105, 0, .0795803, .1609302, .2461123, .3379152, .4407098,
                .5626170, .7229568, 1.0])


def pack_nf4(matrix):
    flat = matrix.ravel()
    blocks = np.pad(flat, (0, -len(flat) % GROUP)).reshape(-1, GROUP)
    scales = np.maximum(np.max(np.abs(blocks), axis=1), 1e-12).astype(np.float32)
    codes = np.abs(blocks[..., None] / scales[:, None, None] - NF4).argmin(axis=-1)
    codes = codes.astype(np.uint8).ravel()
    return codes[::2] | (codes[1::2] << 4), scales


def unpack_nf4(packed, scales, shape):
    codes = np.empty(2 * packed.size, dtype=np.uint8)
    codes[::2], codes[1::2] = packed & 15, packed >> 4
    return (NF4[codes].reshape(-1, GROUP) * scales[:, None]).ravel()[:np.prod(shape)].reshape(shape)


def fit_adapter(X, target, frozen, *, rank=1, steps=200):
    A = np.random.default_rng(42).normal(0, 0.2, size=(rank, frozen.shape[1]))
    B = np.zeros((frozen.shape[0], rank))
    history = []
    for update in range(steps + 1):
        residual = X @ (frozen + B @ A).T - target
        if update % 40 == 0:
            history.append([update, round(float(np.mean(residual ** 2)), 6)])
        if update < steps:
            dW = 2 * residual.T @ X / residual.size
            dA, dB = B.T @ dW, dW @ A.T
            A -= 0.15 * dA
            B -= 0.15 * dB
    return {"loss": history, "delta_rank": int(np.linalg.matrix_rank(B @ A)),
            "A": A.shape, "B": B.shape, "trained": A.size + B.size}


def lora_report():
    rng = np.random.default_rng(42)
    frozen = rng.normal(0, 0.4, size=(4, 6))
    X = rng.normal(size=(64, 6))
    target = X @ (frozen + np.outer([.5, -.4, .3, .6], [.2, .4, .1, -.3, .6, -.5])).T
    packed, scales = pack_nf4(frozen)
    quantized = unpack_nf4(packed, scales, frozen.shape)
    return {
        "seed": 42, "steps_per_run": 200, "examples": len(X), "dense_parameters": frozen.size,
        "lora": fit_adapter(X, target, frozen),
        "nf4_lora": fit_adapter(X, target, quantized),
        "frozen_nf4_bytes_with_scales": packed.nbytes + scales.nbytes,
        "frozen_fp64_bytes": frozen.nbytes, "provider_fee": 0,
    }


def dpo_report():
    # 每对是同一提示词下两个候选回答的索引。起点与参考策略完全相同。
    pairs = np.array([(0, 1), (0, 2), (2, 1)])
    reference = np.array([0.2, 0.5, -0.3])
    scores = reference.copy()
    chosen, rejected = pairs.T
    anchor = reference[chosen] - reference[rejected]
    beta = 0.5
    history = []
    for step in range(141):
        relative = beta * (scores[chosen] - scores[rejected] - anchor)
        if step % 35 == 0:
            history.append([step, round(float(np.logaddexp(0, -relative).mean()), 6)])
        if step < 140:
            derivative = -beta * np.exp(-np.logaddexp(0, relative)) / len(pairs)
            grad = np.zeros_like(scores)
            np.add.at(grad, chosen, derivative)
            np.add.at(grad, rejected, -derivative)
            scores -= 0.4 * grad
    # 仅用于对照 GRPO 的组内奖励标准化。
    rewards = np.array([1., 0., 1., 0.])
    return {
        "responses": ["我想喝水。", "随便。", "要喝温水吗？"], "preference_pairs": pairs.tolist(),
        "loss": history, "policy_scores": scores.round(6).tolist(),
        "held_out_conflict": {"chosen": 2, "rejected": 0, "matched": bool(scores[2] > scores[0])},
        "grpo_example_group_advantages": ((rewards - rewards.mean()) / rewards.std()).tolist(),
    }


def get_gpt():
    unit = Path(__file__).resolve().parents[1] / "06-mini-gpt"
    sys.path.insert(0, str(unit))
    from mini_gpt import CharTokenizer, MiniGPT
    from examples.train_mini_gpt import CONTEXT_LENGTH, NUM_HEADS, WIDTH, train

    text = (unit / "docs/gpt-corpus.txt").read_text(encoding="utf-8")
    tokenizer = CharTokenizer(text)
    model, _ = train(tokenizer.encode(text), len(tokenizer.characters))

    def new_model():
        return MiniGPT(len(tokenizer.characters), context_length=CONTEXT_LENGTH, width=WIDTH,
                       num_heads=NUM_HEADS, rng=np.random.default_rng(42))

    return tokenizer, model, new_model


def save_nf4(model, path, vocabulary):
    tensors = {"vocabulary": np.array(vocabulary)}
    for name, array in model.parameters.items():
        if array.ndim == 2:
            tensors[f"{name}_packed"], tensors[f"{name}_scales"] = pack_nf4(array)
        else:
            tensors[name] = array.astype(np.float32)
    np.savez(path, **tensors)


def load_nf4(model, path, vocabulary):
    with np.load(path, allow_pickle=False) as saved:
        if saved["vocabulary"].tolist() != list(vocabulary):
            raise ValueError("词表与检查点不一致")
        for name, array in model.parameters.items():
            if array.ndim == 2:
                array[...] = unpack_nf4(saved[f"{name}_packed"], saved[f"{name}_scales"], array.shape)
            else:
                array[...] = saved[name]


class KVDecoder:
    """一层解码器，按单个字符追加，保留各个头的旧 K 与 V。"""

    def __init__(self, model):
        self.model = model
        self.keys = []
        self.values = []

    def append(self, token):
        from self_attention import split_heads

        model, position = self.model, len(self.keys)
        if position >= model.context_length:
            raise ValueError("超过固定位置窗口")
        p = model.parameters
        X = p["E"][[token]] + p["P"][[position]]
        Q, K, V = (split_heads(X @ p[name], model.num_heads) for name in ("W_Q", "W_K", "W_V"))
        self.keys.append(K)
        self.values.append(V)
        K, V = np.concatenate(self.keys, axis=1), np.concatenate(self.values, axis=1)
        logits = Q @ K.swapaxes(-2, -1) / np.sqrt(Q.shape[-1])
        weights = np.exp(logits - logits.max(axis=-1, keepdims=True))
        weights /= weights.sum(axis=-1, keepdims=True)
        combined = (weights @ V).transpose(1, 0, 2).reshape(X.shape)
        H = model.normalize(X + combined @ p["W_O"], p["gamma1"], p.get("beta1"))
        F = np.maximum(H @ p["W1"] + p["b1"], 0) @ p["W2"] + p["b2"]
        return model.normalize(H + F, p["gamma2"], p.get("beta2")) @ p["W_vocab"]

    @property
    def cache_bytes(self):
        return sum(tensor.nbytes for tensor in self.keys + self.values)


def timed_generation(model, tokenizer, prompt, *, cached=False, steps=6):
    sequence = tokenizer.encode(prompt).tolist()
    start = time.perf_counter()
    decoder = KVDecoder(model) if cached else None
    if decoder:
        for token in sequence[:-1]:
            decoder.append(token)
    for step in range(steps):
        logits = decoder.append(sequence[-1]) if decoder else model.forward(np.array(sequence))[0]
        sequence.append(int(logits[-1].argmax()))
        if step == 0:
            ttft = time.perf_counter() - start
    return tokenizer.decode(sequence), ttft, time.perf_counter() - start


def latency_report(model, tokenizer, cached=False, concurrency=1):
    def one_request(_):
        return timed_generation(model, tokenizer, "我想吃", cached=cached)

    start = time.perf_counter()
    if concurrency == 1:
        runs = [one_request(index) for index in range(8)]
    else:
        with ThreadPoolExecutor(max_workers=concurrency) as pool:
            runs = list(pool.map(one_request, range(8)))
    wall = time.perf_counter() - start
    texts, ttft, total = zip(*runs)
    return {
        "text": texts[0], "mean_ttft_ms": 1000 * float(np.mean(ttft)),
        "p95_request_ms": 1000 * float(np.percentile(total, 95)),
        "chars_per_second": 6 * len(runs) / wall, "requests": len(runs),
        "prompt_chars": 3, "new_chars": 6, "concurrency": concurrency, "provider_fee_per_request": 0,
    }


def system_info():
    blas = getattr(np.__config__, "CONFIG", {}).get("Build Dependencies", {}).get("blas", {})
    return {"device": "CPU", "machine": platform.machine(), "os": platform.platform(),
            "python": platform.python_version(), "numpy": np.__version__, "blas": blas.get("name", "见 numpy.show_config()")}


def quantization_report(out):
    tokenizer, model, new_model = get_gpt()
    raw, compressed = out / "fp64.npz", out / "nf4.npz"
    np.savez(raw, **model.parameters)
    save_nf4(model, compressed, tokenizer.characters)
    restored = new_model()
    load_nf4(restored, compressed, tokenizer.characters)
    x = tokenizer.encode("我想吃")
    delta = model.forward(x)[0] - restored.forward(x)[0]
    return {"environment": system_info(), "raw_file_bytes": raw.stat().st_size,
            "nf4_file_bytes": compressed.stat().st_size,
            "raw_weight_payload_bytes": sum(array.nbytes for array in model.parameters.values()),
            "nf4_weight_payload_bytes": sum(
                sum(part.nbytes for part in pack_nf4(array)) if array.ndim == 2 else array.size * 4
                for array in model.parameters.values()
            ),
            "max_logit_difference": float(np.abs(delta).max()),
            "original": latency_report(model, tokenizer), "after_nf4_reload": latency_report(restored, tokenizer),
            "two_concurrent_requests": {
                "original": latency_report(model, tokenizer, concurrency=2),
                "after_nf4_reload": latency_report(restored, tokenizer, concurrency=2),
            }}


def scheduler(lengths, *, continuous, slots=2):
    waiting = list(enumerate(lengths))
    active, trace = [], []
    while waiting or active:
        if continuous or not active:
            while waiting and len(active) < slots:
                active.append(waiting.pop(0))
        trace.append([index for index, _ in active])
        active = [(index, remaining - 1) for index, remaining in active if remaining > 1]
    return trace


def inference_report():
    tokenizer, model, _ = get_gpt()
    prefix = tokenizer.encode("我想吃饭")
    decoder = KVDecoder(model)
    for end, token in enumerate(prefix, 1):
        np.testing.assert_allclose(decoder.append(token)[-1], model.forward(prefix[:end])[0][-1], atol=1e-12)
    return {"environment": system_info(), "cached": latency_report(model, tokenizer, True),
            "full_prefix": latency_report(model, tokenizer),
            "prefix_tokens_checked": len(prefix), "cache_bytes": decoder.cache_bytes,
            "static_schedule": scheduler([1, 4, 2], continuous=False),
            "continuous_schedule": scheduler([1, 4, 2], continuous=True)}


def write_report(week, output):
    actions = {12: lora_report, 13: dpo_report, 14: lambda: quantization_report(output), 15: inference_report}
    output.mkdir(parents=True, exist_ok=True)
    started = time.perf_counter()
    report = actions[week]()
    report.setdefault("environment", system_info())
    report |= {"elapsed_ms": round((time.perf_counter() - started) * 1000, 2)}
    content = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    (output / f"week{week}.json").write_text(content, encoding="utf-8")
    print(content, end="")
