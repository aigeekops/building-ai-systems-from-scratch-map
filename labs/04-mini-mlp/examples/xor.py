"""复跑第 4 周 XOR，写出两版损失曲线、预测和 Softmax 验证结果。"""

import argparse
import csv
import io
import json
import sys
from contextlib import redirect_stdout
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from docs.render_loss import render_loss
from examples.week4.examples.xor import DATASET, train as train_week_four
from mini_mlp import EPOCHS, LEARNING_RATE, SEED, stable_softmax, train


def xor_arrays():
    features, targets = zip(*DATASET)
    return np.array(features, dtype=np.float64), np.array(targets, dtype=np.float64)[:, None]


def scalar_train(*, epochs=EPOCHS, learning_rate=LEARNING_RATE):
    with redirect_stdout(io.StringIO()):
        return train_week_four(epochs=epochs, learning_rate=learning_rate, seed=SEED, log_every=epochs)


def softmax_example():
    limit = np.finfo(np.float64).max
    logits = np.array([[1000, 1001, 1002], [-1000, -999, -998], [limit, 0, -limit]])
    with np.errstate(over="ignore", under="ignore", invalid="ignore"):
        exp_scores = np.exp(logits)
        naive = exp_scores / exp_scores.sum(axis=1, keepdims=True)
    with np.errstate(over="raise", invalid="raise", divide="raise"):
        probabilities = stable_softmax(logits)
    np.testing.assert_allclose(probabilities.sum(axis=1), np.ones(logits.shape[0]), rtol=0, atol=1e-15)
    return {
        "logits": logits.tolist(),
        "naive_finite_by_row": np.isfinite(naive).all(axis=1).tolist(),
        "stable_probabilities": probabilities.round(10).tolist(),
        "stable_row_sums": probabilities.sum(axis=1).round(10).tolist(),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=Path("results"), help="实验结果目录")
    output = parser.parse_args().output_dir
    output.mkdir(parents=True, exist_ok=True)

    X, y = xor_arrays()
    matrix, matrix_history = train(X, y)
    scalar, scalar_history = scalar_train()
    scalar_losses = np.array([loss for _, loss in scalar_history])
    matrix_predictions = matrix.predict(X).ravel()
    scalar_predictions = np.array([scalar(x).data for x, _ in DATASET])
    np.testing.assert_allclose(matrix_history, scalar_losses, rtol=0, atol=1e-10)
    np.testing.assert_allclose(matrix_predictions, scalar_predictions, rtol=0, atol=1e-10)

    with (output / "loss.csv").open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        writer.writerow(("epoch", "scalar_mse", "matrix_mse"))
        for epoch, (left, right) in enumerate(zip(scalar_losses, matrix_history)):
            writer.writerow((epoch, f"{left:.10f}", f"{right:.10f}"))
    (output / "loss.svg").write_text(render_loss(scalar_losses, matrix_history), encoding="utf-8")

    with (output / "predictions.csv").open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        writer.writerow(("x1", "x2", "target", "scalar", "matrix", "predicted_class"))
        for (x, target), left, right in zip(DATASET, scalar_predictions, matrix_predictions):
            writer.writerow((*map(int, x), int(target), f"{left:.10f}", f"{right:.10f}", int(right >= 0.5)))

    softmax = softmax_example()
    (output / "softmax.json").write_text(json.dumps(softmax, indent=2, allow_nan=False) + "\n", encoding="utf-8")

    print(f"两版训练 MSE {matrix_history[0]:.6f} → {matrix_history[-1]:.6f}")
    print("XOR 四个预测", np.round(matrix_predictions, 4).tolist())
    print("直接取指数后每行概率是否有限", softmax["naive_finite_by_row"])
    print("稳定 Softmax 行和", softmax["stable_row_sums"])
    print(f"结果写入 {output}")


if __name__ == "__main__":
    main()
