# 第 20 周 · 回放 Agent Loop 与五条用例

先看[课程讲解与分步演示](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=20)，再打开本地命令行。

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 20
```

执行五条固定回归。成功查询走两次模型调用，计 8 个模拟 token。还有错误参数、权限拒绝、预算终止和资料不足四条路线。

在每条 trace 中找出模型提议事件和实际执行事件，把两者分别计数。

[参考报告](reference/week20.json) · [运行入口](../examples/run.py)
