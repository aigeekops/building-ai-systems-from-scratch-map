# 第 22 周 · 通过 stdio 调用 MCP 服务端

先看[课程讲解与分步演示](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=22)，再打开本地命令行。

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 22
```

客户端先协商版本、发送已初始化通知，再发现并调用 lookup。最后一次故意给错字段，服务端用对应请求 ID 返回 -32602。

查看每一行请求、响应和 id。版本背景见 [MCP 2025-11-25 的传输规范](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports)。

[参考报告](reference/week22.json) · [运行入口](../examples/run.py)
