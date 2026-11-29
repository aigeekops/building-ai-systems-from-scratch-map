import unittest

import numpy as np

from decoder_block import decoder_block, layer_norm
from examples.decoder_demo import decoder_example
from examples.i_want import two_head_projections
from self_attention import multi_head_attention


class DecoderBlockTests(unittest.TestCase):
    def test_layer_norm_uses_features_and_learnable_scale_and_shift(self):
        X = np.array([[1, 3, 5, 7], [2, 2, 2, 2]])
        gamma = np.array([1, 2, 1, 0.5])
        beta = np.array([0.1, 0.2, 0.3, 0.4])
        first = (X[0] - 4) / np.sqrt(5 + 1e-5) * gamma + beta
        np.testing.assert_allclose(layer_norm(X, gamma, beta), [first, beta], rtol=0, atol=1e-12)

    def test_block_shapes_and_attention_values_match_week_six(self):
        X, params = decoder_example()
        Y, steps = decoder_block(X, **params)
        expected = {
            "Q": (2, 4), "K": (2, 4), "V": (2, 4), "A": (2, 2, 2),
            "O_concat": (2, 4), "O_attn": (2, 4), "R1": (2, 4), "H": (2, 4),
            "U": (2, 8), "G": (2, 8), "F": (2, 4), "R2": (2, 4),
        }
        self.assertEqual({name: value.shape for name, value in steps.items()}, expected)
        self.assertEqual(Y.shape, X.shape)
        _, Q, K, V, W_O = two_head_projections()
        attention, weights = multi_head_attention(Q, K, V, num_heads=2)

        np.testing.assert_array_equal(steps["A"], weights)
        np.testing.assert_array_equal(steps["O_attn"], attention @ W_O)

    def test_post_norm_and_residual_paths(self):
        X, params = decoder_example()
        Y, steps = decoder_block(X, **params)
        first_residual = X + steps["O_attn"]
        H = layer_norm(first_residual)
        hidden = np.maximum(H @ params["W1"] + params["b1"], 0)
        second_residual = H + hidden @ params["W2"] + params["b2"]
        np.testing.assert_allclose(steps["R1"], first_residual, rtol=0, atol=1e-12)
        np.testing.assert_allclose(steps["H"], H, rtol=0, atol=1e-12)
        np.testing.assert_allclose(steps["R2"], second_residual, rtol=0, atol=1e-12)
        np.testing.assert_allclose(Y, layer_norm(second_residual), rtol=0, atol=1e-12)

    def test_changing_future_position_cannot_change_prefix_output(self):
        prefix, params = decoder_example()
        X = np.vstack((prefix, [0, 0, 1, 0]))
        changed = X.copy()
        changed[-1] = [3, -1, 2, 4]

        original, _ = decoder_block(X, **params)
        modified, _ = decoder_block(changed, **params)
        only_prefix, _ = decoder_block(prefix, **params)
        self.assertEqual(original.shape, (3, 4))
        np.testing.assert_allclose(original[:2], modified[:2], rtol=0, atol=1e-12)
        np.testing.assert_allclose(original[:2], only_prefix, rtol=0, atol=1e-12)

        unmasked, _ = decoder_block(X, causal=False, **params)
        changed_unmasked, _ = decoder_block(changed, causal=False, **params)
        self.assertFalse(np.allclose(unmasked[:2], changed_unmasked[:2]))

    def test_output_projection_cannot_broadcast_across_residual(self):
        X, params = decoder_example()
        params["W_O"] = params["W_O"][:, :1]
        with self.assertRaises(ValueError):
            decoder_block(X, **params)
