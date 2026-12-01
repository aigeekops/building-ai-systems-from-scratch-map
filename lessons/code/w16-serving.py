"""第 16–17 周，同一流式接口、两个本地后端、结构化输出。"""

import argparse
import json
import os
import threading
import time
from collections import defaultdict, deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.error import URLError
from urllib.request import Request, urlopen


class FakeBackend:
    def __init__(self, responses=(("你", "好"),), fail_before_first=0):
        self.responses = tuple(responses)
        self.failures = fail_before_first
        self.lock = threading.Lock()

    def chunks(self, prompt, deadline):
        with self.lock:
            if self.failures:
                self.failures -= 1
                raise TimeoutError("模拟上游首包超时")
            response = self.responses[0]
        yield from response


class LocalCorpusBackend:
    """本地词表后端。按最后一个词选续句，接口与生成模型相同。"""

    def chunks(self, prompt, deadline):
        if "退款" in prompt:
            yield from ("退款申请", "可在订单页提交。")
        else:
            yield from ("您好。", "请描述要查询的订单。")


class HTTPBackend:
    """上游收到 prompt JSON，返回同样的 NDJSON 事件流。URL 由管理员配置。"""

    def __init__(self, endpoint, token=None):
        self.endpoint, self.token = endpoint, token

    def chunks(self, prompt, deadline):
        timeout = deadline - time.monotonic()
        if timeout <= 0:
            raise TimeoutError("开始调用前已超时")
        request = Request(self.endpoint, data=json.dumps({"prompt": prompt}).encode(),
                          headers={"Content-Type": "application/json"})
        if self.token:
            request.add_unredirected_header("Authorization", f"Bearer {self.token}")
        try:
            with urlopen(request, timeout=timeout) as response:
                for line in response:
                    event = json.loads(line)
                    if event.get("event") == "text" and isinstance(event.get("text"), str):
                        yield event["text"]
                    elif event.get("event") == "done":
                        return
                    else:
                        raise ConnectionError("上游返回错误事件")
                raise ConnectionError("上游在结束事件前关闭连接")
        except (URLError, ValueError, AttributeError) as error:
            raise ConnectionError("上游响应不可用") from error


class SlidingLimit:
    def __init__(self, limit, seconds, clock=time.monotonic):
        self.limit, self.seconds, self.clock = limit, seconds, clock
        self.events = defaultdict(deque)
        self.lock = threading.Lock()

    def allow(self, key):
        with self.lock:
            now = self.clock()
            events = self.events[key]
            while events and events[0] <= now - self.seconds:
                events.popleft()
            if len(events) >= self.limit:
                return False
            events.append(now)
            return True


def stream_events(backend, prompt, *, timeout=1, retries=1, clock=time.monotonic):
    """在首个文本事件前重试。首包发出后用错误事件结束。"""
    deadline = clock() + timeout
    for attempt in range(retries + 1):
        written = False
        try:
            for chunk in backend.chunks(prompt, deadline):
                if clock() >= deadline:
                    raise TimeoutError("请求的总时限已到")
                written = True
                yield {"event": "text", "text": chunk}
            yield {"event": "done", "attempts": attempt + 1}
            return
        except (TimeoutError, ConnectionError):
            if written or attempt == retries or clock() >= deadline:
                yield {"event": "error", "code": "upstream_unavailable", "attempts": attempt + 1}
                return


ALLOWED_TOPICS = {"订单", "退款", "其他"}


def check_ticket(raw):
    value = json.loads(raw)
    if not isinstance(value, dict) or set(value) != {"topic", "needs_human"}:
        raise ValueError("字段必须恰好是 topic、needs_human")
    if not isinstance(value["topic"], str) or value["topic"] not in ALLOWED_TOPICS:
        raise ValueError("topic 不属于支持的类别")
    if type(value["needs_human"]) is not bool:
        raise ValueError("needs_human 必须是布尔值")
    return value


def structured_output(generate, *, max_attempts=2):
    errors = []
    for attempt in range(max_attempts):
        try:
            result = check_ticket(generate(attempt))
            return {"source": "model", "value": result, "validation_errors": errors}
        except ValueError as error:
            errors.append(str(error))
    return {"source": "fallback", "value": {"topic": "其他", "needs_human": True}, "validation_errors": errors}


def demos(week):
    if week == 16:
        tick = [0]
        limiter = SlidingLimit(1, 5, clock=lambda: tick[0])
        accepted = [limiter.allow("example"), limiter.allow("example")]
        tick[0] = 5
        accepted.append(limiter.allow("example"))
        return {"fake": list(stream_events(FakeBackend(fail_before_first=1), "退款")),
                "local": list(stream_events(LocalCorpusBackend(), "退款")), "limit": accepted,
                "binding": "127.0.0.1", "data_retained": "计数窗口保留，不记录请求正文",
                "provider_fee_per_request": 0}
    cases = [
        ('{"topic":"退款","needs_human":false}',),
        ('{"topic":"订单","needs_human":"false"}', '{"topic":"订单","needs_human":false}'),
        ('无结构', '{"topic":"故障","needs_human":true}'),
    ]
    results = [structured_output(lambda i: choices[min(i, len(choices) - 1)]) for choices in cases]
    return {"first_attempt_rejections": sum(bool(r["validation_errors"]) for r in results), "cases": len(cases),
            "final_schema_violations": 0, "results": results}


def make_handler(backend, limiter):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, fmt, *args):
            return

        def do_POST(self):
            if self.path != "/generate":
                self.send_error(404)
                return
            try:
                length = int(self.headers.get("Content-Length", 0))
                if not 1 <= length <= 8192:
                    raise ValueError("长度无效")
                self.connection.settimeout(2)
                request = json.loads(self.rfile.read(length))
                prompt = request["prompt"]
                if not isinstance(prompt, str) or not prompt.strip():
                    raise ValueError("缺 prompt")
            except (TypeError, ValueError, KeyError, TimeoutError):
                self.send_error(400)
                return
            if not limiter.allow(self.client_address[0]):
                self.send_error(429)
                return
            self.send_response(200)
            self.send_header("Content-Type", "application/x-ndjson; charset=utf-8")
            self.end_headers()
            for event in stream_events(backend, prompt):
                self.wfile.write((json.dumps(event, ensure_ascii=False) + "\n").encode("utf-8"))
                self.wfile.flush()

    return Handler


def serve():
    parser = argparse.ArgumentParser(description="启动本机流式练习服务")
    parser.add_argument("--backend", choices=("fake", "local", "http"), default="fake")
    parser.add_argument("--port", type=int, default=8765)
    args = parser.parse_args()
    if args.backend == "http":
        endpoint = os.environ.get("LAB_UPSTREAM_URL")
        if not endpoint:
            parser.error("http 后端需要设置 LAB_UPSTREAM_URL")
        backend = HTTPBackend(endpoint, os.environ.get("LAB_UPSTREAM_TOKEN"))
    else:
        backend = FakeBackend() if args.backend == "fake" else LocalCorpusBackend()
    with ThreadingHTTPServer(("127.0.0.1", args.port), make_handler(backend, SlidingLimit(4, 10))) as server:
        server.serve_forever()


if __name__ == "__main__":
    serve()
