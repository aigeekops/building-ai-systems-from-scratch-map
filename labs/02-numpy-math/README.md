# 第 2 周 · NumPy 矩阵与梯度实验

[下载 .ipynb](https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w02-numpy-v1/numpy-math.ipynb)

对应版本 `w02-numpy-v1`。用 Python 3.12.16 和 NumPy 2.2.6 从空内核执行，以下代码与输出来自同一次运行。

译文以「我想」开头。第一行从起始标记预测「我」，第二行从「我」预测「想」。注意力、前馈投影和词表端沿用实践篇各自给出的中间值。

以下 8 个代码单元格对应实践篇第 2–6 节。选用安装了 NumPy 2.2.6 的 Python 3.12 内核，从头顺序运行。所有断言都通过即可验收。

## 2. ① 核对掩码怎样改变注意力权重

对起始标记和「我」两个位置，先计算 `S = Q @ K.T`，再缩放、加因果掩码、按行做 Softmax，最后用 `A @ V` 汇总。第一行的权重是 `[1, 0]`，第二行约为 `[0.33, 0.67]`。


```python
import numpy as np


def softmax_rows(values):
    shifted = values - values.max(axis=1, keepdims=True)
    exp_values = np.exp(shifted)
    return exp_values / exp_values.sum(axis=1, keepdims=True)


Q = np.array([[1, 0], [1, 1]], dtype=np.float64)
K = np.array([[1, 0], [0, 2]], dtype=np.float64)
V = np.array([[1, 0], [0, 1]], dtype=np.float64)
mask = np.array([[0, -np.inf], [0, 0]])

S = Q @ K.T
A = softmax_rows(S / np.sqrt(K.shape[1]) + mask)
O = A @ V

assert S.shape == A.shape == O.shape == (2, 2)
np.testing.assert_array_equal(S, [[1, 0], [1, 2]])
np.testing.assert_array_equal(A[0], [1, 0])
np.testing.assert_allclose(A[1], [0.33, 0.67], rtol=0, atol=0.001)
np.testing.assert_allclose(O, A)
print(A.round(2).tolist())
```

    [[1.0, 0.0], [0.33, 0.67]]


## 3. ② 核对前馈网络为什么一行乘一列

在第二次投影里，`XW` 保存 `X @ W`，把偏置 `b` 加到每行后得到 `Z`。核对 `Z = [[6, -3], [3, 1]]`。


```python
X = np.array([[1, 2, 0], [0, 1, 3]], dtype=np.float64)
W = np.array([[1, 0], [2, -1], [0, 1]], dtype=np.float64)
b = np.array([1, -1], dtype=np.float64)
XW = X @ W
Z = XW + b

assert X.shape[1] == W.shape[0] == 3
assert XW.shape == Z.shape == (2, 2)
np.testing.assert_array_equal(XW, [[5, -2], [2, 2]])
np.testing.assert_array_equal(Z, [[6, -3], [3, 1]])
print(Z)
```

    [[ 6. -3.]
     [ 3.  1.]]


## 4. ③④ 把「我想」的两行概率合成损失

词表列按「起始」「我」「想」排序。两行各取正确项的概率，得到 `0.8` 和 `0.5`。它们相乘得到前缀概率 `0.4`，负对数相加得到 `L_vocab ≈ 0.916`。


```python
logits = np.array([[0, np.log(8), 0], [0, 0, np.log(2)]])
target = np.array([1, 2])
rows = np.arange(target.size)
probabilities = softmax_rows(logits)
p_correct = probabilities[rows, target]
prefix_probability = p_correct.prod()
L_vocab = -np.log(p_correct).sum()

assert probabilities.shape == (2, 3)
np.testing.assert_allclose(
    probabilities, [[0.1, 0.8, 0.1], [0.25, 0.25, 0.5]]
)
np.testing.assert_allclose(p_correct, [0.8, 0.5])
np.testing.assert_allclose(prefix_probability, 0.4)
np.testing.assert_allclose(L_vocab, -np.log(0.4))
print(f"前缀概率 {prefix_probability:.1f}，损失 {L_vocab:.3f}")
```

    前缀概率 0.4，损失 0.916


## 5. 回到②，用局部平方损失核对梯度

### 5.1 两行应该得到两个残差

把 `Z` 的第一列接到局部平方损失，数值目标 `y = [4, 2]`。`Z[:, 0] - y` 逐位置相减，得到 `r = [2, 1]`。切片 `Z[:, :1]` 保留列轴，和一维的 `y` 相减会得到两两相减的矩阵。


