# 第 24 周 · 登记受控动作与路径

先看[课程讲解与分步演示](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=24)，再打开本地命令行。

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 24
```

合法写入只生成 report.txt。未知命令和越界路径分别被拒绝。耗时动作被判为 timeout，示例记录没有在工作区外写文件。

尝试缩短时限来观察超时的含义。执行器仍只接受固定动作。

[参考报告](reference/week24.json) · [运行入口](../examples/run.py)
