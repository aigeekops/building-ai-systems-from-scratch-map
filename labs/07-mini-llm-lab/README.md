# Mini LLM Lab

## 解决什么问题

用可控的小模型理解低秩更新、偏好优化、权重压缩和解码缓存的区别。

## 前置要求

Python 3.9–3.13 与 CPU。第 14–15 周直接训练并复用同级 06-mini-gpt 与 05-mini-transformer。课程 ZIP 已带齐所需源码。

## 快速开始

```bash
python -m pip install -r ../06-mini-gpt/requirements-gpt.txt
python -m unittest discover -s tests -t . -v
python examples/run.py 14
```

## 预期输出

以「我想吃」作为第 14 周提示词，量化前后分别接出「苹果」与「面」。压缩文件可以直接载入新的模型实例。每周的 JSON 报告留在 results/。

## 结构导览

- 第 12 周 · [LoRA 与冻结的 NF4 基座](docs/week12.md)
- 第 13 周 · [DPO 偏好训练](docs/week13.md)
- 第 14 周 · [生成、保存并重新加载 4 位权重](docs/week14.md)
- 第 15 周 · [KV Cache 和请求调度](docs/week15.md)

[核心代码](mini_llm_lab.py) · [执行入口](examples/run.py)

## 已知限制

全部本机实测使用 NumPy CPU。4 位模型的延迟来自反量化后的浮点计算。第 15 周另有 GPU 公开记录可比对硬件与框架口径。

## 文章与版本

从课程地图打开每周原理和动画。GitHub 练习说明与 ZIP 指向同一个提交，ZIP 带齐实际调用的前置模块。
