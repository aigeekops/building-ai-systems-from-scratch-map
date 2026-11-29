# 第 26 周 · 并行冲突与恢复

先看[课程讲解与分步演示](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=26)，再打开本地命令行。

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 26
```

数据和说明同一轮。声明写相同资源的索引下一轮再运行。校验第一次失败后，仅重跑校验，汇总值为 5。

查看 waves 数组定位等待位置，再同时检查每轮占用的资源集合。

[参考报告](reference/week26.json) · [运行入口](../examples/run.py)
