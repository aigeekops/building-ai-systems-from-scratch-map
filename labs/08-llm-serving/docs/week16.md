# 第 16 周 · 流式事件与限流

先看[课程讲解与分步演示](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=16)，再打开本地命令行。

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 16
```

先查看假后端的首包超时重试，得到 text、text、done，最后的 attempts 为 2。滑动窗口的三次结果为允许、拒绝、允许。

本机测试可以在一个终端运行 `python llm_serving.py --backend local`，在另一个终端运行 `curl -N -H 'Content-Type: application/json' -d '{"prompt":"退款"}' http://127.0.0.1:8765/generate`。要复用 HTTP 后端，通过 LAB_UPSTREAM_URL 指定管理员控制的兼容上游。

[参考报告](reference/week16.json) · [运行入口](../examples/run.py)
