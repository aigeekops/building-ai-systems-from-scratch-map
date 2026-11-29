"""用 NumPy 实现缩放点积注意力和多头拼接。"""

import numpy as np


def scaled_dot_product_attention(Q, K, V, *, causal=True):
    """位置轴在倒数第二维，返回 (输出, 权重)。

    单头输入可用 (位置数, 特征数)。有多个头时，头轴放在位置轴之前。
    """
    Q, K, V = (np.asarray(matrix, dtype=np.float64) for matrix in (Q, K, V))
    if Q.ndim < 2 or Q.shape != K.shape or Q.shape[:-1] != V.shape[:-1]:
        raise ValueError("Q 和 K 的形状必须相同，V 必须与它们对齐头轴和位置轴")
    if Q.shape[-2] == 0 or Q.shape[-1] == 0 or V.shape[-1] == 0:
        raise ValueError("位置数和特征数必须大于 0")

    # 只交换键的两个末轴，保留头轴。
    scores = (Q @ K.swapaxes(-2, -1)) / np.sqrt(Q.shape[-1])
    if causal:
        future = np.triu(np.ones(scores.shape[-2:], dtype=bool), k=1)
        scores = np.where(future, -np.inf, scores)

    # 对每个查询位置沿键轴归一化。因果掩码保留对角线，至少有一项可见。
    scores = scores - scores.max(axis=-1, keepdims=True)
    weights = np.exp(scores)
    weights /= weights.sum(axis=-1, keepdims=True)
    return weights @ V, weights


def split_heads(matrix, num_heads):
    """把 (T, D) 的投影切成 (H, T, D/H)。"""
    matrix = np.asarray(matrix)
    if matrix.ndim != 2:
        raise ValueError("投影必须是二维矩阵 (T, D)")
    T, D = matrix.shape
    if not isinstance(num_heads, (int, np.integer)) or num_heads < 1 or D % num_heads != 0:
        raise ValueError("头数必须为正整数，且能整除投影宽度")
    return matrix.reshape(T, num_heads, D // num_heads).transpose(1, 0, 2)


def multi_head_attention(Q, K, V, *, num_heads, causal=True):
    """对相同宽度的 Q/K/V 分头计算，返回 (拼接输出, 各头权重)。"""
    Q, K, V = (np.asarray(matrix) for matrix in (Q, K, V))
    if Q.shape != K.shape or Q.shape != V.shape:
        raise ValueError("多头注意力的 Q、K、V 投影必须具有相同的形状")

    query, key, value = (split_heads(matrix, num_heads) for matrix in (Q, K, V))
    heads, weights = scaled_dot_product_attention(query, key, value, causal=causal)
    combined = heads.transpose(1, 0, 2).reshape(Q.shape)
    return combined, weights
