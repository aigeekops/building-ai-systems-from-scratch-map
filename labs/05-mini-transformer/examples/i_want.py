"""用第 2 周「我想」的算例复现单头和两头注意力。"""

import argparse
import json
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from self_attention import multi_head_attention, scaled_dot_product_attention, split_heads


def week_two_qkv():
    Q = np.array([[1, 0], [1, 1]], dtype=np.float64)
    K = np.array([[1, 0], [0, 2]], dtype=np.float64)
    V = np.array([[1, 0], [0, 1]], dtype=np.float64)
    return Q, K, V


def two_head_inputs():
    """返回第 6 周的两个输入位置和注意力投影矩阵。"""
    X = np.eye(4, dtype=np.float64)[:2]
    W_Q = np.array([[1, 0, 1, 0], [1, 1, 1, 0], [0, 0, 1, 0], [0, 0, 0, 1]])
    W_K = np.array([[1, 0, 2, 0], [0, 2, 1, 0], [0, 0, 1, 0], [0, 0, 0, 1]])
    W_V = np.array([[1, 0, 2, 0], [0, 1, 0, 2], [0, 0, 1, 0], [0, 0, 0, 1]])
    W_O = np.array([[1, 0, 0, 0], [0, 1, 0, 0], [1, 0, 1, 0], [0, 1, 0, 1]])
    return X, W_Q, W_K, W_V, W_O


def two_head_projections():
    X, W_Q, W_K, W_V, W_O = two_head_inputs()
    Q, K, V = X @ W_Q, X @ W_K, X @ W_V
    return X, Q, K, V, W_O


def make_report():
    Q, K, V = week_two_qkv()
    output, weights = scaled_dot_product_attention(Q, K, V)
    _, unmasked = scaled_dot_product_attention(Q, K, V, causal=False)
    single = {
        "shapes": {name: array.shape for name, array in zip(("Q", "K", "V", "A", "O"), (Q, K, V, weights, output))},
        "Q": Q.tolist(),
        "K": K.tolist(),
        "V": V.tolist(),
        "raw_scores": (Q @ K.T).tolist(),
        "weights": weights.round(8).tolist(),
        "weights_without_causal_mask": unmasked.round(8).tolist(),
        "output": output.round(8).tolist(),
    }

    X, Q, K, V, W_O = two_head_projections()
    query, key, value = (split_heads(matrix, 2) for matrix in (Q, K, V))
    combined, weights = multi_head_attention(Q, K, V, num_heads=2)
    output = combined @ W_O
    multi = {
        "shapes": {
            "X": X.shape, "Q": Q.shape, "K": K.shape, "V": V.shape,
            "Q_heads": query.shape, "K_heads": key.shape, "V_heads": value.shape,
            "A": weights.shape, "O_concat": combined.shape, "W_O": W_O.shape, "O": output.shape,
        },
        "raw_scores_by_head": (query @ key.swapaxes(-2, -1)).tolist(),
        "weights_by_head": weights.round(8).tolist(),
        "output_by_head": (weights @ value).round(8).tolist(),
        "concatenated_output": combined.round(8).tolist(),
        "output": output.round(8).tolist(),
    }
    return {"input_positions": ["起始标记", "我"], "single_head": single, "two_heads": multi}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("results/attention.json"), help="输出记录路径")
    output = parser.parse_args().output
    report = make_report()
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    single, multi = report["single_head"], report["two_heads"]
    print("单头形状", single["shapes"])
    print("单头权重 A", single["weights"])
    print("单头输出 O", single["output"])
    print("多头形状", multi["shapes"])
    print("多头权重 A", multi["weights_by_head"])
    print("多头投影后输出 O", multi["output"])
    print(f"完整记录写入 {output}")


if __name__ == "__main__":
    main()
