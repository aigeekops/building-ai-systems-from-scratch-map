# 第 12 周 · LoRA 与冻结的 NF4 基座

[课程讲解与动画](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=12)解释算例、公式和结果的口径。

```bash
python -m pip install -r ../06-mini-gpt/requirements-gpt.txt
python -m unittest discover -s tests -t . -v
python examples/run.py 12
```

在 64 条样本上训练 200 步。记录秩 1 更新的两个因子，比较冻结全精度基座和冻结 NF4 基座。参考运行中均更新 10 个参数，末次 MSE 分别约为 0.000000 和 0.001665。

[参考报告](reference/week12.json) · [实现](../mini_llm_lab.py)
