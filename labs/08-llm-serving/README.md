# LLM 服务化

## 解决什么问题

接通同一请求协议的多个模型后端，区分首包前重试、流中失败、限流和结构化结果的校验。

## 前置要求

准备 Python 3.9 或更新版本，解压后进入 `weeks-16-17/08-llm-serving`。练习使用 Python 标准库和自带素材。

## 快速开始

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 16
```

把最后的周数改为你要做的练习。报告写入 results/，可以与 docs/reference/ 对照。

## 预期输出

先查看假后端的首包超时重试，得到 text、text、done，最后的 attempts 为 2。滑动窗口的三次结果为允许、拒绝、允许。

## 结构导览

- 第 16 周 · [流式事件与限流](docs/week16.md)
- 第 17 周 · [校验工单分类](docs/week17.md)

[实验核心](./llm_serving.py) · [运行入口](examples/run.py)

## 已知限制

服务默认监听 127.0.0.1。示例用本机假模型和本地词表后端，HTTP 后端须另有一个遵守同一 NDJSON 契约的服务。

## 文章与版本

课程地图每周的「学习本周知识」打开讲解和分步演示，并链接到同一版 GitHub 源码和 ZIP。
