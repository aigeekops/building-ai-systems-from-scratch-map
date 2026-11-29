# 第 5 周 · NumPy Mini MLP

## 解决什么问题

第 4 周的 XOR 用标量自动微分把一条预测拆成很多个 `Value` 节点。这次把 4 条样本放进同一个矩阵，手写批量前向、反向和参数更新，再用第 4 周的代码核对损失、梯度和预测。最后单独验证大分数下的 Softmax。

## 前置要求

推荐 Python 3.12。知道矩阵相乘、均方误差和梯度下降的基本含义即可。运行时只依赖 NumPy，练习在 Python 3.12.16 和 NumPy 2.2.6 上复跑。

## 快速开始

解压后进入 `04-mini-mlp` 目录，执行下面的命令。

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install .
python -m unittest discover -s tests -t . -v
python examples/xor.py
python examples/benchmark.py
```

曲线、预测和 Softmax 结果写到 `results/`。用 `diff -r -x benchmark.json docs/reference results` 核对参考文件。计时数据在 `results/benchmark.json`，可查看两版各 5 次的耗时和中位数。

## 预期输出

两版共用 4 条 XOR 样本和第 4 周的初始参数，种子为 42，学习率为 0.05。每轮使用全部样本，训练 3000 轮。曲线记录每轮更新前的 MSE，预测用最后一次更新后的参数。

```text
两版训练 MSE 0.335945 → 0.001004
XOR 四个预测 [0.0023, 0.9504, 0.961, 0.0049]
直接取指数后每行概率是否有限 [False, False, False]
稳定 Softmax 行和 [1.0, 1.0, 1.0]
```

![同一批 XOR 样本的标量与矩阵版训练 MSE 曲线](docs/reference/loss.svg)

| 参考文件 | 可核对的结果 |
| --- | --- |
| [loss.csv](docs/reference/loss.csv) | 两版每轮的训练 MSE |
| [predictions.csv](docs/reference/predictions.csv) | 相同输入顺序下的目标、两版预测及按 0.5 阈值判定的类别 |
| [softmax.json](docs/reference/softmax.json) | 三组极端分数、直接取指数的有限性、稳定计算的概率与行和 |

计时从训练函数进入到返回。两版先各预热 100 轮，再交替执行 5 次完整训练，包含建模、前向、反向、更新和损失记录。Apple M2 Pro 上，标量版中位数为 0.7396 秒，矩阵版为 0.0483 秒，本次约快 15.32 倍。 [完整计时记录](docs/benchmark.json)

## 结构导览

- [mini_mlp.py](mini_mlp.py) 实现前向、手推反向和稳定 Softmax。
- [examples/xor.py](examples/xor.py) 对照两版模型的训练损失、预测和稳定性输出。
- [examples/benchmark.py](examples/benchmark.py) 对同样的 XOR 训练计时。
- [tests/test_mini_mlp.py](tests/test_mini_mlp.py) 核对初始参数、首轮梯度、整条训练曲线与 Softmax 概率。

输入 `X` 的形状是 `(4, 2)`。第一层用 `H = tanh(X @ W1 + b1)` 得到 `(4, 4)` 的隐藏表示。第二层得到 `P = tanh(H @ W2 + b2)`，形状为 `(4, 1)`。目标 `y` 也保留一列，保证 `P - y` 逐样本相减。

平方误差给每个残差乘 `2 / 4`，再乘输出层 `tanh` 的导数 `1 - P**2`，得到 `dZ2`。用 `H.T @ dZ2` 就能把四个样本对第二层权重的贡献相加，偏置梯度是 `dZ2` 的列和。乘 `W2.T` 将梯度传回隐藏层，再乘 `1 - H**2`，便能用同样方式算第一层的梯度。

Softmax 练习沿最后一轴减去最大值，使最大的指数项等于 1，其他指数项都在 0 到 1 之间。把同一行整体平移 `+1000` 或 `-1000`，稳定计算得到同一组概率。对于 `float64` 两端的有限值，代码跳过比最大值低 1024 以上的分数，它们的指数在这个精度下已经为零。测试把溢出、除零和无效操作设成抛异常，再检查每行概率总和。

## 已知限制

这是一个固定为 2–4–1 的小网络，预测对照只覆盖训练用的 4 条 XOR 样本。计时包含第 4 周标量版构建和遍历计算图的开销，速度比随机器、Python 和 NumPy 版本变化。

## 文章与版本

随包的 `examples/week4/` 保留第 4 周公开提交中的原始 `Value` 和 XOR 实现，用于本地对照。第 5 周发布版本为 `w05-mini-mlp-v1`。

[第 4 周基线](https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/59c7abc7d68cd0bb4bd2f7b0c99bfb3434026753/labs/03-mini-autograd) · [第 5 周课程地图](https://aigeekops.github.io/building-ai-systems-from-scratch-map/#w5) · [GitHub 发布页](https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/tag/w05-mini-mlp-v1)
