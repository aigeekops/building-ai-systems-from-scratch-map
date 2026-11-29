"""A tiny scalar automatic differentiation engine for learning purposes.

Gradient contract, deliberately PyTorch-like:

    for p in model.parameters():
        p.zero_grad()     # gradients accumulate, so clear them first
    loss.backward()
    for p in model.parameters():
        p.data -= lr * p.grad

``backward()`` adds into ``.grad`` instead of overwriting it. That is why real
frameworks make you call ``zero_grad()`` before every step.
"""

import math


class Value:
    """A single scalar in a computation graph."""

    def __init__(self, data, _children=(), _op=""):
        self.data = float(data)
        self.grad = 0.0
        # 保序去重，不用 set：set 的迭代顺序依赖对象 id，同一个脚本两次运行
        # 会得到不同的反向传播顺序，浮点结果随之在小数点后十几位分叉。
        # 教学实现最该守住的是"同样的输入得到同样的输出"。
        self._prev = tuple(dict.fromkeys(_children))
        self._op = _op
        self._backward = lambda: None

    def __repr__(self):
        return f"Value(data={self.data:.6f}, grad={self.grad:.6f})"

    def __add__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data + other.data, (self, other), "+")

        def _backward():
            self.grad += out.grad
            other.grad += out.grad

        out._backward = _backward
        return out

    def __radd__(self, other):
        return self + other

    def __neg__(self):
        return self * -1

    def __sub__(self, other):
        return self + (-other)

    def __rsub__(self, other):
        return other + (-self)

    def __mul__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data * other.data, (self, other), "*")

        def _backward():
            self.grad += other.data * out.grad
            other.grad += self.data * out.grad

        out._backward = _backward
        return out

    def __rmul__(self, other):
        return self * other

    def __pow__(self, power):
        if not isinstance(power, (int, float)):
            raise TypeError("power must be an int or float")
        out = Value(self.data ** power, (self,), f"**{power}")

        def _backward():
            self.grad += power * (self.data ** (power - 1)) * out.grad

        out._backward = _backward
        return out

    def __truediv__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        if other.data == 0.0:
            raise ZeroDivisionError("division by zero in Value")
        return self * (other ** -1)

    def __rtruediv__(self, other):
        if self.data == 0.0:
            raise ZeroDivisionError("division by zero in Value")
        return Value(other) * (self ** -1)

    def tanh(self):
        t = math.tanh(self.data)
        out = Value(t, (self,), "tanh")

        def _backward():
            self.grad += (1.0 - t * t) * out.grad

        out._backward = _backward
        return out

    def zero_grad(self):
        """Clear this node's gradient."""
        self.grad = 0.0

    def backward(self):
        """Accumulate d(self)/d(node) into .grad for every ancestor of self.

        Gradients are added, never overwritten: call zero_grad() on the
        parameters between steps, exactly as in PyTorch.
        """
        topo = []
        visited = set()

        def build_topo(node):
            if node not in visited:
                visited.add(node)
                for parent in node._prev:
                    build_topo(parent)
                topo.append(node)

        build_topo(self)

        self.grad = 1.0
        for node in reversed(topo):
            node._backward()
