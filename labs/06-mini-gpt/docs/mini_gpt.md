# 第 9 周 · 从字符编码到 Mini GPT 续写

给模型开头「我想」，它先补一个「吃」，再把「我想吃」当作新输入预测下一字。同一套 Decoder Block 在训练时为窗口里的每个位置预测下一字符，在生成时每轮只取最后一个位置的预测。

## 复跑练习

准备 Python 3.9–3.13，下面以 Python 3.12 为例。解压 `w09-mini-gpt.zip` 后进入 `w09-mini-gpt/06-mini-gpt`。同级的 `05-mini-transformer` 包含实际调用的第 7 周模块。

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-gpt.txt
python -m unittest tests.test_mini_gpt -v
python examples/train_mini_gpt.py
diff -r docs/reference/mini-gpt results/mini-gpt
```

脚本使用 [12 行 UTF-8 语料](gpt-corpus.txt)，共 76 个字符，包含 12 个换行。词表有 26 项，模型有一层 Decoder Block、两个注意力头和 3,248 个可训练参数。运行只需 CPU 和 NumPy。本机 arm64 CPU 用 Python 3.12.16 与 NumPy 2.2.6 运行完整脚本约 0.28 秒，峰值常驻内存约 35 MiB，包含读语料和写结果的时间。

## 从原文切出输入和标签

每个 Unicode 字符占一个 ID。按 Unicode 顺序编号后，「我」是 13，「想」是 12，换行是 0。开头 6 个字符是 `我想吃饭。\n`。从第一个字符起取 5 个作为输入，从第二个字符起取 5 个作为标签。

| 位置 | 当前输入 | 下一字符标签 |
| --- | --- | --- |
| 0 | 我（13） | 想（12） |
| 1 | 想（12） | 吃（6） |
| 2 | 吃（6） | 饭（25） |
| 3 | 饭（25） | 。（1） |
| 4 | 。（1） | `\n`（0） |

于是位置 1 的输出要为「我想」后面的「吃」打高分。第 7 周的因果掩码让位置 1 只能看见「我」和「想」，右边输入里已有的「吃」也被挡住。单测核对这两段文本、最后一个合法窗口，以及替换未来字符后前缀的 logits 是否一致。 [对齐与因果性单测](../tests/test_mini_gpt.py)

## 从 Decoder Block 到损失

每个输入 ID 先查字符嵌入矩阵 `E` 的一行，再加上当前位置的向量 `P[t]`。这样每个位置既带字符信息，也带它在窗口中的位置。下面用上面的 5 字窗口对照实际形状。

| 步骤 | 值 | 形状 |
| --- | --- | --- |
| 字符嵌入与位置向量相加 | `X` | `(5, 16)` |
| 两头因果注意力权重 | `A` | `(2, 5, 5)` |
| 前馈层扩宽 | `U` | `(5, 32)` |
| 第二次残差与 LayerNorm 后的输出 | `Y` | `(5, 16)` |
| 乘词表投影 `W_vocab`，每行得到 26 个候选分数 | `logits` | `(5, 26)` |
| 与词表分数逐行对应的真实下一字符 | `targets` | `(5,)` |

`Y` 由第 7 周的原实现计算。注意力和前馈网络之后各做一次残差相加与 LayerNorm。训练时对每行 logits 做 Softmax，取真实标签的概率算 `−log(p)`，再对所有位置求平均。位置 1 给「吃」的概率越大，这一行的损失就越低。梯度沿词表投影、整个 Decoder Block 回到字符和位置嵌入，再用梯度下降更新它们。中心差分单测会从每组参数取一个元素核对梯度。 [第 7 周 Decoder Block 源码](../../05-mini-transformer/decoder_block.py) · [Mini GPT 源码](../mini_gpt.py)

## 读取损失曲线与续写

种子 `42` 同时固定参数初始化和训练窗口的抽取顺序。每步抽一个 16 字符的输入窗口，做一次学习率为 `0.06` 的更新。第 0 步及此后每 50 步，从同一套评估窗口核对语料里的 75 个下一字符目标。曲线衡量模型对这份训练语料的拟合程度。1,000 步后，平均损失从 `3.758585` 下降到 `0.436192`。

![Mini GPT 的整份训练语料平均交叉熵从 3.7586 降到 0.4362](reference/mini-gpt/loss.svg)

生成时取最近至多 16 个字符作为输入，选择最后一行 logits 的最大项，把对应字符追加回序列。用「我想」起步，依次补出 18 个字符，连提示词一起解码得到下面三行。

```text
我想吃苹果。
我想读故事。
我想画小猫。
```

脚本写出 `results/mini-gpt/loss.csv`、`loss.svg` 和 `report.json`。报告展开了逐字生成的 ID 和字符，可以按顺序核对「吃」「苹」「果」「。」以及随后生成的换行。 [训练与生成脚本](../examples/train_mini_gpt.py) · [曲线数据](reference/mini-gpt/loss.csv) · [参考报告](reference/mini-gpt/report.json)
