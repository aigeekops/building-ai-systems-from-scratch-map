# 第 23 周 · 用文件证据提出 diff

先看[课程讲解与分步演示](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=23)，再打开本地命令行。

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 23
```

从 [ISSUE-01](fixture_repo/ISSUE-01.md) 定位 counter.py 第 2 行，输出建议把下界从 1 改为 0。Trace 固定只读，源文件字节可在测试前后核对。

用 0、4 和 −1 代入原式及建议式。输出的 diff 可供人工审查。

[参考报告](reference/week23.json) · [运行入口](../examples/run.py)
