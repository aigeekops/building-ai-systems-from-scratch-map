"""运行第 10 或 11 周并保存结构化观察结果。"""

import json
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from gpt_extensions import corpus_loss, load_weights, moe_budget, prepare_documents, sample_text, save_weights
from mini_gpt import CharTokenizer, MiniGPT, next_char_window
from train_mini_gpt import train


def architecture():
    text = (ROOT / "docs/gpt-corpus.txt").read_text(encoding="utf-8")
    tokenizer = CharTokenizer(text)
    ids = tokenizer.encode(text)
    report = {}
    for normalization in ("layer", "rms"):
        model, history = train(ids, len(tokenizer.characters), normalization=normalization, steps=300)
        parameters = sum(p.size for p in model.parameters.values())
        report[normalization] = {
            "parameters": parameters,
            "loss_by_step": [[step, round(loss, 6)] for step, loss in history],
        }
    report["rms_moe_estimate"] = moe_budget(report["rms"]["parameters"], 16, 32)
    return report


def pretraining(out):
    raw = (ROOT / "docs/pretrain-corpus.txt").read_text(encoding="utf-8")
    documents, statistics = prepare_documents(raw)
    train_docs, validation_docs = documents[:-2], documents[-2:]
    train_text = "\n".join(train_docs) + "\n"
    tokenizer = CharTokenizer(train_text)
    train_ids = tokenizer.encode(train_text)
    validation = [tokenizer.encode(document + "\n") for document in validation_docs]
    rng = np.random.default_rng(42)

    def new_model():
        return MiniGPT(len(tokenizer.characters), context_length=8, width=16, num_heads=2, rng=rng)

    model = new_model()
    steps, targets_per_step = 120, model.context_length
    log = []
    for step in range(steps + 1):
        if step % 20 == 0:
            val = sum(corpus_loss(model, ids) * (len(ids) - 1) for ids in validation)
            log.append({
                "step": step, "targets_seen": step * targets_per_step,
                "train_loss": round(corpus_loss(model, train_ids), 6),
                "validation_loss": round(val / sum(len(ids) - 1 for ids in validation), 6),
            })
        if step < steps:
            start = int(rng.integers(len(train_ids) - targets_per_step))
            model.train_step(*next_char_window(train_ids, start, targets_per_step), 0.06)
    path = out / "pretraining_weights.npz"
    save_weights(model, path)
    restored = new_model()
    load_weights(restored, path)
    default = sample_text(model, tokenizer, "我想", 8, temperature=0)
    assert default == sample_text(restored, tokenizer, "我想", 8, temperature=0)
    return {
        "statistics": statistics, "train_documents": train_docs, "validation_documents": validation_docs,
        "budget": {"steps": steps, "targets_per_step": targets_per_step, "training_targets": steps * targets_per_step},
        "loss": log, "restored_greedy": default,
        "temperature_0_8": sample_text(restored, tokenizer, "我想", 8, temperature=0.8),
    }


if __name__ == "__main__":
    week = sys.argv[1] if len(sys.argv) == 2 else ""
    if week not in {"10", "11"}:
        raise SystemExit("用法: python examples/continue_gpt.py 10|11")
    out = ROOT / "results"
    out.mkdir(exist_ok=True)
    report = architecture() if week == "10" else pretraining(out)
    content = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    (out / f"week{week}.json").write_text(content, encoding="utf-8")
    print(content, end="")
