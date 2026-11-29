import tempfile
import unittest
from pathlib import Path

from coding_agent import ROOT, compare_harnesses, explain_issue, project_path, sandbox_report


class CodingTests(unittest.TestCase):
    def test_issue_evidence_diff_and_read_only(self):
        source = ROOT / "docs/fixture_repo/counter.py"
        snapshot = source.read_bytes()
        report = explain_issue()
        self.assertIn("+    return max(0, count)", report["diff"])
        self.assertEqual(snapshot, source.read_bytes())
        with tempfile.TemporaryDirectory() as path:
            with self.assertRaises(PermissionError):
                project_path(Path(path), "../outside.txt")

    def test_command_path_timeout(self):
        report = sandbox_report()
        self.assertEqual([event["status"] for event in report["calls"]],
                         ["ok", "blocked", "blocked", "timeout"])
        self.assertEqual(report["files"], ["report.txt"])
        self.assertFalse(report["outside_written"])

    def test_same_cases_for_both_harnesses(self):
        report = compare_harnesses()
        self.assertEqual((report["fail_fast_passed"], report["validation_feedback_passed"]), (4, 5))
        self.assertEqual(list(report["changed"]), ["repair_arguments"])
