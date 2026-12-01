"""用 NumPy 训练线性回归，保存损失曲线和测试集预测。"""

import argparse
import csv
import json
from pathlib import Path

import numpy as np

from plot_loss import render_loss

SEED = 42
LEARNING_RATE = 0.1
STEPS = 100


def make_example(seed=SEED):
    """生成 80 条带噪声的直线数据，固定划分为 64 条训练和 16 条测试。"""
    rng = np.random.default_rng(seed)
    x = np.linspace(-1.0, 1.0, 80)
    X = x[:, None]
    y = 3.0 * x + 2.0 + rng.normal(0.0, 0.2, size=x.size)
    order = rng.permutation(x.size)
    return X, y, order[:64], np.sort(order[64:])


def fit(X, y, *, learning_rate=LEARNING_RATE, steps=STEPS):
    """用全批量梯度下降拟合 w 和 b，记录每次更新前后的训练 MSE。"""
    X = np.asarray(X, dtype=np.float64)
    y = np.asarray(y, dtype=np.float64)
    if X.ndim != 2 or X.size == 0 or y.shape != (X.shape[0],):
        raise ValueError("X 的形状应为 (样本数, 特征数)，y 应为 (样本数,)")
    if not np.isfinite(learning_rate) or learning_rate <= 0 or steps < 1:
        raise ValueError("学习率应为有限正数，步数至少为 1")

    n = X.shape[0]
    w = np.zeros(X.shape[1], dtype=np.float64)
    b = 0.0
    r = X @ w + b - y
    losses = [np.mean(r**2)]

    for _ in range(steps):
        # 两个梯度都用同一组参数产生的残差。
        dw = (2.0 / n) * (X.T @ r)
        db = 2.0 * r.mean()
        w -= learning_rate * dw
        b -= learning_rate * db

        r = X @ w + b - y
        losses.append(np.mean(r**2))

    return w, float(b), np.array(losses)


def write_csv(path, header, rows):
    with path.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        writer.writerow(header)
        writer.writerows(rows)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=Path("results"), help="实验结果目录")
    output = parser.parse_args().output_dir

    X, y, train_idx, test_idx = make_example()
    w, b, losses = fit(X[train_idx], y[train_idx])

    X_test, y_test = X[test_idx], y[test_idx]
    predictions = X_test @ w + b
    test_mse = float(np.mean((predictions - y_test)**2))

    output.mkdir(parents=True, exist_ok=True)
    write_csv(
        output / "loss.csv",
        ("step", "train_mse"),
        ((step, f"{loss:.8f}") for step, loss in enumerate(losses)),
    )
    (output / "loss.svg").write_text(render_loss(losses), encoding="utf-8")
    write_csv(
        output / "predictions.csv",
        ("sample_index", "x", "target", "prediction"),
        (
            (sample, f"{x:.8f}", f"{target:.8f}", f"{prediction:.8f}")
            for sample, x, target, prediction in zip(test_idx, X_test[:, 0], y_test, predictions)
        ),
    )
    metrics = {
        "seed": SEED,
        "learning_rate": LEARNING_RATE,
        "steps": STEPS,
        "train_samples": len(train_idx),
        "test_samples": len(test_idx),
        "w": round(float(w[0]), 8),
        "b": round(b, 8),
        "initial_train_mse": round(float(losses[0]), 8),
        "train_mse": round(float(losses[-1]), 8),
        "test_mse": round(test_mse, 8),
    }
    (output / "metrics.json").write_text(json.dumps(metrics, indent=2) + "\n", encoding="utf-8")

    print(f"w = {w[0]:.6f}，b = {b:.6f}")
    print(f"训练集（{len(train_idx)} 条）MSE {losses[0]:.6f} → {losses[-1]:.6f}")
    print(f"测试集（{len(test_idx)} 条）MSE {test_mse:.6f}")
    print(f"结果写入 {output}")


if __name__ == "__main__":
    main()
