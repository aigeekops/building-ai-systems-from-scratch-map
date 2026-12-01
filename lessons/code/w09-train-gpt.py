"""固定种子复跑一次 CPU 训练，保存曲线和逐字符生成结果。"""

import csv
import json
import math
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from mini_gpt import CharTokenizer, MiniGPT, next_char_window

SEED = 42
CONTEXT_LENGTH = 16
WIDTH = 16
NUM_HEADS = 2
STEPS = 1_000
LEARNING_RATE = 0.06
RECORD_EVERY = 50
PROMPT = "我想"
NEW_CHARS = 18


def train(ids, vocab_size, *, normalization="layer", steps=STEPS, seed=SEED):
    if len(ids) <= CONTEXT_LENGTH:
        raise ValueError("语料长度必须大于上下文窗口，才能切出下一字符标签")
    rng = np.random.default_rng(seed)
    model = MiniGPT(
        vocab_size, context_length=CONTEXT_LENGTH, width=WIDTH, num_heads=NUM_HEADS, rng=rng,
        normalization=normalization,
    )
    targets = len(ids) - 1
    evaluation = [
        next_char_window(ids, start, min(CONTEXT_LENGTH, targets - start))
        for start in range(0, targets, CONTEXT_LENGTH)
    ]

    def full_corpus_loss():
        return sum(model.loss(x, y) * len(y) for x, y in evaluation) / targets

    history = [(0, full_corpus_loss())]
    for step in range(1, steps + 1):
        start = int(rng.integers(0, len(ids) - CONTEXT_LENGTH))
        x, y = next_char_window(ids, start, CONTEXT_LENGTH)
        model.train_step(x, y, LEARNING_RATE)
        if step % RECORD_EVERY == 0 or step == steps:
            history.append((step, full_corpus_loss()))
    return model, history


def loss_svg(history, targets):
    last_step, last_loss = history[-1]
    y_max = math.ceil(max(loss for _, loss in history))
    left, right, top, bottom = 58, 662, 56, 296

    def x_at(step):
        return left + (right - left) * step / last_step

    def y_at(loss):
        return bottom - (bottom - top) * loss / y_max

    horizontal = []
    for value in range(y_max + 1):
        y = y_at(value)
        horizontal.append(f'<path d="M{left} {y:.1f}H{right}" stroke="#CBD5E1"/>')
        horizontal.append(f'<text x="{left - 10}" y="{y + 4:.1f}" text-anchor="end">{value}</text>')
    ticks = sorted({round(last_step * tick / 5) for tick in range(6)})
    steps = [
        f'<text x="{x_at(step):.1f}" y="318" text-anchor="middle">{step}</text>'
        for step in ticks
    ]
    points = " ".join(f"{x_at(step):.1f},{y_at(loss):.1f}" for step, loss in history)
    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="694" height="352" viewBox="0 0 694 352" role="img" aria-labelledby="title desc" font-family="system-ui, sans-serif" font-size="12" fill="#334155">
  <title id="title">Mini GPT training loss</title>
  <desc id="desc">Mean training corpus cross-entropy falls from {history[0][1]:.4f} to {last_loss:.4f} in {last_step} updates.</desc>
  <rect width="694" height="352" fill="#FFFFFF"/>
  <text x="{left}" y="27" font-size="17" font-weight="600" fill="#0F172A">Mini GPT · Training loss</text>
  <text x="{left}" y="46" font-size="12">Mean cross-entropy on the same {targets} next-character targets</text>
  {" ".join(horizontal)}
  <path d="M{left} {top}V{bottom}H{right}" fill="none" stroke="#64748B"/>
  {" ".join(steps)}
  <polyline points="{points}" fill="none" stroke="#2563EB" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="{right}" cy="{y_at(last_loss):.1f}" r="3.5" fill="#2563EB"/>
  <text x="{right - 8}" y="{y_at(last_loss) - 9:.1f}" text-anchor="end" font-weight="600">{last_loss:.4f}</text>
  <text x="{(left + right) / 2:.0f}" y="339" text-anchor="middle">SGD updates</text>
</svg>
"""


def main():
    text = (ROOT / "docs/gpt-corpus.txt").read_text(encoding="utf-8")
    tokenizer = CharTokenizer(text)
    ids = tokenizer.encode(text)
    model, history = train(ids, len(tokenizer.characters))
    x, y = next_char_window(ids, start=0, length=5)
    logits, (embedded, hidden, cache) = model.forward(x)
    prompt_ids = tokenizer.encode(PROMPT)
    generated = model.generate(prompt_ids, NEW_CHARS)
    continuation = generated[len(prompt_ids):]
    report = {
        "seed": SEED,
        "training": {
            "steps": STEPS,
            "learning_rate": LEARNING_RATE,
            "context_length": CONTEXT_LENGTH,
            "width": WIDTH,
            "heads": NUM_HEADS,
            "parameters": sum(parameter.size for parameter in model.parameters.values()),
        },
        "corpus": {
            "lines": len(text.splitlines()),
            "characters_with_newlines": len(ids),
            "next_character_targets": len(ids) - 1,
            "vocabulary": tokenizer.characters,
        },
        "alignment": {
            "input": tokenizer.decode(x),
            "input_ids": x.tolist(),
            "target": tokenizer.decode(y),
            "target_ids": y.tolist(),
            "shapes": {
                "X": list(embedded.shape), "A": list(cache["A"].shape),
                "U": list(cache["U"].shape), "Y": list(hidden.shape), "logits": list(logits.shape),
            },
        },
        "loss": {"initial": round(history[0][1], 6), "final": round(history[-1][1], 6)},
        "generation": {
            "prompt": PROMPT,
            "generated_ids": continuation,
            "generated_characters": list(tokenizer.decode(continuation)),
            "text": tokenizer.decode(generated),
        },
    }
    results = ROOT / "results/mini-gpt"
    results.mkdir(parents=True, exist_ok=True)
    (results / "report.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    with (results / "loss.csv").open("w", encoding="utf-8", newline="") as file:
        csv_out = csv.writer(file, lineterminator="\n")
        csv_out.writerow(("step", "mean_cross_entropy"))
        csv_out.writerows((step, f"{loss:.6f}") for step, loss in history)
    (results / "loss.svg").write_text(loss_svg(history, len(ids) - 1), encoding="utf-8")

    print(f"窗口输入 {report['alignment']['input']!r}")
    print(f"下一字符 {report['alignment']['target']!r}")
    print(f"语料 {len(ids)} 个字符，词表 {len(tokenizer.characters)} 项，参数 {report['training']['parameters']} 个")
    print(f"整份训练语料的平均损失 {history[0][1]:.6f} → {history[-1][1]:.6f}")
    print(f"从「{PROMPT}」生成 {NEW_CHARS} 个字符\n{report['generation']['text']}")
    print("曲线、数据和生成记录写入 results/mini-gpt")


if __name__ == "__main__":
    main()
