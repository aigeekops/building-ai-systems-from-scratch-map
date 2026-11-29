# 第 3 周 · NumPy 线性回归与梯度下降

这一周用梯度下降训练第 2 周见过的 `X @ w + b`。`X` 的每一行是一个样本，每行只有一个特征。`w` 的形状是 `(1,)`，`b` 是标量，因此预测值和目标 `y` 都是一维数组。

## 运行练习

准备 Python 3.12。解压后进入 `03-linear-regression` 目录，或在仓库里进入本目录。练习用 NumPy 2.2.6 生成数据和计算梯度。

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m unittest discover -s tests -v
python linear_regression.py
```

脚本把结果写到 `results/`。用 `diff -r reference results` 可以逐文件核对。本练习在 Python 3.12.16 上验证。

## 为什么按这个方向更新参数

我们先在区间 `[-1, 1]` 均匀取 80 个 `x`，再给 `3x + 2` 加一点高斯噪声。随机种子 `42` 固定噪声和划分。只把 64 条训练样本传给 `fit`，训练结束后再拿剩下的 16 条计算预测和测试 MSE。

每条预测减去目标得到残差 `r`。把残差平方再平均，就是均方误差 `MSE = mean(r**2)`。对于权重的某一项，沿输入的对应特征列改变参数，预测变化会乘上该样本的特征值。于是 `X.T @ r` 把所有样本对每个权重的贡献加起来。平方的导数带来系数 `2`，取平均再除以样本数 `n`，得到 `dw = (2/n) * (X.T @ r)`。偏置给每条预测加同一个量，所以 `db = 2 * mean(r)`。

每步用同一组残差算出两个梯度，再从 `w` 和 `b` 中各减去「学习率 × 梯度」。测试用中心差分核对第一步更新，并检查 `(n, 1)` 形状的 `y` 会被拒绝，避免它和 `(n,)` 的预测广播成 `(n, n)`。

## 核对损失和预测

初始 `w`、`b` 均为 0。学习率 `0.1`，更新 100 次。第 0 步记录第一次更新前的训练 MSE。

```text
w = 3.013668，b = 2.003385
训练集（64 条）MSE 7.286814 → 0.024861
测试集（16 条）MSE 0.019521
```

![从第 0 步到第 100 步的训练 MSE 曲线](reference/loss.svg)

| 文件 | 可以核对的内容 |
| --- | --- |
| [`loss.csv`](reference/loss.csv) | 101 条训练 MSE 记录，包含第 0 步 |
| [`loss.svg`](reference/loss.svg) | 用上面 101 条记录绘成的曲线 |
| [`predictions.csv`](reference/predictions.csv) | 16 条测试样本的编号、特征、带噪声的目标值和预测值 |
| [`metrics.json`](reference/metrics.json) | 学到的参数和分别计算的训练、测试 MSE |

例如测试样本 `0` 的 `x` 是 `-1`，预测约为 `-1.010282`，目标约为 `-0.939057`。可以用学到的 `w` 和 `b` 手算这条预测。

把 `LEARNING_RATE` 调为 `0.01`，在同一份数据上再跑 100 步，对照两次训练曲线。

[第 3 周课程地图](https://aigeekops.github.io/building-ai-systems-from-scratch-map/#w3) · [GitHub 发布页](https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/tag/w03-linear-regression-v1)
