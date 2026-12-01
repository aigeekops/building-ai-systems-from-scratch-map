"""用「我想」逐层复算 Decoder Block 的中间张量和输出。"""

import argparse
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from decoder_block import decoder_block
from examples.i_want import two_head_inputs
from self_attention import split_heads


def decoder_example():
    X, W_Q, W_K, W_V, W_O = two_head_inputs()
    identity = np.eye(X.shape[1])
    params = {
        "W_Q": W_Q, "W_K": W_K, "W_V": W_V, "W_O": W_O,
        "W1": np.concatenate((identity, -np.roll(identity, 1, axis=1)), axis=1),
        "b1": np.array([0, 0.25, -0.25, 0, 0.1, 0, -0.1, 0.2]),
        "W2": np.vstack((0.5 * identity, 0.25 * identity)),
        "b2": np.array([0, 0.1, -0.1, 0]),
        "num_heads": 2,
    }
    return X, params


def make_report():
    X, params = decoder_example()
    Y, intermediate = decoder_block(X, **params)
    heads = {f"{name}_heads": split_heads(intermediate[name], params["num_heads"]) for name in ("Q", "K", "V")}
    shapes = {
        "X": X.shape,
        **{name: intermediate[name].shape for name in ("Q", "K", "V")},
        **{name: array.shape for name, array in heads.items()},
        **{name: intermediate[name].shape for name in intermediate if name not in ("Q", "K", "V")},
        "Y": Y.shape,
    }
    values = {"X": X, **intermediate, **heads, "Y": Y}
    return {
        "positions": ["起始标记", "我"],
        "layout": "Post-LN",
        "shapes": shapes,
        "values": {name: values[name].round(8).tolist() for name in shapes},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("results/decoder_block.json"))
    output = parser.parse_args().output
    report = make_report()
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    for name, shape in report["shapes"].items():
        print(f"{name:<10} {shape}")
    print("Decoder Block 输出 Y", report["values"]["Y"])
    print(f"完整记录写入 {output}")


if __name__ == "__main__":
    main()
