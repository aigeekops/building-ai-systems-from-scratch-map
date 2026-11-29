import asyncio
import unittest

from mcp_lesson import VERSION, demo
from mini_agent_runtime import BAD_ARGS, CORRECT, LOOKUP, regression, run_agent


class RuntimeTests(unittest.TestCase):
    def test_regression_and_budget_trace(self):
        self.assertTrue(all(case["passed"] for case in regression().values()))
        denied = run_agent([LOOKUP], allowed=())
        self.assertEqual(denied["trace"][-1]["event"], "tool_denied")
        stopped = run_agent([LOOKUP, CORRECT], token_budget=4)
        self.assertEqual((stopped["status"], stopped["model_calls"]), ("budget", 1))

    def test_invalid_arguments_are_distinct_from_denied_tools(self):
        fixed = run_agent([BAD_ARGS, LOOKUP, CORRECT])
        self.assertEqual(fixed["status"], "finished")
        self.assertEqual(fixed["trace"][1]["event"], "invalid_arguments")
        self.assertEqual(run_agent([BAD_ARGS], recover_validation=False)["status"], "invalid")

    def test_stdio_negotiation_discovery_call_error(self):
        trace = asyncio.run(demo())["trace"]
        self.assertEqual(trace[0]["response"]["result"]["protocolVersion"], VERSION)
        self.assertIsNone(trace[1]["response"])
        self.assertEqual(trace[2]["response"]["result"]["tools"][0]["name"], "lookup")
        self.assertIn("订单号", trace[3]["response"]["result"]["content"][0]["text"])
        self.assertEqual(trace[4]["response"]["error"]["code"], -32602)
