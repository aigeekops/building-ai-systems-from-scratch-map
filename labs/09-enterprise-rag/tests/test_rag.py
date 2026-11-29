import unittest

from enterprise_rag import get_fixture, run, vector_demo


class RAGTests(unittest.TestCase):
    def test_normalization_flips_ordering(self):
        scores = vector_demo()
        self.assertGreater(scores["A"]["dot"], scores["B"]["dot"])
        self.assertLess(scores["A"]["cosine"], scores["B"]["cosine"])

    def test_citation_has_exact_evidence_and_failure_has_none(self):
        result = run(18)
        source = get_fixture()["corpus"][0]
        self.assertEqual(result["retrieval_hit"]["citations"][0]["evidence"], source["text"])
        self.assertEqual(result["no_evidence"]["citations"], [])

    def test_rerank_improves_fixed_query_set(self):
        result = run(19)
        self.assertEqual(result["baseline"]["mean_recall"], 0.75)
        self.assertEqual(result["reranked"]["mean_recall"], 1)
