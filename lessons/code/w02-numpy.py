"""第 2 周的 NumPy 算例，取自 numpy-math.ipynb 的代码单元格。"""

# ---- 代码单元格 2 ----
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

# ---- 代码单元格 4 ----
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

# ---- 代码单元格 6 ----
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

# ---- 代码单元格 8 ----
y = np.array([4, 2], dtype=np.float64)
r = Z[:, 0] - y
wrong = Z[:, :1] - y

assert r.shape == y.shape == (2,)
assert wrong.shape == (2, 2)
np.testing.assert_array_equal(r, [2, 1])
np.testing.assert_array_equal(wrong, [[2, 4], [-1, 1]])
print(wrong)

# ---- 代码单元格 10 ----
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

# ---- 代码单元格 12 ----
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

# ---- 代码单元格 14 ----
tiny = 1e-16
offset_tiny = np.array([0.0, tiny, 0.0])
np.testing.assert_array_equal(w + offset_tiny, w - offset_tiny)
upper_tiny = square_loss(w + offset_tiny, b[0])
lower_tiny = square_loss(w - offset_tiny, b[0])
estimate_tiny = (upper_tiny - lower_tiny) / (2 * tiny)
assert estimate_tiny == 0.0
print(f"步长太小的差分估计 {estimate_tiny:.1f}")

# ---- 代码单元格 16 ----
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
