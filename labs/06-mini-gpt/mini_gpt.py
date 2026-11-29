"""一层字符级 GPT。前向调用第 7 周的 Post-LN Decoder Block。"""

import sys
from pathlib import Path

import numpy as np

# 练习 ZIP 和仓库沿用相同的并列目录，直接载入第 7 周的两个模块。
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "05-mini-transformer"))
from decoder_block import decoder_block, layer_norm
from self_attention import split_heads


class CharTokenizer:
    def __init__(self, text):
        self.characters = tuple(sorted(set(text)))
        self.ids = {character: index for index, character in enumerate(self.characters)}

    def encode(self, text):
        return np.array([self.ids[character] for character in text], dtype=np.int64)

    def decode(self, ids):
        return "".join(self.characters[index] for index in ids)


def next_char_window(ids, start, length):
    """从 length + 1 个字符取两段，在每个输入位置监督它的下一字符。"""
    if length < 1 or start < 0 or start + length >= len(ids):
        raise ValueError("窗口必须留出最后一个输入位置的下一字符")
    return ids[start:start + length], ids[start + 1:start + length + 1]


def cross_entropy(logits, targets):
    """返回逐位置平均的负对数似然，以及对 logits 的梯度。"""
    if targets.shape != (logits.shape[0],):
        raise ValueError("每行 logits 必须与一个下一字符标签对齐")
    rows = np.arange(len(targets))
    shifted = logits - logits.max(axis=-1, keepdims=True)
    numerator = np.exp(shifted)
    normalizer = numerator.sum(axis=-1, keepdims=True)
    loss = (np.log(normalizer[:, 0]) - shifted[rows, targets]).mean()
    d_logits = numerator / normalizer
    d_logits[rows, targets] -= 1
    return float(loss), d_logits / len(targets)


def layer_norm_backward(dY, X, gamma):
    centered = X - X.mean(axis=-1, keepdims=True)
    # epsilon 沿用第 7 周 layer_norm 的默认值。
    inv_std = 1 / np.sqrt((centered ** 2).mean(axis=-1, keepdims=True) + 1e-5)
    normalized = centered * inv_std
    d_normalized = dY * gamma
    dX = inv_std * (
        d_normalized
        - d_normalized.mean(axis=-1, keepdims=True)
        - normalized * (d_normalized * normalized).mean(axis=-1, keepdims=True)
    )
    return dX, (dY * normalized).sum(axis=0), dY.sum(axis=0)


def rms_norm(X, gamma, _beta=None):
    return X / np.sqrt((X ** 2).mean(axis=-1, keepdims=True) + 1e-5) * gamma


def rms_norm_backward(dY, X, gamma):
    inv_rms = 1 / np.sqrt((X ** 2).mean(axis=-1, keepdims=True) + 1e-5)
    normalized = X * inv_rms
    scaled = dY * gamma
    dX = inv_rms * (scaled - normalized * (scaled * normalized).mean(axis=-1, keepdims=True))
    return dX, (dY * normalized).sum(axis=0), None


