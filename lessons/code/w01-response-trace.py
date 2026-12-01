"""Record the three offline Week 1 cases using the course client."""

import json

import httpx
from pydantic import ValidationError

from ai_starter.client import chat
from ai_starter.config import Settings
from ai_starter.schemas import Message


def run_case(body):
    trace = {}

    def respond(request):
        trace["request"] = {
            "method": request.method,
            "path": request.url.path,
            "body": json.loads(request.content),
        }
        if body is None:
            raise httpx.TimeoutException("Connection timed out", request=request)
        response = httpx.Response(200, json=body)
        trace["response"] = {"status": response.status_code, "body": response.json()}
        return response

    settings = Settings(
        llm_api_key="demo-key",
        llm_base_url="https://api.example.com/v1",
        llm_model="gpt-4o-mini",
        llm_timeout=15,
    )
    try:
        trace["content"] = chat(
            settings,
            [Message(role="user", content="用一句话解释 GIL")],
            transport=httpx.MockTransport(respond),
        )
    except ValidationError as error:
        trace["error"] = {
            "type": type(error).__name__,
            "fields": [
                {"loc": item["loc"], "type": item["type"], "context": item.get("ctx")}
                for item in error.errors()
            ],
        }
    except httpx.TimeoutException as error:
        trace["error"] = {"type": type(error).__name__, "message": str(error)}
    return trace


if __name__ == "__main__":
    print(json.dumps({
        "normal": run_case({"choices": [{"message": {
            "role": "assistant", "content": "离线演示：GIL 是全局解释器锁。",
        }}]}),
        "empty": run_case({"choices": []}),
        "timeout": run_case(None),
    }, ensure_ascii=False, indent=2))
