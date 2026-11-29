# Enterprise RAG

## 解决什么问题

手算向量排序，再复现检索、证据引用和用固定问题集评估排序的完整过程。

## 前置要求

准备 Python 3.9 或更新版本，解压后进入 `weeks-18-19/09-enterprise-rag`。练习使用 Python 标准库和自带素材。

## 快速开始

```bash
python -m unittest discover -s tests -t . -v
python examples/run.py 18
```

把最后的周数改为你要做的练习。报告写入 results/，可以与 docs/reference/ 对照。

## 预期输出

原始点积 A=4、B=2；余弦值 A=0.8、B=1。查询退款到账时，证据来自 D1，查询蓝牙耳机返回资料不足。

## 结构导览

- 第 18 周 · [手算向量并引用证据](docs/week18.md)
- 第 19 周 · [用同一组查询对照重排](docs/week19.md)

[实验核心](./enterprise_rag.py) · [运行入口](examples/run.py)

## 已知限制

回答直接引用小语料中的证据。排序器根据字符二元组和标题匹配，结果只反映这批合成资料与问题。

## 文章与版本

课程地图每周的「学习本周知识」打开讲解和分步演示，并链接到同一版 GitHub 源码和 ZIP。
