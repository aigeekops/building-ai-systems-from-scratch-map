"""把训练 MSE 画成 SVG，沿用第 4 周练习用折线记录损失的做法。"""

import numpy as np


def render_loss(losses):
    left, right, top, bottom = 64, 632, 68, 253
    last_step = len(losses) - 1
    y_max = 4 * max(1.0, np.ceil(max(losses) / 4))

    steps = np.arange(len(losses))
    xs = left + steps / last_step * (right - left)
    ys = bottom - losses / y_max * (bottom - top)
    points = " ".join(f"{x:.2f},{y:.2f}" for x, y in zip(xs, ys))

    grid = []
    for value in np.linspace(0, y_max, 5):
        y = bottom - value / y_max * (bottom - top)
        grid.append(f'<line x1="{left}" y1="{y:.2f}" x2="{right}" y2="{y:.2f}" stroke="#dce4ef"/>')
        grid.append(f'<text x="{left - 10}" y="{y + 4:.2f}" text-anchor="end">{value:g}</text>')
    for step in np.unique(np.linspace(0, last_step, 5, dtype=int)):
        grid.append(f'<text x="{xs[step]:.2f}" y="272" text-anchor="middle">{step}</text>')

    return f'''<svg xmlns="http://www.w3.org/2000/svg" width="660" height="316" viewBox="0 0 660 316"
     role="img" aria-labelledby="title" font-family="system-ui, sans-serif">
  <title id="title">Linear regression training mean squared error</title>
  <rect width="660" height="316" fill="#f8fafc"/>
  <text x="{left}" y="29" fill="#10233d" font-size="19" font-weight="700">Training MSE</text>
  <text x="{left}" y="49" fill="#425979" font-size="12">Step 0 uses the initial parameters.</text>
  <g fill="#425979" font-size="12">
    {''.join(grid)}
  </g>
  <path d="M{left} {top} V{bottom} H{right}" fill="none" stroke="#8294af"/>
  <polyline points="{points}" fill="none" stroke="#1d58c4" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="{right}" cy="{ys[-1]:.2f}" r="3.5" fill="#1d58c4"/>
  <text x="{right - 9}" y="{ys[-1] - 10:.2f}" text-anchor="end" fill="#163b7b" font-size="12">MSE {losses[-1]:.6f}</text>
  <text x="{(left + right) // 2}" y="299" text-anchor="middle" fill="#233d5c" font-size="13">Gradient descent step</text>
</svg>
'''
