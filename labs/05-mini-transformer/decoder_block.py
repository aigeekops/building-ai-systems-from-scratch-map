"""用 NumPy 和第 6 周的因果注意力实现 Post-LN Decoder Block。"""

import numpy as np

from self_attention import multi_head_attention


def layer_norm(X, gamma=None, beta=None, *, eps=1e-5):
    """沿特征轴独立归一化每个位置，再按特征做仿射变换。"""
    X = np.asarray(X, dtype=np.float64)
    if X.ndim != 2 or X.size == 0:
        raise ValueError("LayerNorm 的输入必须是非空的 (位置, 特征) 矩阵")
    if not np.isfinite(eps) or eps <= 0:
        raise ValueError("eps 必须为有限正数")

    width = X.shape[-1]
    gamma = np.ones(width) if gamma is None else np.asarray(gamma)
    beta = np.zeros(width) if beta is None else np.asarray(beta)
    if gamma.shape != (width,) or beta.shape != (width,):
        raise ValueError("gamma 和 beta 各有一个值对应每项特征")

    centered = X - X.mean(axis=-1, keepdims=True)
    variance = (centered ** 2).mean(axis=-1, keepdims=True)
    return centered / np.sqrt(variance + eps) * gamma + beta


def decoder_block(
    X, *, W_Q, W_K, W_V, W_O, W1, b1, W2, b2, num_heads,
    gamma1=None, beta1=None, gamma2=None, beta2=None, causal=True,
    normalize=layer_norm,
):
    """依次计算因果注意力、Add & Norm、前馈网络和第二次 Add & Norm。"""
    X = np.asarray(X, dtype=np.float64)
    if X.ndim != 2 or X.size == 0:
        raise ValueError("X 必须是非空的 (位置, 模型宽度) 矩阵")
    D = X.shape[-1]
    if any(np.shape(W) != (D, D) for W in (W_Q, W_K, W_V, W_O)):
        raise ValueError("注意力投影的形状都必须为 (模型宽度, 模型宽度)")
    first_shape = np.shape(W1)
    if len(first_shape) != 2 or first_shape[0] != D or first_shape[1] == 0:
        raise ValueError("W1 的形状必须为 (模型宽度, 前馈宽度)")
    d_ff = first_shape[1]
    if np.shape(b1) != (d_ff,) or np.shape(W2) != (d_ff, D) or np.shape(b2) != (D,):
        raise ValueError("前馈网络必须扩到前馈宽度，再投影回模型宽度")

    Q, K, V = X @ W_Q, X @ W_K, X @ W_V
    O_concat, A = multi_head_attention(Q, K, V, num_heads=num_heads, causal=causal)
    O_attn = O_concat @ W_O
    R1 = X + O_attn
    H = normalize(R1, gamma1, beta1)

    U = H @ W1 + b1
    G = np.maximum(U, 0)
    F = G @ W2 + b2
    R2 = H + F
    Y = normalize(R2, gamma2, beta2)

    return Y, {
        "Q": Q, "K": K, "V": V, "A": A,
        "O_concat": O_concat, "O_attn": O_attn, "R1": R1, "H": H,
        "U": U, "G": G, "F": F, "R2": R2,
    }
