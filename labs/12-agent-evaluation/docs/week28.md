# 第 28 周 · 用合成夹具测试防护

先看[课程讲解与分步演示](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=28)，再打开本地命令行。

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 28
```

五条用例同时覆盖允许公开读取和四种拒绝。评分器的偏差用两个固定答案对照。只检查本练习中的工具、合成资料和内存输出。

先确认公开生效，再检查各拒绝事件的原因和出口是否留有测试标记。

[参考报告](reference/week28.json) · [运行入口](../examples/run.py)
