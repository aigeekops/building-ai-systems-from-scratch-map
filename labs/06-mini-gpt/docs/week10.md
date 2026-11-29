# 第 10 周 · 替换 RMSNorm，计算 MoE 参数预算

从[本周讲解](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=10)开始。对照两种归一化在同一行上怎样改变均值和尺度。

```bash
python -m pip install -r requirements-gpt.txt
python -m unittest tests.test_gpt_extensions -v
python examples/continue_gpt.py 10
```

种子 42、语料及更新顺序与第 9 周一致。两组各跑 300 步，LayerNorm 的末次平均损失为 0.738285，RMSNorm 为 0.760130。两个 RMSNorm 层都省下 16 个平移参数，合计少 32 个。

假定 8 个同宽 FFN 专家、每个 token 用 2 个、无偏置路由矩阵、权重统一以 FP16 计，稠密模型总参数 3,216，MoE 总参数 10,848、每 token 激活参数 4,416。权重存储估算分别为 6,432 和 21,696 字节。该口径计算权重，训练激活、梯度、优化器状态和推理缓存需要另列预算。

[参考输出](reference/week10.json) · [实验入口](../examples/continue_gpt.py)
