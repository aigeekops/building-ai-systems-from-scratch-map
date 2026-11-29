"""把 examples/xor.py 的训练过程画成 docs/loss.svg。

不引入绘图库：直接写 SVG 折线，README 里用图片语法引用即可。
图里的每个数都来自同一次真实训练，不手画。

用法：
    python docs/render_loss.py
"""

import csv
import math
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
UNIT = HERE.parent
sys.path.insert(0, str(UNIT / "examples"))

from xor import train  # noqa: E402

WIDTH, HEIGHT = 640, 340
PAD_LEFT, PAD_RIGHT, PAD_TOP, PAD_BOTTOM = 56, 16, 20, 44
PLOT_W = WIDTH - PAD_LEFT - PAD_RIGHT
PLOT_H = HEIGHT - PAD_TOP - PAD_BOTTOM


def scale_x(epoch, max_epoch):
    return PAD_LEFT + epoch / max_epoch * PLOT_W


def scale_y(loss, max_loss):
    return PAD_TOP + (1 - loss / max_loss) * PLOT_H


def render(history, max_loss):
    # 降采样到 600 点以内：曲线形状不变，文件从几十 KB 降到几 KB
    step = max(1, len(history) // 600)
    sampled = history[::step] + [history[-1]]
    points = " ".join(
        f"{scale_x(epoch, history[-1][0]):.1f},{scale_y(loss, max_loss):.1f}"
        for epoch, loss in sampled
    )

    vertical = []
    epoch = 500
    while epoch < history[-1][0]:
        x = scale_x(epoch, history[-1][0])
        vertical.append(
            f'<line x1="{x:.1f}" y1="{PAD_TOP}" x2="{x:.1f}" '
            f'y2="{PAD_TOP + PLOT_H}" stroke="#E5E7EB" stroke-width="1"/>'
            f'<text x="{x:.1f}" y="{PAD_TOP + PLOT_H + 18}" font-size="11" '
            f'fill="#4B5563" text-anchor="middle">{epoch}</text>'
        )
        epoch += 500

    ticks = []
    value = 0.0
    while value <= max_loss + 1e-9:
        y = scale_y(value, max_loss)
        ticks.append(
            f'<line x1="{PAD_LEFT}" y1="{y:.1f}" x2="{PAD_LEFT + PLOT_W}" '
            f'y2="{y:.1f}" stroke="#E5E7EB" stroke-width="1"/>'
            f'<text x="{PAD_LEFT - 8}" y="{y + 4:.1f}" font-size="11" '
            f'fill="#4B5563" text-anchor="end">{value:.2f}</text>'
        )
        value += 0.05

    last_epoch, last_loss = history[-1]
    end_x = scale_x(last_epoch, last_epoch)
    end_y = scale_y(last_loss, max_loss)

    return f"""<svg xmlns="http://www.w3.org/2000/svg" width="{WIDTH}" height="{HEIGHT}" viewBox="0 0 {WIDTH} {HEIGHT}" font-family="-apple-system, 'Helvetica Neue', Arial, sans-serif">
  <rect width="{WIDTH}" height="{HEIGHT}" fill="#FFFFFF"/>
  <text x="{PAD_LEFT}" y="14" font-size="12" fill="#111827">XOR 训练损失，2-4-1 MLP，学习率 0.05，seed=42</text>
  {''.join(ticks)}
  {''.join(vertical)}
  <line x1="{PAD_LEFT}" y1="{PAD_TOP}" x2="{PAD_LEFT}" y2="{PAD_TOP + PLOT_H}" stroke="#9CA3AF" stroke-width="1"/>
  <line x1="{PAD_LEFT}" y1="{PAD_TOP + PLOT_H}" x2="{PAD_LEFT + PLOT_W}" y2="{PAD_TOP + PLOT_H}" stroke="#9CA3AF" stroke-width="1"/>
  <polyline points="{points}" fill="none" stroke="#2563EB" stroke-width="1.6"/>
  <circle cx="{end_x:.1f}" cy="{end_y:.1f}" r="2.5" fill="#2563EB"/>
  <text x="{end_x - 8:.1f}" y="{end_y - 8:.1f}" font-size="11" fill="#111827" text-anchor="end">loss={last_loss:.4f}</text>
  <text x="{PAD_LEFT + PLOT_W / 2:.0f}" y="{HEIGHT - 10}" font-size="12" fill="#111827" text-anchor="middle">epoch</text>
  <text x="14" y="{PAD_TOP + PLOT_H / 2:.0f}" font-size="12" fill="#111827" text-anchor="middle" transform="rotate(-90 14 {PAD_TOP + PLOT_H / 2:.0f})">loss</text>
</svg>
"""


def main():
    _, history = train(log_every=10**9)
    # 纵轴上限对齐到 0.05 网格，刻度才是 0.05 / 0.10 这种整数值
    max_loss = math.ceil(max(loss for _, loss in history) / 0.05) * 0.05

    csv_path = HERE / "loss.csv"
    with csv_path.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.writer(fh)
        writer.writerow(["epoch", "loss"])
        writer.writerows(history)

    svg_path = HERE / "loss.svg"
    svg_path.write_text(render(history, max_loss), encoding="utf-8")

    print(f"{len(history)} 个点 → {csv_path.name} / {svg_path.name}")


if __name__ == "__main__":
    main()
