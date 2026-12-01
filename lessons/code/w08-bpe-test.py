import unittest
from pathlib import Path

from bpe import BOS_ID, EOS_ID, BPETokenizer, count_pairs, merge_pair

CORPUS = (Path(__file__).resolve().parents[1] / "docs/corpus.txt").read_text(encoding="utf-8").splitlines()


class BPETests(unittest.TestCase):
    def setUp(self):
        self.tokenizer = BPETokenizer.train(CORPUS)

    def test_counts_respect_document_boundaries(self):
        counts = count_pairs([list(text) for text in CORPUS])
        self.assertEqual(counts["我", "想"], 4)
        self.assertEqual(counts["想", "学"], 3)
        self.assertEqual(counts["学", "我"], 0)

    def test_training_recounts_and_breaks_ties_deterministically(self):
        expected = [
            (("我", "想"), 4),
            (("我想", "吃"), 2),
            (("我想", "学"), 2),
        ]
        self.assertEqual([(rule.pair, rule.count) for rule in self.tokenizer.merges], expected)
        reordered = BPETokenizer.train(reversed(CORPUS))
        self.assertEqual(reordered.merges, self.tokenizer.merges)
        self.assertEqual(reordered.learned_tokens, self.tokenizer.learned_tokens)

    def test_merging_overlaps_from_left_to_right(self):
        symbols = list("哈哈哈")
        self.assertEqual(count_pairs([symbols])["哈", "哈"], 2)
        self.assertEqual(merge_pair(symbols, ("哈", "哈")), ["哈哈", "哈"])

    def test_encoding_uses_learned_merge_order(self):
        tokenizer = BPETokenizer.train(["ab", "ab", "bc", "bc"])
        self.assertEqual(tokenizer.tokenize("abc"), ["ab", "c"])
        self.assertEqual(self.tokenizer.encode("我想吃饭"), [265, 263])

    def test_round_trip_preserves_unseen_characters_and_whitespace(self):
        text = "我想吃饭\r\n\t我想🥟  你想学 e\u0301 / é"
        ids = self.tokenizer.encode(text)
        self.assertEqual(self.tokenizer.decode(ids), text)
        self.assertEqual(self.tokenizer.encode("🥟"), list("🥟".encode("utf-8")))
        self.assertEqual(self.tokenizer.decode(self.tokenizer.encode("")), "")

    def test_special_ids_mark_boundaries_without_consuming_literal_text(self):
        text = "<BOS>我想学<EOS>"
        plain = self.tokenizer.encode(text)
        with_bounds = self.tokenizer.encode(text, add_special_tokens=True)
        self.assertEqual(with_bounds, [BOS_ID, *plain, EOS_ID])
        self.assertEqual(self.tokenizer.decode(with_bounds), text)
        self.assertEqual(self.tokenizer.decode(plain), text)

    def test_invalid_token_ids_raise(self):
        with self.assertRaises(ValueError):
            self.tokenizer.decode([1000])
        with self.assertRaises(ValueError):
            self.tokenizer.decode([-1])
