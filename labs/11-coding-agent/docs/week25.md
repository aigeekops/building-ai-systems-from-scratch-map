# 第 25 周 · 同模型的 Harness 配对对照

先看[课程讲解与分步演示](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=25)，再打开本地命令行。

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 25
```

即时停止版通过 4/5，参数修复版通过 5/5。改变结果的唯一用例是第一轮字段错误的任务。

比较对应的两份 Trace，确认权限拒绝与预算终止仍与预期一致。

[参考报告](reference/week25.json) · [运行入口](../examples/run.py)
