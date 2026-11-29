# Mini Agent Runtime

## 解决什么问题

从模型动作到工具调用，逐步核对权限、参数和预算，再用 stdio 观察 MCP 工具发现。

## 前置要求

准备 Python 3.9 或更新版本，解压后进入 `weeks-20-22/10-mini-agent-runtime`。练习使用 Python 标准库和自带素材。

## 快速开始

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 20
```

把最后的周数改为你要做的练习。报告写入 results/，可以与 docs/reference/ 对照。

## 预期输出

执行五条固定回归。成功查询走两次模型调用，计 8 个模拟 token。还有错误参数、权限拒绝、预算终止和资料不足四条路线。

## 结构导览

- 第 20 周 · [回放 Agent Loop 与五条用例](docs/week20.md)
- 第 21 周 · [注册工具、角色和预算](docs/week21.md)
- 第 22 周 · [通过 stdio 调用 MCP 服务端](docs/week22.md)

[实验核心](./mini_agent_runtime.py) · [运行入口](examples/run.py)

## 已知限制

模型输出与 token 计数来自固定脚本。MCP 练习固定在 2025-11-25 的生命周期和本机 stdio。

## 文章与版本

课程地图每周的「学习本周知识」打开讲解和分步演示，并链接到同一版 GitHub 源码和 ZIP。
