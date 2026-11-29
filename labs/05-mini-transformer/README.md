# 第 6 周 · NumPy Self-Attention

第 7 周沿用这份注意力实现，加入残差、LayerNorm 和前馈网络。 [第 7 周 Decoder Block 练习](docs/decoder_block.md)

## 解决什么问题

把第 2 周「我想」的手算写成可运行的单头和多头注意力。输入的两行依次对应起始标记和「我」，用于预测「我」与「想」。练习核对每一行在注意力层能看哪些位置、给各位置多大的权重，以及加权汇总后得到什么向量。

## 前置要求

推荐 Python 3.12。熟悉第 2 周的矩阵乘法、广播与按行 Softmax 就能开始。运行时只依赖 NumPy，参考数据使用固定矩阵，在 Python 3.12.16、NumPy 2.2.6 上生成。 [第 2 周 Notebook 预览](https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/c9fae2a538b5b67b9373430ea14dbd51b5440bfb/labs/02-numpy-math/README.md)

## 快速开始

解压后进入 `05-mini-transformer` 目录，执行下面的命令。

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install .
python -m unittest discover -s tests -t . -v
python examples/i_want.py
diff docs/reference/attention.json results/attention.json
```

脚本会显示 Q、K、V 的形状、注意力权重和输出。完整记录写入 `results/attention.json`，包含原始分数、关闭掩码后的权重、各头输出和拼接结果。

## 预期输出

单头沿用第 2 周的三组向量。分数矩阵的行是查询位置，列是键位置。

```text
Q = [[1, 0], [1, 1]]
K = [[1, 0], [0, 2]]
V = [[1, 0], [0, 1]]
S = Q @ K.T = [[1, 0], [1, 2]]

A ≈ [[1, 0], [0.33023845, 0.66976155]]
O = A @ V = A
```

先把分数除以 `sqrt(2)`，把右上角的未来分数设为 `-inf`，再沿键位置做 Softmax。起始标记那一行的第二项因此变成 0。第二行两个位置都可见。此处 `V` 是单位矩阵，所以汇总结果恰好等于权重。

两头版用同一个 `X` 分别乘 `W_Q`、`W_K`、`W_V`。第 1 头复用上面的 Q、K、V。第 2 头对「我」这行算出的原始分数是 `[2, 1]`，给起始标记更高的权重。两头各自汇总后沿特征轴拼接，再乘 `W_O`。

```text
A[0, 1] ≈ [0.33023845, 0.66976155]  # 第 1 头，「我」所在行
A[1, 1] ≈ [0.66976155, 0.33023845]  # 第 2 头，「我」所在行

O_concat ≈ [[1,          0,          2,          0         ],
            [0.33023845, 0.66976155, 1.33952310, 0.66047690]]
O ≈ [[3,          0,          2,          0         ],
     [1.66976155, 1.33023845, 1.33952310, 0.66047690]]
```

| 阶段 | 轴的顺序 | 本例形状 |
| --- | --- | --- |
| 单头 Q / K / V | 位置 × 头宽 | `(2, 2)` |
| 多头投影后的 Q / K / V | 位置 × 模型宽度 | `(2, 4)` |
| 分头后的 Q / K / V | 头 × 位置 × 头宽 | `(2, 2, 2)` |
| 多头分数与权重 | 头 × 查询位置 × 键位置 | `(2, 2, 2)` |
| 各头汇总向量 | 头 × 查询位置 × 头宽 | `(2, 2, 2)` |
| 拼接与投影后的输出 | 查询位置 × 模型宽度 | `(2, 4)` |

## 结构导览

- [self_attention.py](self_attention.py) 实现点积、缩放、因果掩码、归一化和多头拼接。每头的缩放用该头的宽度 `d_head = 2`。
- [examples/i_want.py](examples/i_want.py) 定义「我想」的矩阵和多头投影，打印形状并写出复跑记录。
- [tests/test_self_attention.py](tests/test_self_attention.py) 核对数值、形状与因果性。测试改动第三个位置，验证前两行的输出一致、每个头上三角权重为零。把掩码关闭后再比较，确认改动确实能影响前缀。
- [attention.json](docs/reference/attention.json) 是两种实现的完整参考结果。

分头时先把投影从 `(T, D)` 重排为 `(T, H, d_head)`，再把头轴换到最前。每个头保留同一组位置。算 `Q @ K.T` 时，只交换 K 最后的两个轴，这样每个头的 Q 会和本头的 K 配对。

## 已知限制

这个练习的示例处理一条序列，Q、K、V 来自相同长度的输入。投影矩阵采用固定数值，方便把每个头的分数、权重和输出逐项对照。

## 文章与版本

这是 Mini Transformer 单元第 6 周的注意力练习。发布版本为 `w06-self-attention-v1`，ZIP 包含源码、单测、说明与参考输出。

[第 6 周课程地图](https://aigeekops.github.io/building-ai-systems-from-scratch-map/#w6) · [GitHub 发布页](https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/tag/w06-self-attention-v1)