class MiniGPT:
    def __init__(self, vocab_size, *, context_length, width, num_heads, rng, normalization="layer"):
        self.context_length = context_length
        self.num_heads = num_heads
        self.normalize, self.norm_backward = {
            "layer": (layer_norm, layer_norm_backward),
            "rms": (rms_norm, rms_norm_backward),
        }[normalization]
        ff_width = 2 * width

        def weight(fan_in, fan_out):
            return rng.normal(0, fan_in ** -0.5, size=(fan_in, fan_out))

        self.block = {name: weight(width, width) for name in ("W_Q", "W_K", "W_V", "W_O")}
        self.block.update({
            "W1": weight(width, ff_width), "b1": np.zeros(ff_width),
            "W2": weight(ff_width, width), "b2": np.zeros(width),
            "gamma1": np.ones(width), "gamma2": np.ones(width),
        })
        if normalization == "layer":
            self.block.update(beta1=np.zeros(width), beta2=np.zeros(width))
        self.parameters = {
            "E": rng.normal(0, 0.2, size=(vocab_size, width)),
            "P": rng.normal(0, 0.2, size=(context_length, width)),
            "W_vocab": weight(width, vocab_size),
            **self.block,
        }

    def forward(self, ids):
        if ids.ndim != 1 or not 1 <= len(ids) <= self.context_length:
            raise ValueError("输入必须是非空的一维字符 ID，且长度不超过上下文窗口")
        p = self.parameters
        X = p["E"][ids] + p["P"][:len(ids)]
        Y, cache = decoder_block(
            X, num_heads=self.num_heads, causal=True, normalize=self.normalize, **self.block,
        )
        return Y @ p["W_vocab"], (X, Y, cache)

    def loss(self, ids, targets):
        logits, _ = self.forward(ids)
        loss, _ = cross_entropy(logits, targets)
        return loss

    def loss_and_gradients(self, ids, targets):
        p = self.parameters
        logits, (X, Y, c) = self.forward(ids)
        loss, d_logits = cross_entropy(logits, targets)
        grad = {"W_vocab": Y.T @ d_logits}
        dY = d_logits @ p["W_vocab"].T

        dR2, grad["gamma2"], d_beta2 = self.norm_backward(dY, c["R2"], p["gamma2"])
        grad["W2"] = c["G"].T @ dR2
        grad["b2"] = dR2.sum(axis=0)
        dU = (dR2 @ p["W2"].T) * (c["U"] > 0)
        grad["W1"] = c["H"].T @ dU
        grad["b1"] = dU.sum(axis=0)
        # 残差节点的梯度还会沿直连分支回到 H。
        dH = dR2 + dU @ p["W1"].T

        dR1, grad["gamma1"], d_beta1 = self.norm_backward(dH, c["R1"], p["gamma1"])
        if d_beta1 is not None:
            grad.update(beta1=d_beta1, beta2=d_beta2)
        grad["W_O"] = c["O_concat"].T @ dR1
        dO = split_heads(dR1 @ p["W_O"].T, self.num_heads)
        Q, K, V = (split_heads(c[name], self.num_heads) for name in ("Q", "K", "V"))
        A = c["A"]
        dA = dO @ V.swapaxes(-2, -1)
        # 被掩码的位置在 A 中为 0，因此对这些分数的梯度也为 0。
        d_scores = A * (dA - (dA * A).sum(axis=-1, keepdims=True)) / np.sqrt(Q.shape[-1])
        dQ = d_scores @ K
        dK = d_scores.swapaxes(-2, -1) @ Q
        dV = A.swapaxes(-2, -1) @ dO

        dX = dR1.copy()
        for name, d_heads in (("W_Q", dQ), ("W_K", dK), ("W_V", dV)):
            d_projection = d_heads.transpose(1, 0, 2).reshape(X.shape)
            grad[name] = X.T @ d_projection
            dX += d_projection @ p[name].T
        grad["E"] = np.zeros_like(p["E"])
        np.add.at(grad["E"], ids, dX)  # 同一字符在窗口出现多次时，累加对应行的梯度。
        grad["P"] = np.zeros_like(p["P"])
        grad["P"][:len(ids)] = dX
        return loss, grad

    def train_step(self, ids, targets, learning_rate):
        loss, gradients = self.loss_and_gradients(ids, targets)
        for name, parameter in self.parameters.items():
            parameter -= learning_rate * gradients[name]
        return loss

    def generate(self, prompt_ids, steps):
        sequence = list(prompt_ids)
        if not sequence or steps < 0:
            raise ValueError("提示词至少含一个字符，生成步数不能为负")
        for _ in range(steps):
            context = np.array(sequence[-self.context_length:], dtype=np.int64)
            logits, _ = self.forward(context)
            sequence.append(int(logits[-1].argmax()))
        return sequence
