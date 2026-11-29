# 第 17 周 · 校验工单分类

先看[课程讲解与分步演示](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=17)，再打开本地命令行。

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 17
```

三条回复里有两条首轮被拒绝。一条经过类型修正，另一条转人工兜底。最终结构合规的同时，用 source 区分模型结果与 fallback。

把布尔值 false 改成字符串 "false"，观察通过 JSON 解析后为何仍会触发 schema 错误。

[参考报告](reference/week17.json) · [运行入口](../examples/run.py)
