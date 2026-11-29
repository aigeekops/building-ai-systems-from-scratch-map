# 第 29 周 · 演练上游故障下的请求路由

先看[课程讲解与分步演示](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=29)，再打开本地命令行。

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 29
```

六条事件依次覆盖上游超时、熔断、区域拒绝、恢复、费用上限和请求总额上限。模拟预算为 6 分，主后端总调用 2 次。

取请求 r1 的 Trace 核对为何使用本地答复，以及费用为什么记在这一笔。

[参考报告](reference/week29.json) · [运行入口](../examples/run.py)
