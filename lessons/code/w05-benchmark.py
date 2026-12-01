"""在同一批 XOR 样本上计时，比较第 4 周标量版和 NumPy 矩阵版。"""

import argparse
import json
import platform
import sys
from pathlib import Path
from statistics import median
from time import perf_counter

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from examples.xor import scalar_train, xor_arrays
from mini_mlp import EPOCHS, LEARNING_RATE, SEED, train

RUNS = 5
WARMUP_EPOCHS = 100


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output-dir", type=Path, default=Path("results"), help="计时结果目录")
    output = parser.parse_args().output_dir
    X, y = xor_arrays()
    trainers = {
        "scalar": lambda n: scalar_train(epochs=n),
        "matrix": lambda n: train(X, y, epochs=n),
    }

    for trainer in trainers.values():
        trainer(WARMUP_EPOCHS)

    seconds = {"scalar": [], "matrix": []}
    for index in range(RUNS):
        # 交替先后顺序，减少缓存或负载变化带来的偏差。
        order = ("scalar", "matrix") if index % 2 == 0 else ("matrix", "scalar")
        for name in order:
            start = perf_counter()
            trainers[name](EPOCHS)
            seconds[name].append(perf_counter() - start)

    medians = {name: median(samples) for name, samples in seconds.items()}
    speedup = medians["scalar"] / medians["matrix"]
    report = {
        "python": platform.python_version(),
        "numpy": np.__version__,
        "platform": platform.platform(),
        "seed": SEED,
        "epochs": EPOCHS,
        "learning_rate": LEARNING_RATE,
        "batch_size": len(X),
        "warmup_epochs": WARMUP_EPOCHS,
        "seconds": {name: [round(sample, 6) for sample in samples] for name, samples in seconds.items()},
        "median_seconds": {name: round(value, 6) for name, value in medians.items()},
        "speedup": round(speedup, 2),
    }
    output.mkdir(parents=True, exist_ok=True)
    (output / "benchmark.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(f"标量版中位数 {medians['scalar']:.4f} s")
    print(f"矩阵版中位数 {medians['matrix']:.4f} s")
    print(f"矩阵版提速 {speedup:.2f} 倍（同机 {RUNS} 次训练的中位数之比）")


if __name__ == "__main__":
    main()
