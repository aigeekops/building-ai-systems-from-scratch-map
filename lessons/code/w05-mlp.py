"""用 NumPy 手写 2–4–1 MLP 的前向计算和反向传播。"""

import random

import numpy as np

SEED = 42
EPOCHS = 3000
LEARNING_RATE = 0.05


class MiniMLP:
    def __init__(self, seed=SEED):
        rng = random.Random(seed)
        # 第 4 周按神经元抽权重。把每个神经元的权重放在矩阵的一列。
        self.W1 = np.array([[rng.uniform(-1.0, 1.0) for _ in range(2)] for _ in range(4)]).T
        self.b1 = np.zeros(4)
        self.W2 = np.array([rng.uniform(-1.0, 1.0) for _ in range(4)])[:, None]
        self.b2 = np.zeros(1)

    def forward(self, X):
        H = np.tanh(X @ self.W1 + self.b1)
        prediction = np.tanh(H @ self.W2 + self.b2)
        return H, prediction

    def predict(self, X):
        return self.forward(X)[1]

    def loss_and_gradients(self, X, y):
        H, prediction = self.forward(X)
        r = prediction - y
        loss = np.mean(r**2)

        dZ2 = (2.0 / y.size) * r * (1.0 - prediction**2)
        dW2 = H.T @ dZ2
        db2 = dZ2.sum(axis=0)
        dZ1 = (dZ2 @ self.W2.T) * (1.0 - H**2)
        dW1 = X.T @ dZ1
        db1 = dZ1.sum(axis=0)
        return loss, (dW1, db1, dW2, db2)

    def train_step(self, X, y, learning_rate):
        loss, (dW1, db1, dW2, db2) = self.loss_and_gradients(X, y)
        self.W1 -= learning_rate * dW1
        self.b1 -= learning_rate * db1
        self.W2 -= learning_rate * dW2
        self.b2 -= learning_rate * db2
        return loss


def train(X, y, *, epochs=EPOCHS, learning_rate=LEARNING_RATE, seed=SEED):
    X = np.asarray(X, dtype=np.float64)
    y = np.asarray(y, dtype=np.float64)
    if X.ndim != 2 or X.shape[1] != 2 or len(X) == 0 or y.shape != (len(X), 1):
        raise ValueError("X 和 y 的形状应分别为 (样本数, 2) 和 (样本数, 1)")
    if epochs < 1 or not np.isfinite(learning_rate) or learning_rate <= 0:
        raise ValueError("轮数至少为 1，学习率应为有限正数")

    model = MiniMLP(seed)
    history = np.empty(epochs, dtype=np.float64)
    for epoch in range(epochs):
        history[epoch] = model.train_step(X, y, learning_rate)
    return model, history


def stable_softmax(logits):
    """将有限分数沿最后一轴转换为概率。"""
    scores = np.asarray(logits, dtype=np.float64)
    if scores.ndim == 0 or scores.shape[-1] == 0 or not np.isfinite(scores).all():
        raise ValueError("Softmax 需要至少一列，且所有分数都必须有限")

    maximum = scores.max(axis=-1, keepdims=True)
    shifted = np.full_like(scores, -np.inf)
    # 在 float64 中 exp(-1024) 已为 0。跳过这些项也避免两个极端分数相减时溢出。
    np.subtract(scores, maximum, out=shifted, where=scores >= maximum - 1024.0)
    weights = np.exp(shifted)
    return weights / weights.sum(axis=-1, keepdims=True)
