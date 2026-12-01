import math
import unittest

from mini_autograd import Value


class TestMiniAutograd(unittest.TestCase):
    def assertClose(self, actual, expected, places=6):
        self.assertAlmostEqual(actual, expected, places=places)

    def test_add_and_multiply(self):
        a, b, c = Value(2), Value(3), Value(4)
        loss = (a + b) * c
        self.assertClose(loss.data, 20)
        loss.backward()
        self.assertClose(a.grad, 4)
        self.assertClose(b.grad, 4)
        self.assertClose(c.grad, 5)

    def test_subtraction_and_division(self):
        x = Value(6)
        y = Value(3)
        loss = (x - y) / y
        loss.backward()
        self.assertClose(loss.data, 1)
        self.assertClose(x.grad, 1 / 3)
        self.assertClose(y.grad, -6 / 9)

    def test_reflected_operators(self):
        x = Value(2)
        loss = 3 - x + 1 / x
        loss.backward()
        self.assertClose(loss.data, 1.5)
        self.assertClose(x.grad, -1 + -1 / (2 ** 2))

    def test_gradient_accumulation_for_shared_node(self):
        a = Value(3)
        loss = a * a
        loss.backward()
        self.assertClose(a.grad, 6)

    def test_prev_preserves_order(self):
        """_prev 必须是保序元组。用 set 会让反向传播顺序随对象 id 变化，
        同一个脚本两次运行会得到不同的浮点结果。"""
        a, b = Value(1), Value(2)
        out = a + b
        self.assertIsInstance(out._prev, tuple)
        self.assertEqual(list(out._prev), [a, b])

        # 同一个子节点出现两次只保留一份，梯度仍由闭包累加两次
        dup = a * a
        self.assertEqual(list(dup._prev), [a])

    def test_power_and_tanh(self):
        x = Value(2)
        y = (x ** 3).tanh()
        y.backward()

        t = math.tanh(8)
        expected = (1 - t * t) * 12
        self.assertClose(x.grad, expected)

    def test_numeric_gradient(self):
        x = Value(2)
        y = (x + 3) ** 2
        y.backward()

        eps = 1e-6
        f = lambda v: (v + 3) ** 2
        numeric = (f(2 + eps) - f(2 - eps)) / (2 * eps)
        self.assertClose(x.grad, numeric, places=5)

    def test_gradients_accumulate_until_zeroed(self):
        """两次 backward 之间不清零，梯度会叠加 —— 这正是 PyTorch 要 zero_grad 的原因。"""
        x = Value(2)
        x.zero_grad()
        (x * 3).backward()
        self.assertClose(x.grad, 3)
        (x * 3).backward()
        self.assertClose(x.grad, 6)

        x.zero_grad()
        self.assertClose(x.grad, 0)
        (x * 3).backward()
        self.assertClose(x.grad, 3)

    def test_division_by_zero_is_explicit(self):
        x = Value(1)
        with self.assertRaises(ZeroDivisionError):
            x / Value(0)
        with self.assertRaises(ZeroDivisionError):
            x / 0


if __name__ == "__main__":
    unittest.main()
