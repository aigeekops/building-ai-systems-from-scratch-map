# 第 27 周 · 逐例测量小样本波动

先看[课程讲解与分步演示](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=27)，再打开本地命令行。

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 27
```

固定 10 条用例时，基线 8/10、反馈规则 10/10。五个成对种子的基线范围为 80% 到 90%。测试也验证 5 条中翻转 1 条为 20 个百分点。

将两版变化追到具体字段，再核对通过数、样本数和种子。

[参考报告](reference/week27.json) · [运行入口](../examples/run.py)
