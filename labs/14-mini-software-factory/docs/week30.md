# 第 30 周 · 验收后真正写出交付结果

先看[课程讲解与分步演示](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=30)，再打开本地命令行。

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 30
```

首次门禁失败时报告中的 first_delivered 为 false。补上核验后，只有 gate 和 deliver 重跑，产生带 D1 与 2 分预算记录的 week30-deliverable.json。

把路线的采样报价和预算单独对照。交付结果可按引用 ID 回到输入证据。

[参考报告](reference/week30.json) · [运行入口](../examples/run.py) · [参考交付文件](reference/week30-deliverable.json)
