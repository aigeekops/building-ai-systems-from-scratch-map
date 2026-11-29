# Mini Software Factory

## 解决什么问题

用依赖图和写入声明安排并行任务，从检查点恢复，并用验收门禁和预算交付一个带证据的产物。

## 前置要求

准备 Python 3.9 或更新版本，解压后进入 `weeks-26-30/14-mini-software-factory`。练习使用 Python 标准库和自带素材。

## 快速开始

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 26
```

把最后的周数改为你要做的练习。报告写入 results/，可以与 docs/reference/ 对照。

## 预期输出

数据和说明同一轮。声明写相同资源的索引下一轮再运行。校验第一次失败后，仅重跑校验，汇总值为 5。

## 结构导览

- 第 26 周 · [并行冲突与恢复](docs/week26.md)
- 第 30 周 · [验收后真正写出交付结果](docs/week30.md)

[实验核心](./software_factory.py) · [运行入口](examples/run.py)

## 已知限制

任务函数是受控的本地计算，资源由图中声明。外部写入还需要可靠的副作用去重、独立工作区和授权。

## 文章与版本

课程地图每周的「学习本周知识」打开讲解和分步演示，并链接到同一版 GitHub 源码和 ZIP。
