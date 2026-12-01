"""固定在 MCP 2025-11-25 的最小 stdio 例子。"""

import asyncio
import json
import sys
from pathlib import Path

from mini_agent_runtime import DOCS

VERSION = "2025-11-25"
TOOL = {
    "name": "lookup", "description": "读取内置课程资料",
    "inputSchema": {"type": "object", "properties": {"doc_id": {"type": "string"}},
                    "required": ["doc_id"], "additionalProperties": False},
}


def serve(lines, output):
    state = "new"

    def emit(message_id, **fields):
        output.write(json.dumps({"jsonrpc": "2.0", "id": message_id, **fields}, ensure_ascii=False) + "\n")
        output.flush()

    def error(message_id, code, message):
        emit(message_id, error={"code": code, "message": message})

    for line in lines:
        try:
            message = json.loads(line)
        except ValueError:
            error(None, -32700, "Parse error")
            continue
        if not isinstance(message, dict) or message.get("jsonrpc") != "2.0":
            error(None, -32600, "Invalid request")
            continue
        method, params, message_id = message.get("method"), message.get("params"), message.get("id")
        if "id" not in message:
            if method == "notifications/initialized" and state == "negotiated":
                state = "ready"
            continue
        if method == "initialize" and state == "new":
            state = "negotiated"
            emit(message_id, result={"protocolVersion": VERSION, "capabilities": {"tools": {}},
                                     "serverInfo": {"name": "course-lookup", "version": "1.0"}})
        elif state != "ready":
            error(message_id, -32002, "Server not ready")
        elif method == "tools/list":
            emit(message_id, result={"tools": [TOOL]})
        elif method == "tools/call":
            item = params if isinstance(params, dict) else {}
            args = item.get("arguments")
            if (item.get("name") != "lookup" or not isinstance(args, dict)
                    or args.keys() != {"doc_id"} or not isinstance(args["doc_id"], str)):
                error(message_id, -32602, "Invalid tool name or arguments")
            else:
                result = DOCS.get(args["doc_id"], "资料缺失")
                emit(message_id, result={"content": [{"type": "text", "text": result}]})
        else:
            error(message_id, -32601, "Method not found")


async def demo():
    child = await asyncio.create_subprocess_exec(
        sys.executable, str(Path(__file__).resolve()), "--server",
        stdin=asyncio.subprocess.PIPE, stdout=asyncio.subprocess.PIPE,
    )
    trace = []

    async def send(method, params=None, message_id=None):
        request = {"jsonrpc": "2.0", "method": method}
        if params is not None:
            request["params"] = params
        if message_id is not None:
            request["id"] = message_id
        child.stdin.write((json.dumps(request) + "\n").encode())
        await child.stdin.drain()
        response = None
        if message_id is not None:
            response = json.loads(await asyncio.wait_for(child.stdout.readline(), timeout=3))
            if response.get("id") != message_id:
                raise RuntimeError("响应 id 与请求不一致")
        trace.append({"request": request, "response": response})
        return response

    try:
        init = await send("initialize", {"protocolVersion": VERSION, "capabilities": {},
                                        "clientInfo": {"name": "course-client", "version": "1.0"}}, 1)
        if init["result"]["protocolVersion"] != VERSION:
            raise RuntimeError("客户端不支持服务端声明的版本")
        await send("notifications/initialized")
        await send("tools/list", message_id=2)
        await send("tools/call", {"name": "lookup", "arguments": {"doc_id": "D1"}}, 3)
        await send("tools/call", {"name": "lookup", "arguments": {"id": "D1"}}, 4)
    finally:
        child.stdin.close()
        try:
            await asyncio.wait_for(child.wait(), timeout=3)
        except asyncio.TimeoutError:
            child.kill()
            await child.wait()
    return {"transport": "stdio", "version": VERSION, "trace": trace}


if __name__ == "__main__" and sys.argv[1:] == ["--server"]:
    serve(sys.stdin, sys.stdout)
