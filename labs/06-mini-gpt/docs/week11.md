# 第 11 周 · 让小模型训练可以复跑

[本周讲解](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=11)跟踪一行「我想吃饭。」从原始记录经过标准化和去重，再进入训练窗口。

```bash
python -m pip install -r requirements-gpt.txt
python -m unittest tests.test_gpt_extensions -v
python examples/continue_gpt.py 11
```

[原始语料](pretrain-corpus.txt)有 15 行，删除一个空行和三条重复后，得到 9 个训练文档与 2 个验证文档。先按文档切分，再切下一字符窗口。预算为 120 次更新，每次处理 8 个目标，合计 960 个训练目标。

训练和验证损失按各自有效标签加权。最后一步两者分别为 0.744195 和 1.540354。脚本写出权重并用新模型恢复，贪心续写一致，再用种子 42 和温度 0.8 抽样作对照。权重文件用于推理恢复，精确续训还需要步数、词表、数据位置和随机数状态。

[参考输出](reference/week11.json) · [实验入口](../examples/continue_gpt.py)
