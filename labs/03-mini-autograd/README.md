# Mini Autograd

## 解决什么问题

用一百多行纯 Python 写一个标量自动微分引擎，再用它训练一个 2-4-1 的 MLP 解掉 XOR。读完你能回答三个具体问题：计算图是怎么搭起来的、`backward()` 里的拓扑序为什么必须逆序执行、为什么 PyTorch 每次更新前都要 `zero_grad()`。

这三件事在手写一遍之后就再也不会忘。之后读任何框架的反向传播实现，你看到的都是同一套东西的不同写法。

## 前置要求

- Python 3.9 以上，会用 `list`、闭包、类。
- 知道导数和链式法则是什么。不需要会证明，只要接受 `d(f(g(x)))/dx = f'(g(x)) · g'(x)`。
- 建议先读完 `01`、`02` 两个文档单元，知道这个项目在整条路线的哪个位置。

不需要装任何第三方库，也不需要 GPU。

## 快速开始

进入 `03-mini-autograd` 目录，再执行下面两条命令。

```bash
python3 -m unittest discover -s tests -t . -v
python3 examples/xor.py
```

## 预期输出

测试共 9 项，全部通过（Python 3.13.12 实测）：

```text
test_add_and_multiply ... ok
test_division_by_zero_is_explicit ... ok
test_gradient_accumulation_for_shared_node ... ok
test_gradients_accumulate_until_zeroed ... ok
test_numeric_gradient ... ok
test_power_and_tanh ... ok
test_prev_preserves_order ... ok
test_reflected_operators ... ok
test_subtraction_and_division ... ok

Ran 9 tests in 0.001s
OK
```

训练脚本固定 `seed=42`，3000 轮后损失降到 0.001，四个样本全部预测正确：

```text
epoch=   0 loss=0.335945
epoch= 600 loss=0.024010
epoch=1200 loss=0.004757
epoch=1800 loss=0.002252
epoch=2400 loss=0.001408
epoch=2999 loss=0.001004

Predictions:
input=[0.0, 0.0] target=0 prediction=0.0023
input=[0.0, 1.0] target=1 prediction=0.9504
input=[1.0, 0.0] target=1 prediction=0.9610
input=[1.0, 1.0] target=0 prediction=0.0049
```

![XOR 训练损失曲线](docs/loss.svg)

如果你跑出来的数字和上面差在小数点后第六位，是浮点累加顺序的差异；差在小数点后第二位，说明有东西被改过了。

## 结构导览

建议按这个顺序读：

1. `mini_autograd.py`：全部核心。`Value` 类持有 `data`、`grad`、`_prev`、`_op`、`_backward` 五个字段，每个运算在构造时把自己的局部导数规则写进闭包，`backward()` 用后序遍历建立拓扑序再逆序执行。
2. `tests/test_autograd.py`：九条测试分别锁住加法乘法、共享节点的梯度累加、幂与 tanh、反射运算符、减法除法、数值微分交叉验证、梯度不清零会叠加、除零显式报错、`_prev` 保序。
3. `examples/xor.py`：`Neuron`、`Layer`、`MLP` 三层结构，以及训练循环。注意先 `zero_grad()` 再 `backward()` 的顺序。
4. `docs/notes.md`：为什么梯度要累加、tanh 导数的推导、拓扑排序的代价、实验记录表。
5. `docs/render_loss.py`：从训练结果生成 `loss.svg` 与 `loss.csv`，不依赖绘图库。

## 已知限制

这不是 PyTorch 的替代品，是一个能一次读完的教学实现：

- 只支持标量，没有 Tensor、广播、矩阵乘法。
- 没有 GPU，没有 `softmax`，没有高阶梯度。
- `build_topo` 用递归实现，计算图最长路径超过约一千个节点会触发 `RecursionError`。本期故意保留递归写法，因为后序遍历这件事它表达得最直白；到 `04` 和 `06` 图会变深，那时换成显式栈迭代并做对照。
- 每个运算都新建闭包，内存开销远高于真实框架，不要拿它跑正经训练。
- 只支持一次新建图、一次反向传播。同一张图反复 `backward()` 需要自己保证梯度已被清空。

## 文章与版本

这是第 4 周自动微分练习的源码。版本 `w04-autograd-v1` 的 ZIP 包含同一份代码、测试和 XOR 训练记录。

[第 4 周课程地图](https://aigeekops.github.io/building-ai-systems-from-scratch-map/#w4) · [GitHub 发布页](https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/tag/w04-autograd-v1) · [下载练习 ZIP](https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w04-autograd-v1/03-mini-autograd.zip)
