# 第 7 周 · NumPy Decoder Block

沿用第 6 周「我想」的两个输入位置，分别是起始标记和「我」。输入 `X` 的形状为 `(2, 4)`。因果注意力和投影矩阵沿用第 6 周，接着用第 2 周架构图上的两个 Add & Norm 把它们接成解码块。

## 复跑算例

用 Python 3.12 解压后进入 `05-mini-transformer` 目录，从同一个 NumPy 环境运行测试与算例。

```bash
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install .
python -m unittest discover -s tests -t . -v
python examples/decoder_demo.py
diff docs/reference/decoder_block.json results/decoder_block.json
```

脚本打印每一步的形状和最终输出。两周共用的 ZIP 包含[解码块源码](../decoder_block.py)、[确定性的算例](../examples/decoder_demo.py)和[参考输出](reference/decoder_block.json)。参考输出在 Python 3.12.16、NumPy 2.2.6 下生成。

## 残差和 LayerNorm 放在哪里

```mermaid
flowchart TD
    X["输入 X · (2, 4)"] --> Attn["因果 Self-Attention · (2, 4)"]
    X --> R1["相加 R1 · (2, 4)"]
    Attn --> R1
    R1 --> H["LayerNorm 得到 H · (2, 4)"]
    H --> FFN["FFN · (2, 4) → (2, 8) → (2, 4)"]
    H --> R2["相加 R2 · (2, 4)"]
    FFN --> R2
    R2 --> Y["LayerNorm 得到 Y · (2, 4)"]
```

第一个残差把注意力输出加回 `X`。第二个残差加回前馈网络的输入 `H`。两个子层都先相加，再做 LayerNorm，这个顺序叫 Post-LN。相加给子层保留输入特征的直接路径，所以注意力和前馈的输出都要回到模型宽度 4。

前馈层在每一行上用同一对投影。第一层把 4 个特征扩到 8 个，偏置 `b1` 按列广播，ReLU 把负值截到零。第二层用 `W2` 与 `b2` 把这 8 个特征投影回 4 个，供第二次残差相加。

LayerNorm 在每个位置内部沿特征轴取均值和方差。以起始标记行的第一次残差为例，`[1, 0, 0, 0] + [3, 0, 2, 0]` 得到 `[4, 0, 2, 0]`。这行的均值为 1.5，方差为 2.75。先减均值，再除以 `sqrt(2.75 + 1e-5)`，最后逐特征乘 `gamma`、加 `beta`。本例两次归一化都用全 1 的 `gamma` 和全 0 的 `beta`。均值和方差保留长度为 1 的特征轴，形状为 `(2, 1)`，便于广播回每一行。

## 逐步核对形状

| 张量 | 怎么得到 | 本例形状 |
| --- | --- | --- |
| `X` | 起始标记与「我」的位置向量 | `(2, 4)` |
| `Q, K, V` | 分别乘 `W_Q, W_K, W_V` | 各 `(2, 4)` |
| 分头后的 `Q, K, V` | 头 × 位置 × 每头宽度 | 各 `(2, 2, 2)` |
| 权重 `A` | 头 × 查询位置 × 键位置 | `(2, 2, 2)` |
| `O_concat, O_attn` | 各头汇总并拼接，再乘 `W_O` | 各 `(2, 4)` |
| `R1, H` | `X + O_attn`，然后 LayerNorm | 各 `(2, 4)` |
| `U, G` | `H @ W1 + b1`，然后 ReLU | 各 `(2, 8)` |
| `F` | `G @ W2 + b2` | `(2, 4)` |
| `R2, Y` | `H + F`，然后 LayerNorm | 各 `(2, 4)` |

输出 `Y` 仍然一行对应一个位置。

```text
[[ 1.60120317, -0.80802817,  0.08748609, -0.88066109],
 [ 0.32571717,  1.44617565, -0.54487470, -1.22701812]]
```

## 验证因果性

[单测](../tests/test_decoder_block.py)在「我想」的算例后加第三个输入位置，再改动这个未来位置。开启因果掩码时，前两个位置的最终 `Y` 与只输入前缀时一致。关闭掩码后，改动第三个位置会改变前缀。这也检验了残差、LayerNorm 和 FFN 都保持逐位置的计算。

[第 7 周课程地图](https://aigeekops.github.io/building-ai-systems-from-scratch-map/#w7) · [GitHub 发布页](https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/tag/w07-decoder-block-v1)
