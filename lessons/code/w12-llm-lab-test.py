import unittest

import numpy as np

from mini_llm_lab import dpo_report, lora_report, pack_nf4, scheduler, unpack_nf4


class MiniLLMLabTests(unittest.TestCase):
    def test_nf4_nibble_order_shape_and_zero(self):
        matrix = np.array([[-1.0, 0.0, 1.0], [0.0, -1.0, 1.0]])
        packed, scales = pack_nf4(matrix)
        self.assertEqual(packed.nbytes, 8)
        np.testing.assert_array_equal(unpack_nf4(packed, scales, matrix.shape), matrix)

    def test_trainable_rank_and_budget(self):
        result = lora_report()
        for name in ("lora", "nf4_lora"):
            self.assertEqual(result[name]["delta_rank"], 1)
            self.assertEqual(result[name]["trained"], 10)
            self.assertLess(result[name]["loss"][-1][1], result[name]["loss"][0][1])

    def test_preference_loss_and_scheduler(self):
        result = dpo_report()
        self.assertLess(result["loss"][-1][1], result["loss"][0][1])
        self.assertFalse(result["held_out_conflict"]["matched"])
        self.assertEqual(len(scheduler([1, 4, 2], continuous=True)), 4)
        self.assertEqual(len(scheduler([1, 4, 2], continuous=False)), 6)
