"""第 29 周，用一次受控故障检验请求追踪、区域边界与限额。"""

import threading


class DeliveryService:
    def __init__(self, primary, fallback, clock, *, regions, quote_cents=3, budget_cents=6, max_requests=4):
        self.primary, self.fallback, self.clock = primary, fallback, clock
        self.regions = frozenset(regions)
        self.quote, self.budget, self.max_requests = quote_cents, budget_cents, max_requests
        self.spent = self.requests = self.open_until = 0
        self.trace = []
        self.completed = {}
        self.lock = threading.Lock()

    def handle(self, request_id, region, topic):
        with self.lock:
            if region not in self.regions:
                return self.finish(request_id, "rejected", "region_boundary", 0)
            key = (region, request_id)
            if key in self.completed:
                return self.completed[key].copy()
            if self.requests >= self.max_requests:
                return self.finish(request_id, "rejected", "request_limit", 0)
            self.requests += 1
            if self.clock() < self.open_until:
                result = self.finish(request_id, "fallback", "circuit_open", 0, self.fallback(topic))
            elif self.spent + self.quote > self.budget:
                result = self.finish(request_id, "fallback", "budget_limit", 0, self.fallback(topic))
            else:
                self.spent += self.quote
                try:
                    answer = self.primary(topic)
                except TimeoutError:
                    self.open_until = self.clock() + 10
                    result = self.finish(request_id, "fallback", "upstream_timeout", self.quote, self.fallback(topic))
                else:
                    result = self.finish(request_id, "primary", "ok", self.quote, answer)
            self.completed[key] = result.copy()
            return result

    def finish(self, request_id, route, reason, cost, answer=None):
        event = {"request_id": request_id, "route": route, "reason": reason,
                 "simulated_cost_cents": cost, "budget_spent_cents": self.spent}
        self.trace.append(event)
        return {**event, "answer": answer}


def outage_report():
    now = [0]
    healthy = [False]
    upstream_calls = []

    def upstream(topic):
        upstream_calls.append(topic)
        if not healthy[0]:
            raise TimeoutError("受控故障")
        return "已接通主模型。"

    service = DeliveryService(upstream, lambda _: "请先提供订单号。", lambda: now[0], regions={"local"})
    samples = [service.handle("r1", "local", "退款"), service.handle("r2", "local", "退款"),
               service.handle("region-test", "outside", "退款")]
    now[0] = 10
    healthy[0] = True
    samples.extend(service.handle(f"r{step}", "local", "退款") for step in (3, 4, 5))
    return {"fault_injected": "第一个上游调用超时", "responses": samples, "trace": service.trace,
            "upstream_calls": len(upstream_calls), "budget_cents": service.budget,
            "budget_spent_cents": service.spent, "retention": "本地内存中仅保留教学 Trace 和去重结果"}
