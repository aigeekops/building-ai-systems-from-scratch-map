import unittest
from pathlib import Path

import numpy as np

from mini_gpt import CharTokenizer, MiniGPT, next_char_window


class MiniGPTTests(unittest.TestCase):
    def setUp(self):
        corpus = Path(__file__).resolve().parents[1] / "docs/gpt-corpus.txt"
        self.text = corpus.read_text(encoding="utf-8")
        self.tokenizer = CharTokenizer(self.text)
        self.ids = self.tokenizer.encode(self.text)

    def make_model(self):
        return MiniGPT(
            len(self.tokenizer.characters), context_length=5, width=8, num_heads=2,
            rng=np.random.default_rng(42),
        )

    def test_input_and_next_character_labels_align(self):
        inputs, labels = next_char_window(self.ids, start=0, length=5)
        self.assertEqual(self.tokenizer.decode(inputs), "我想吃饭。")
        self.assertEqual(self.tokenizer.decode(labels), "想吃饭。\n")
        np.testing.assert_array_equal(inputs[1:], labels[:-1])
        self.assertEqual(self.tokenizer.decode(self.ids), self.text)

    def test_last_window_keeps_the_final_target(self):
        inputs, labels = next_char_window(self.ids, start=len(self.ids) - 6, length=5)
        self.assertEqual(self.tokenizer.decode(inputs), self.text[-6:-1])
        self.assertEqual(self.tokenizer.decode(labels), self.text[-5:])
        with self.assertRaises(ValueError):
            next_char_window(self.ids, start=len(self.ids) - 5, length=5)

    def test_future_characters_do_not_change_prefix_logits(self):
        model = self.make_model()
        first, _ = model.forward(self.tokenizer.encode("我想吃饭。"))
        second, _ = model.forward(self.tokenizer.encode("我想喝水。"))
        np.testing.assert_allclose(first[:2], second[:2], atol=1e-12)
        self.assertFalse(np.allclose(first[2:], second[2:]))

    def test_gradients_match_centered_differences(self):
        model = self.make_model()
        # 此窗口有两个「画」，也会校验字符嵌入的梯度累加。
        start = self.text.index("我想画画")
        inputs, labels = next_char_window(self.ids, start, length=5)
        _, gradients = model.loss_and_gradients(inputs, labels)
        self.assertEqual(gradients.keys(), model.parameters.keys())
        epsilon = 1e-5
        for name, parameter in model.parameters.items():
            with self.subTest(parameter=name):
                analytic = gradients[name]
                index = np.unravel_index(np.abs(analytic).argmax(), analytic.shape)
                self.assertGreater(abs(analytic[index]), 1e-7)
                original = parameter[index]
                parameter[index] = original + epsilon
                positive = model.loss(inputs, labels)
                parameter[index] = original - epsilon
                negative = model.loss(inputs, labels)
                parameter[index] = original
                self.assertAlmostEqual(analytic[index], (positive - negative) / (2 * epsilon), places=6)

    def test_generation_appends_one_character_per_step(self):
        model = self.make_model()
        prompt = self.tokenizer.encode("我想")
        result = model.generate(prompt, steps=9)
        self.assertEqual(result[:2], prompt.tolist())
        self.assertEqual(len(self.tokenizer.decode(result)), len(prompt) + 9)
        self.assertEqual(result, model.generate(prompt, steps=9))
