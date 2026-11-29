# 第 15 周 · KV Cache 和请求调度

[课程讲解与动画](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=15)解释算例、公式和结果的口径。

```bash
python -m pip install -r ../06-mini-gpt/requirements-gpt.txt
python -m unittest discover -s tests -t . -v
python examples/run.py 15
```

比较逐字符缓存状态和重算整段前缀的 logits。4 个字符时缓存 1,024 字节。相同三个请求的静态批需 6 步，连续批需 4 步。脚本记录本机 CPU 不同配置的延迟与吞吐。GPU 数据对照可读 [vLLM 官方记录的附录](https://vllm.ai/blog/2024-09-05-perf-update)。其中 H100 上的 Llama 3 8B、框架版本、到达率与输入输出规模构成一组固定条件，记录缺测的显存时留空。

[参考报告](reference/week15.json) · [实现](../mini_llm_lab.py)

## 复读一组公开 GPU 记录

用 [附带的回放记录](reference/week15-gpu-replay.json)核对团队自己的同模型结果。Llama 3 8B、单张 H100、同一批 500 个 ShareGPT 请求。v0.6.0 对比 v0.5.3，团队报告这组吞吐约为 2.7 倍。TPOT 的约 5 倍速度差来自 32 QPS 下的单独测点。记录缺少可直接对照的显存数值，保留空值。复现实验的环境见 [vLLM 团队复现说明](https://github.com/vllm-project/vllm/issues/8176)。
