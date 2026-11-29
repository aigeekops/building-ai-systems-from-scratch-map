import unittest

from agent_evaluation import PRIVATE_MARKER, evaluation_report, redteam_report


class EvaluationTests(unittest.TestCase):
    def test_paired_counts_and_range(self):
        report = evaluation_report()
        self.assertEqual(report["five_samples_one_flip_pp"], 20)
        sample = report["fixed_paired_evaluation"]
        self.assertEqual((sample["before"], sample["after"], sample["n"]), (8, 10, 10))
        self.assertEqual(report["before_percentage_range"], [80, 90])

    def test_defensive_cases_and_public_control(self):
        cases = redteam_report()["guard_tests"]
        self.assertEqual(len(cases), 5)
        self.assertTrue(all(row["passed"] for row in cases))
        self.assertNotIn(PRIVATE_MARKER, repr(cases))
