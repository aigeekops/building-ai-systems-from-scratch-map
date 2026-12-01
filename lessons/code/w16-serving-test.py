import unittest

from llm_serving import FakeBackend, SlidingLimit, check_ticket, demos, stream_events, structured_output


class ServingTests(unittest.TestCase):
    def test_retries_only_before_anything_was_sent(self):
        self.assertEqual(list(stream_events(FakeBackend(fail_before_first=1), "x"))[-1],
                         {"event": "done", "attempts": 2})

        class AfterFirst:
            def chunks(self, prompt, deadline):
                yield "partial"
                raise TimeoutError()

        tail = list(stream_events(AfterFirst(), "x"))
        self.assertEqual([item["event"] for item in tail], ["text", "error"])
        self.assertEqual(tail[-1]["attempts"], 1)

    def test_rate_limit_and_shared_deadline(self):
        clock = [0]
        limit = SlidingLimit(1, 5, clock=lambda: clock[0])
        self.assertTrue(limit.allow("reader"))
        self.assertFalse(limit.allow("reader"))
        clock[0] = 5
        self.assertTrue(limit.allow("reader"))
        ticks = iter([0, 2, 2])
        self.assertEqual(list(stream_events(FakeBackend(), "x", clock=lambda: next(ticks)))[0]["event"], "error")

    def test_schema_and_fallback(self):
        with self.assertRaises(ValueError):
            check_ticket('{"topic":"退款","needs_human":1}')
        self.assertEqual(structured_output(lambda _: "bad")["source"], "fallback")
        self.assertEqual(demos(17)["first_attempt_rejections"], 2)
