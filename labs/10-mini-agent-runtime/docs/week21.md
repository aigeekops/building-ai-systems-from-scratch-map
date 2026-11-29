# 第 21 周 · 注册工具、角色和预算

先看[课程讲解与分步演示](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=21)，再打开本地命令行。

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 21
```

reader 查到 D1，guest 在工具执行前被拒绝。不合规字段先记录 invalid_arguments。只给 4 个模拟 token 时，第二次调用在执行前停止。

在注册表中加一条不允许的能力，保持 reader 角色不变，查看注册与授权的差别。

[参考报告](reference/week21.json) · [运行入口](../examples/run.py)
