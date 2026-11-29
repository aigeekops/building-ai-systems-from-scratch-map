"""用 SVG 把同一张图上的标量和矩阵训练损失画出来。"""

import math

import numpy as np


def render_loss(scalar_losses, matrix_losses):
    left, right, top, bottom = 72, 668, 82, 282
    last_epoch = len(matrix_losses) - 1
    low = math.floor(math.log10(min(scalar_losses.min(), matrix_losses.min())))
    high = max(low + 1, math.ceil(math.log10(max(scalar_losses.max(), matrix_losses.max()))))

    def x_at(epoch):
        return left + (right - left) * epoch / max(1, last_epoch)

    def y_at(log_loss):
        return bottom - (bottom - top) * (log_loss - low) / (high - low)

    grid = []
    for power in range(low, high + 1):
        y = y_at(power)
        grid.append(f'<line x1="{left}" y1="{y:.2f}" x2="{right}" y2="{y:.2f}" stroke="#dce4ef"/>')
        grid.append(f'<text x="{left - 10}" y="{y + 4:.2f}" text-anchor="end">{10.0**power:g}</text>')
    ticks = np.linspace(0, len(matrix_losses), 4, dtype=int)
    ticks[-1] = last_epoch
    for epoch in np.unique(ticks):
        grid.append(f'<text x="{x_at(epoch):.2f}" y="302" text-anchor="middle">{epoch}</text>')

    # 图中采样，CSV 保留每轮的 MSE。
    epochs = list(range(0, last_epoch, 6)) + [last_epoch]

    def points(losses):
        return " ".join(f"{x_at(i):.2f},{y_at(math.log10(losses[i])):.2f}" for i in epochs)

    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="700" height="341" viewBox="0 0 700 341"
     role="img" aria-labelledby="title" font-family="system-ui, sans-serif">
  <title id="title">Scalar and NumPy MLP XOR training loss</title>
  <rect width="700" height="341" fill="#f8fafc"/>
  <text x="{left}" y="32" fill="#10233d" font-size="20" font-weight="700">XOR training MSE</text>
  <text x="{left}" y="53" fill="#425979" font-size="12">Log scale · Same samples, parameters and learning rate</text>
  <g fill="#425979" font-size="12">
    {''.join(grid)}
  </g>
  <path d="M{left} {top} V{bottom} H{right}" fill="none" stroke="#8294af"/>
  <polyline points="{points(scalar_losses)}" fill="none" stroke="#2359ac" stroke-width="3"/>
  <polyline points="{points(matrix_losses)}" fill="none" stroke="#e49227" stroke-width="2" stroke-dasharray="5 4"/>
  <path d="M474 96h23" stroke="#2359ac" stroke-width="3"/>
  <text x="503" y="100" fill="#233d5c" font-size="12">Week 4 scalar</text>
  <path d="M474 115h23" stroke="#e49227" stroke-width="2" stroke-dasharray="5 4"/>
  <text x="503" y="119" fill="#233d5c" font-size="12">NumPy matrix</text>
  <text x="{(left + right) // 2}" y="327" text-anchor="middle" fill="#233d5c" font-size="13">Epoch</text>
</svg>
'''
