"""第 10–11 周的可复跑实验。"""

import unicodedata
from collections import Counter

import numpy as np

from mini_gpt import next_char_window


def moe_budget(parameters, width, ff_width, *, experts=8, top_k=2):
    if not 1 <= top_k <= experts:
        raise ValueError("top_k 必须介于 1 和专家总数之间")
    ff = 2 * width * ff_width + ff_width + width
    shared = parameters - ff
    router = width * experts
    return {
        "dense": {"total": parameters, "active": parameters, "fp16_weight_bytes": 2 * parameters},
        "moe": {
            "total": shared + router + experts * ff,
            "active": shared + router + top_k * ff,
            "fp16_weight_bytes": 2 * (shared + router + experts * ff),
        },
    }


def prepare_documents(raw):
    normalized = [
        " ".join(unicodedata.normalize("NFKC", row).split()) for row in raw.splitlines()
    ]
    counts = Counter(row for row in normalized if row)
    return list(counts), {
        "raw_lines": len(normalized), "empty_lines": normalized.count(""),
        "duplicates_removed": sum(counts.values()) - len(counts), "unique_lines": len(counts),
    }


def corpus_loss(model, ids):
    losses = []
    for start in range(0, len(ids) - 1, model.context_length):
        length = min(model.context_length, len(ids) - start - 1)
        x, y = next_char_window(ids, start, length)
        losses.append(model.loss(x, y) * length)
    return sum(losses) / (len(ids) - 1)


def save_weights(model, path):
    np.savez(path, **model.parameters)


def load_weights(model, path):
    with np.load(path, allow_pickle=False) as state:
        if set(state.files) != set(model.parameters):
            raise ValueError("检查点中的权重名称与模型不一致")
        for name, parameter in model.parameters.items():
            if state[name].shape != parameter.shape:
                raise ValueError(f"{name} 的检查点形状不一致")
        for name, parameter in model.parameters.items():
            parameter[...] = state[name]


def sample_text(model, tokenizer, prompt, count, *, temperature, seed=42):
    if temperature < 0:
        raise ValueError("温度不能为负")
    ids = tokenizer.encode(prompt).tolist()
    if temperature == 0:
        return tokenizer.decode(model.generate(ids, count))
    rng = np.random.default_rng(seed)
    for _ in range(count):
        logits, _ = model.forward(np.array(ids[-model.context_length:], dtype=np.int64))
        scores = logits[-1]
        weights = np.exp((scores - scores.max()) / temperature)
        ids.append(int(rng.choice(len(scores), p=weights / weights.sum())))
    return tokenizer.decode(ids)
