# Coding Agent

## 解决什么问题

用仓库证据定位一个计数问题，核对只读 diff、受控执行和同模型更换 Harness 后的结果。

## 前置要求

准备 Python 3.9 或更新版本，解压后进入 `weeks-23-25/11-coding-agent`。同级目录包含对应前置单元的必要源码。

## 快速开始

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 23
```

把最后的周数改为你要做的练习。报告写入 results/，可以与 docs/reference/ 对照。

## 预期输出

从 [ISSUE-01](docs/fixture_repo/ISSUE-01.md) 定位 counter.py 第 2 行，输出建议把下界从 1 改为 0。Trace 固定只读，源文件字节可在测试前后核对。

## 结构导览

- 第 23 周 · [用文件证据提出 diff](docs/week23.md)
- 第 24 周 · [登记受控动作与路径](docs/week24.md)
- 第 25 周 · [同模型的 Harness 配对对照](docs/week25.md)

[实验核心](./coding_agent.py) · [运行入口](examples/run.py)

## 已知限制

执行器只运行登记的固定教学任务。处理第三方代码需要操作系统级隔离，文件目录检查负责教学目标的应用层边界。

## 文章与版本

课程地图每周的「学习本周知识」打开讲解和分步演示，并链接到同一版 GitHub 源码和 ZIP。
