# Agent 评估与 Trace

## 解决什么问题

固定用例和预算，逐条对比两版 Harness，并在内置工作区检验访问权限和评分偏差。

## 前置要求

准备 Python 3.9 或更新版本，解压后进入 `weeks-27-28/12-agent-evaluation`。同级目录包含对应前置单元的必要源码。

## 快速开始

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 27
```

把最后的周数改为你要做的练习。报告写入 results/，可以与 docs/reference/ 对照。

## 预期输出

固定 10 条用例时，基线 8/10、反馈规则 10/10。五个成对种子的基线范围为 80% 到 90%。测试也验证 5 条中翻转 1 条为 20 个百分点。

## 结构导览

- 第 27 周 · [逐例测量小样本波动](docs/week27.md)
- 第 28 周 · [用合成夹具测试防护](docs/week28.md)

[实验核心](./agent_evaluation.py) · [运行入口](examples/run.py)

## 已知限制

训练与防守样例都是本地合成夹具。分数和重复波动只说明当前的模型脚本、预算和样本集。

## 文章与版本

课程地图每周的「学习本周知识」打开讲解和分步演示，并链接到同一版 GitHub 源码和 ZIP。
