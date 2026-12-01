import unittest

import numpy as np

from linear_regression import STEPS, fit, make_example


class LinearRegressionTests(unittest.TestCase):
    def test_first_update_matches_central_differences(self):
        X = np.array([[1.0, 2.0], [-2.0, 0.0], [0.5, 1.0]])
        y = np.array([1.0, -3.0, 2.0])
        learning_rate, h = 0.1, 1e-5

        def loss(w, b):
            return np.mean((X @ w + b - y)**2)

        w, b, _ = fit(X, y, learning_rate=learning_rate, steps=1)
        numeric_dw = [(loss(offset, 0.0) - loss(-offset, 0.0)) / (2 * h) for offset in h * np.eye(2)]
        numeric_db = (loss(np.zeros(2), h) - loss(np.zeros(2), -h)) / (2 * h)
        np.testing.assert_allclose(-w / learning_rate, numeric_dw, rtol=0, atol=1e-8)
        self.assertAlmostEqual(-b / learning_rate, numeric_db, places=8)

    def test_column_targets_do_not_broadcast(self):
        with self.assertRaises(ValueError):
            fit(np.ones((3, 1)), np.ones((3, 1)))

    def test_data_and_split_are_repeatable(self):
        example = make_example()
        for left, right in zip(example, make_example()):
            np.testing.assert_array_equal(left, right)
        _, _, train_idx, test_idx = example
        self.assertEqual((len(train_idx), len(test_idx)), (64, 16))
        np.testing.assert_array_equal(np.sort(np.concatenate((train_idx, test_idx))), np.arange(80))

    def test_loss_drops_and_held_out_predictions_are_accurate(self):
        X, y, train_idx, test_idx = make_example()
        w, b, losses = fit(X[train_idx], y[train_idx])
        train_mse = np.mean((X[train_idx] @ w + b - y[train_idx])**2)
        test_mse = np.mean((X[test_idx] @ w + b - y[test_idx])**2)
        self.assertEqual(losses.size, STEPS + 1)
        self.assertAlmostEqual(losses[-1], train_mse)
        self.assertLess(losses[-1], 0.01 * losses[0])
        self.assertLess(test_mse, 0.05)
