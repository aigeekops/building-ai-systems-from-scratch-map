# 第 14 周 · 生成、保存并重新加载 4 位权重

[课程讲解与动画](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=14)解释算例、公式和结果的口径。

```bash
python -m pip install -r ../06-mini-gpt/requirements-gpt.txt
python -m unittest discover -s tests -t . -v
python examples/run.py 14
```

复跑第 9 周的训练并保存原始 FP64 文件。用 NF4 码本编码矩阵，保存比例和词表。载入新模型，以同一提示词「我想吃」比较输出与延迟。参考运行的两个文件为 29,588 和 9,150 字节。测试使用 CPU 上恢复的浮点矩阵，脚本记录 TTFT、吞吐、p95 和 0 元服务商费用。

[参考报告](reference/week14.json) · [实现](../mini_llm_lab.py)

报告额外对照两路并发的 CPU 请求。两路使用线程分别运行同一模型，吞吐按整批完成的墙钟时间算。GPU 的向量化批处理属于另一种执行方式。
