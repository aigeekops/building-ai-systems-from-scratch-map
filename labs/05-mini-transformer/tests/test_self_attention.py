import unittest
from functools import partial

import numpy as np

from examples.i_want import two_head_projections, week_two_qkv
from self_attention import multi_head_attention, scaled_dot_product_attention, split_heads


class SelfAttentionTests(unittest.TestCase):
    def test_single_head_reproduces_week_two(self):
        Q, K, V = week_two_qkv()
        output, weights = scaled_dot_product_attention(Q, K, V)
        np.testing.assert_array_equal(Q @ K.T, [[1, 0], [1, 2]])
        np.testing.assert_allclose(weights, [[1, 0], [0.330238450673, 0.669761549327]], rtol=0, atol=1e-10)
        np.testing.assert_array_equal(output, weights)
        np.testing.assert_array_equal(weights[0], [1, 0])

    def test_two_heads_keep_order_shapes_and_head_width_scaling(self):
        X, Q, K, V, W_O = two_head_projections()
        self.assertEqual(X.shape, (2, 4))
        for projected, week_two in zip((Q, K, V), week_two_qkv()):
            self.assertEqual(projected.shape, (2, 4))
            heads = split_heads(projected, 2)
            self.assertEqual(heads.shape, (2, 2, 2))
            np.testing.assert_array_equal(heads[0], week_two)

        combined, weights = multi_head_attention(Q, K, V, num_heads=2)
        self.assertEqual(weights.shape, (2, 2, 2))
        self.assertEqual(combined.shape, (2, 4))
        np.testing.assert_allclose(
            weights[:, 1], [[0.330238450673, 0.669761549327], [0.669761549327, 0.330238450673]],
            rtol=0, atol=1e-10,
        )
        np.testing.assert_allclose(
            combined @ W_O, [[3, 0, 2, 0], [1.669761549327, 1.330238450673, 1.339523098654, 0.660476901346]],
            rtol=0, atol=1e-10,
        )

    def test_one_head_path_matches_single_head(self):
        Q, K, V = week_two_qkv()
        output, weights = scaled_dot_product_attention(Q, K, V)
        combined, by_head = multi_head_attention(Q, K, V, num_heads=1)
        np.testing.assert_array_equal(combined, output)
        np.testing.assert_array_equal(by_head[0], weights)

    def test_future_change_cannot_affect_prefix_with_causal_mask(self):
        original = np.eye(4)[:3]
        changed = original.copy()
        changed[-1] = [2, 1, 3, 4]
        future_rows, future_cols = np.triu_indices(len(original), k=1)
        implementations = (
            ("single", scaled_dot_product_attention),
            ("multi", partial(multi_head_attention, num_heads=2)),
        )
        for name, attend in implementations:
            with self.subTest(attention=name):
                output, weights = attend(original, original, original)
                after_change, _ = attend(changed, changed, changed)
                np.testing.assert_array_equal(weights[..., future_rows, future_cols], 0)
                np.testing.assert_allclose(weights.sum(axis=-1), 1, rtol=0, atol=1e-15)
                np.testing.assert_array_equal(after_change[:2], output[:2])

                # 关闭掩码的反例，证明更改的未来位置确实能改变原来的前缀。
                unmasked, unmasked_weights = attend(original, original, original, causal=False)
                changed_unmasked, _ = attend(changed, changed, changed, causal=False)
                self.assertTrue(np.all(unmasked_weights[..., future_rows, future_cols] > 0))
                self.assertFalse(np.allclose(changed_unmasked[:2], unmasked[:2]))

    def test_incompatible_shapes_and_head_counts_raise(self):
        Q, K, V = week_two_qkv()
        with self.assertRaises(ValueError):
            scaled_dot_product_attention(Q, K[:, :1], V)
        with self.assertRaises(ValueError):
            scaled_dot_product_attention(Q[:0], K[:0], V[:0])
        for head_count in (0, 3, 2.0):
            with self.subTest(head_count=head_count), self.assertRaises(ValueError):
                multi_head_attention(Q, K, V, num_heads=head_count)