```python
y = np.array([4, 2], dtype=np.float64)
r = Z[:, 0] - y
wrong = Z[:, :1] - y

assert r.shape == y.shape == (2,)
assert wrong.shape == (2, 2)
np.testing.assert_array_equal(r, [2, 1])
np.testing.assert_array_equal(wrong, [[2, 4], [-1, 1]])
print(wrong)
```

    [[ 2.  4.]
     [-1.  1.]]


### 5.2 用同一个 G 分别算出三个梯度

局部损失 `L_square = 2.5`。将 `r` 放进 `G` 的第一列，再算 `dW`、`db` 和 `dX`。核对第一列权重梯度 `[2, 5, 3]` 和偏置梯度 `[3, 0]`。


```python
L_square = 0.5 * (r @ r)
G = np.zeros_like(Z)
G[:, 0] = r

dW = X.T @ G
db = G.sum(axis=0)
dX = G @ W.T

assert L_square == 2.5 and G.shape == Z.shape
assert dW.shape == W.shape and db.shape == b.shape and dX.shape == X.shape
np.testing.assert_array_equal(G, [[2, 0], [1, 0]])
np.testing.assert_array_equal(dW, [[2, 0], [5, 0], [3, 0]])
np.testing.assert_array_equal(db, [3, 0])
np.testing.assert_array_equal(dX, [[2, 4, 0], [1, 2, 0]])
print(dW[:, 0].tolist(), db.tolist())
```

    [2.0, 5.0, 3.0] [3.0, 0.0]


### 5.3 用原理篇的步长验算一次

用步长 `0.01` 分别扰动第一列的第二个权重和第一项偏置。两次中心差分应得到 `5` 和 `3`，与解析梯度的绝对误差不超过 `1e-8`。


```python
def square_loss(weights, bias):
    error = X @ weights + bias - y
    return 0.5 * (error @ error)


w = W[:, 0]
h = 0.01
offset = np.array([0.0, h, 0.0])
upper = square_loss(w + offset, b[0])
lower = square_loss(w - offset, b[0])
numeric = (upper - lower) / (2 * h)
bias_upper = square_loss(w, b[0] + h)
bias_lower = square_loss(w, b[0] - h)
numeric_bias = (bias_upper - bias_lower) / (2 * h)

np.testing.assert_allclose([upper, lower], [2.55025, 2.45025])
np.testing.assert_allclose(numeric, dW[1, 0], rtol=0, atol=1e-8)
np.testing.assert_allclose(numeric_bias, db[0], rtol=0, atol=1e-8)
print(f"两侧损失 {upper:.5f} 和 {lower:.5f}")
print(f"权重和偏置的差分 {numeric:.1f} 和 {numeric_bias:.1f}")
```

    两侧损失 2.55025 和 2.45025
    权重和偏置的差分 5.0 和 3.0


## 6. 同一组数字，碰到两个浮点边界

### 6.1 步长小到权重没动

把步长缩到 `1e-16`。两侧权重会舍入回同一个值，差分估计因而变成 `0.0`。


```python
tiny = 1e-16
offset_tiny = np.array([0.0, tiny, 0.0])
np.testing.assert_array_equal(w + offset_tiny, w - offset_tiny)
upper_tiny = square_loss(w + offset_tiny, b[0])
lower_tiny = square_loss(w - offset_tiny, b[0])
estimate_tiny = (upper_tiny - lower_tiny) / (2 * tiny)
assert estimate_tiny == 0.0
print(f"步长太小的差分估计 {estimate_tiny:.1f}")
```

    步长太小的差分估计 0.0


### 6.2 所有词表得分一起加 1000

沿用步骤 4 的 `logits`。整体加 `1000` 后，直接求指数再取对数得到 `[inf inf]`。用减去行最大值的 Softmax 和 `np.logaddexp.reduce` 算回原来的概率与损失，核对稳定损失仍约为 `0.916`。


```python
large_logits = logits + 1000

with np.errstate(over="ignore"):
    naive_log_sum_exp = np.log(np.exp(large_logits).sum(axis=1))

stable_probabilities = softmax_rows(large_logits)
log_sum_exp = np.logaddexp.reduce(large_logits, axis=1)
stable_loss = (log_sum_exp - large_logits[rows, target]).sum()

assert np.isposinf(naive_log_sum_exp).all()
np.testing.assert_allclose(stable_probabilities, probabilities)
np.testing.assert_allclose(stable_loss, L_vocab, rtol=0, atol=1e-12)
print(f"直接求指数后取对数 {naive_log_sum_exp}")
print(f"稳定计算的损失 {stable_loss:.3f}")
```

    直接求指数后取对数 [inf inf]
    稳定计算的损失 0.916

Notebook SHA-256

```text
6fe786262dadcfbc41ef3a7dac191e92551c30fe9f1ea93cf3f0728a2fde3348
```
