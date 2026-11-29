import tempfile
import unittest
from pathlib import Path

from software_factory import Task, delivery, orchestration, run_tasks


class FactoryTests(unittest.TestCase):
    def test_parallel_conflicts_and_resume(self):
        report = orchestration()
        self.assertEqual(report["first_attempt"]["waves"], [["data", "instructions"], ["index"], ["check"]])
        self.assertEqual(report["resumed"]["waves"], [["check"]])
        self.assertEqual(report["resumed"]["completed"]["check"]["sum"], 5)

    def test_cycle_rejected_before_work(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "result.json"
            tasks = [Task("a", ("b",), frozenset(), lambda _: self.fail("cycle ran")),
                     Task("b", ("a",), frozenset(), lambda _: self.fail("cycle ran"))]
            with self.assertRaises(ValueError):
                run_tasks(tasks, path)
            self.assertFalse(path.exists())

    def test_failed_gate_halts_delivery_then_budget_route_succeeds(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "delivery.json"
            report = delivery(path)
            self.assertFalse(report["first_delivered"])
            self.assertTrue(report["delivered"])
            self.assertIn('"route": "local"', path.read_text())
            self.assertEqual(report["resumed"]["waves"], [["gate"], ["deliver"]])
