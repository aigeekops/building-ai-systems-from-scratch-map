# 第 19 周 · 用同一组查询对照重排

先看[课程讲解与分步演示](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=19)，再打开本地命令行。

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 19
```

固定四条问题，Recall@1 从 0.75 改善到 1.00。报告逐项列出相关文档、实际排名和互逆排名。

从 D2 移除一处重复词，重跑并对照是候选阶段还是重排阶段看到了变化。

[参考报告](reference/week19.json) · [运行入口](../examples/run.py)
