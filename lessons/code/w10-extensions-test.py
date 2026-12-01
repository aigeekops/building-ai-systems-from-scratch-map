import tempfile
import unittest
from pathlib import Path

import numpy as np

from gpt_extensions import load_weights, moe_budget, prepare_documents, save_weights
from mini_gpt import MiniGPT, rms_norm


class ExtensionsTests(unittest.TestCase):
    def test_rmsnorm_and_analytic_gradient(self):
        np.testing.assert_allclose(rms_norm(np.array([[3., 4.]]), np.ones(2)),
                                   [[0.848528, 1.131370]], atol=2e-6)
        model = MiniGPT(4, context_length=3, width=4, num_heads=2,
                        rng=np.random.default_rng(42), normalization="rms")
        x, y = np.array([0, 1, 0]), np.array([1, 0, 2])
        _, grad = model.loss_and_gradients(x, y)
        self.assertEqual(grad.keys(), model.parameters.keys())
        param = model.parameters["W_Q"]
        value = param[0, 0]
        eps = 1e-5
        param[0, 0] = value + eps
        high = model.loss(x, y)
        param[0, 0] = value - eps
        low = model.loss(x, y)
        self.assertAlmostEqual(grad["W_Q"][0, 0], (high - low) / (2 * eps), places=6)

    def test_experts_use_more_storage_than_one_route(self):
        budget = moe_budget(3216, 16, 32)
        self.assertEqual(budget["dense"]["total"], 3216)
        self.assertEqual(budget["moe"]["total"] - budget["moe"]["active"], 6 * 1072)

    def test_dedup_before_split_and_checkpoint(self):
        docs, report = prepare_documents(" A\nＡ\n\n我想 ")
        self.assertEqual(docs, ["A", "我想"])
        self.assertEqual((report["duplicates_removed"], report["empty_lines"]), (1, 1))
        rng = np.random.default_rng(1)
        model = MiniGPT(4, context_length=3, width=4, num_heads=2, rng=rng)
        restored = MiniGPT(4, context_length=3, width=4, num_heads=2, rng=rng)
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "weights.npz"
            save_weights(model, path)
            load_weights(restored, path)
        np.testing.assert_array_equal(model.forward(np.array([0, 1]))[0],
                                      restored.forward(np.array([0, 1]))[0])
