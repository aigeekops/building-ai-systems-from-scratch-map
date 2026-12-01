import unittest

import numpy as np

from examples.xor import DATASET, scalar_train, xor_arrays
from mini_mlp import MiniMLP, stable_softmax, train


class MiniMLPTests(unittest.TestCase):
    def test_initial_parameters_and_gradients_match_week_four(self):
        X, y = xor_arrays()
        matrix = MiniMLP()
        scalar, history = scalar_train(epochs=1, learning_rate=0.0)
        loss, grads = matrix.loss_and_gradients(X, y)
        self.assertAlmostEqual(loss, history[0][1], places=12)

        for index, layer in enumerate(scalar.layers):
            W, b = (matrix.W1, matrix.b1) if index == 0 else (matrix.W2, matrix.b2)
            dW = np.array([[weight.grad for weight in unit.w] for unit in layer.neurons]).T
            db = np.array([unit.b.grad for unit in layer.neurons])
            np.testing.assert_allclose(grads[2 * index], dW, rtol=0, atol=1e-12)
            np.testing.assert_allclose(grads[2 * index + 1], db, rtol=0, atol=1e-12)

            expected_W = np.array([[p.data for p in unit.w] for unit in layer.neurons]).T
            expected_b = np.array([unit.b.data for unit in layer.neurons])
            np.testing.assert_array_equal(W, expected_W)
            np.testing.assert_array_equal(b, expected_b)

    def test_full_training_reproduces_xor_in_both_versions(self):
        X, y = xor_arrays()
        matrix, history = train(X, y)
        scalar, scalar_history = scalar_train()
        predictions = matrix.predict(X).ravel()
        np.testing.assert_allclose(history, [loss for _, loss in scalar_history], rtol=0, atol=1e-10)
        np.testing.assert_allclose(predictions, [scalar(x).data for x, _ in DATASET], rtol=0, atol=1e-10)
        np.testing.assert_array_equal(predictions >= 0.5, y.ravel())
        self.assertLess(history[-1], 0.002)

    def test_training_rejects_broadcastable_targets(self):
        X, y = xor_arrays()
        with self.assertRaises(ValueError):
            train(X, y.ravel())


class SoftmaxTests(unittest.TestCase):
    def test_large_positive_and_negative_shifts_preserve_probabilities(self):
        logits = np.array([0.0, 1.0, 2.0])
        expected = np.exp(logits) / np.exp(logits).sum()
        with np.errstate(over="raise", invalid="raise", divide="raise"):
            result = stable_softmax(np.stack((logits + 1000, logits - 1000)))
        np.testing.assert_allclose(result, np.stack((expected, expected)), rtol=0, atol=1e-15)
        np.testing.assert_allclose(result.sum(axis=1), [1.0, 1.0], rtol=0, atol=1e-15)

    def test_finite_float64_endpoints_do_not_overflow(self):
        limit = np.finfo(np.float64).max
        with np.errstate(over="raise", invalid="raise", divide="raise"):
            result = stable_softmax([[limit, 0.0, -limit], [-limit, -limit, -limit]])
        np.testing.assert_allclose(result, [[1.0, 0.0, 0.0], [1 / 3, 1 / 3, 1 / 3]], rtol=0, atol=1e-15)
