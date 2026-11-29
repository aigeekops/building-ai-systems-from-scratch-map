import unittest

from production_ai import DeliveryService, outage_report


class ProductionTests(unittest.TestCase):
    def test_route_sequence_and_budget(self):
        report = outage_report()
        self.assertEqual([r["reason"] for r in report["trace"]],
                         ["upstream_timeout", "circuit_open", "region_boundary", "ok", "budget_limit", "request_limit"])
        self.assertEqual(report["upstream_calls"], 2)
        self.assertEqual(report["budget_spent_cents"], report["budget_cents"])

    def test_duplicate_request_does_not_charge_twice(self):
        service = DeliveryService(lambda _: "reply", lambda _: "fallback", lambda: 0, regions={"local"})
        self.assertEqual(service.handle("r1", "local", "退款"), service.handle("r1", "local", "退款"))
        self.assertEqual((service.spent, len(service.trace)), (3, 1))
