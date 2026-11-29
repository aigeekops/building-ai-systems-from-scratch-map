"""用本仓库的 Mini Autograd 训练一个 2-4-1 的 MLP 解决 XOR。

只依赖标准库。固定随机种子，结果可复现：

    python examples/xor.py
"""

import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from mini_autograd import Value  # noqa: E402


class Neuron:
    def __init__(self, nin):
        self.w = [Value(random.uniform(-1.0, 1.0)) for _ in range(nin)]
        self.b = Value(0.0)

    def __call__(self, x):
        activation = sum((wi * xi for wi, xi in zip(self.w, x)), self.b)
        return activation.tanh()

    def parameters(self):
        return self.w + [self.b]


class Layer:
    def __init__(self, nin, nout):
        self.neurons = [Neuron(nin) for _ in range(nout)]

    def __call__(self, x):
        return [neuron(x) for neuron in self.neurons]

    def parameters(self):
        return [p for neuron in self.neurons for p in neuron.parameters()]


class MLP:
    def __init__(self, nin, nouts):
        sizes = [nin] + list(nouts)
        self.layers = [Layer(sizes[i], sizes[i + 1]) for i in range(len(nouts))]

    def __call__(self, x):
        for layer in self.layers:
            x = layer(x)
        return x[0] if len(x) == 1 else x

    def parameters(self):
        return [p for layer in self.layers for p in layer.parameters()]


DATASET = [
    ([0.0, 0.0], 0.0),
    ([0.0, 1.0], 1.0),
    ([1.0, 0.0], 1.0),
    ([1.0, 1.0], 0.0),
]


def train(epochs=3000, learning_rate=0.05, seed=42, log_every=300):
    random.seed(seed)
    model = MLP(2, [4, 1])
    history = []

    for epoch in range(epochs):
        predictions = [model(x) for x, _ in DATASET]
        losses = [(pred - target) ** 2 for pred, (_, target) in zip(predictions, DATASET)]
        total_loss = sum(losses) / len(losses)

        # 先清零再反向：梯度是累加的，不清零会叠加上一步的值。
        for parameter in model.parameters():
            parameter.zero_grad()
        total_loss.backward()

        for parameter in model.parameters():
            parameter.data -= learning_rate * parameter.grad

        history.append((epoch, total_loss.data))
        if epoch % log_every == 0 or epoch == epochs - 1:
            print(f"epoch={epoch:4d} loss={total_loss.data:.6f}")

    return model, history


def main():
    model, _ = train()

    print("\nPredictions:")
    for x, target in DATASET:
        prediction = model(x)
        print(
            f"input={x} target={int(target)} "
            f"prediction={prediction.data:.4f}"
        )


if __name__ == "__main__":
    main()
