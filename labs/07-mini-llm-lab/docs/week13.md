# 第 13 周 · DPO 偏好训练

[课程讲解与动画](https://aigeekops.github.io/building-ai-systems-from-scratch-map/lessons/?week=13)解释算例、公式和结果的口径。

```bash
python -m pip install -r ../06-mini-gpt/requirements-gpt.txt
python -m unittest discover -s tests -t . -v
python examples/run.py 13
```

用三对偏好训练三个候选分数。DPO 损失从 0.693147 降到 0.114002。留出的冲突偏好用于观察训练对如何限制模型排序。组内奖励 [1,0,1,0] 的优势是 [1,−1,1,−1]。

[参考报告](reference/week13.json) · [实现](../mini_llm_lab.py)
