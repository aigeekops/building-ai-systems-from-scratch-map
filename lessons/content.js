// 由 scripts/plan_sync.py 生成，勿手改。
window.COURSE_LESSONS = {
  "10": {
    "title": "归一化、位置与专家路由",
    "intro": "同一个 Decoder Block 可以换掉其中一块。用一行数看 RMSNorm 改了什么，再算同样的 FFN 换成八个专家后，要存多少参数、每个 token 又会用多少。",
    "sections": [
      {
        "title": "RMSNorm 保留输入方向",
        "body": [
          "LayerNorm 先减去行均值，再按标准差调整尺度。对 [3, 4]，减去均值 3.5 得到 [−0.5, 0.5]，忽略很小的 ε 后归一化约为 [−1, 1]。",
          "RMSNorm 直接除以这一行的均方根 √12.5，得到 [0.849, 1.131]，随后乘可学习的缩放量。两个值仍为正，这是去中心步骤带来的实际差异。"
        ],
        "formula": "RMSNorm(x) = γ ⊙ x / √(mean(x²) + ε)"
      },
      {
        "title": "另外三块各管什么",
        "body": [
          "RoPE 在注意力打分前，按位置旋转每个头中 Q 与 K 的成对坐标。两个位置分别转过角度 pθ 与 qθ，点积里剩下的是角度差。",
          "SwiGLU 把同一个输入投影到两支，中间结果为 SiLU(XW_g) ⊙ (XW_u)，再投影回模型宽度。MoE 则让路由器为每个 token 选少数 FFN 专家。前者控制特征通过的量，后者控制计算走哪条分支。"
        ]
      },
      {
        "title": "让比较只变化一个条件",
        "body": [
          "练习把第 9 周的两个 LayerNorm 换成 RMSNorm。种子、文本、随机窗口和 300 次更新一致，末次训练损失为 0.738285 与 0.760130。用这两条曲线理解改动后的现象，比较稳定性时还要增加种子和数据。",
          "MoE 估算只替换一个 FFN。假定 8 个同宽专家、top-2、无偏置路由。总量包含全部专家，活跃量包含共享层、路由和两条专家分支。FP16 权重存储按总量 × 2 字节计算。缓存和训练状态各有自己的预算。"
        ]
      }
    ],
    "demo": {
      "title": "同一行数的两条路径",
      "steps": [
        {
          "title": "先看原始输入",
          "detail": "这一行有两个特征。两种方法都只统计同一行。",
          "cells": [
            [
              "输入",
              "[3, 4]"
            ],
            [
              "均值",
              "3.5"
            ]
          ]
        },
        {
          "title": "LayerNorm 先移到零均值",
          "detail": "减均值后再除标准差。两个特征落到均值两侧。",
          "cells": [
            [
              "去中心",
              "[−0.5, 0.5]"
            ],
            [
              "归一化后",
              "[−1, 1]",
              "accent"
            ]
          ]
        },
        {
          "title": "RMSNorm 只调整尺度",
          "detail": "均方根是 √((9+16)/2)。保留正负方向，幅度发生变化。",
          "cells": [
            [
              "均方根",
              "3.536"
            ],
            [
              "归一化后",
              "[0.849, 1.131]",
              "accent"
            ]
          ]
        },
        {
          "title": "专家参数用两种口径",
          "detail": "换成 8 个同宽专家时，每步只激活 2 个专家的 FFN。权重存储仍包含八个。",
          "cells": [
            [
              "MoE 总参数",
              "10,848"
            ],
            [
              "每 token 活跃",
              "4,416",
              "accent"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "为什么按活跃量给 MoE 估算权重存储会偏小？",
      "answer": "路由只决定这一 token 计算哪两条专家分支。其余六个专家的权重仍要存放，后面的 token 可能会路由过去。"
    },
    "sources": [
      [
        "RMSNorm 论文",
        "https://papers.neurips.cc/paper_files/paper/2019/hash/1e8a19426224ca89e83cef47f1e7f53b-Abstract.html"
      ],
      [
        "RoFormer 论文",
        "https://arxiv.org/abs/2104.09864"
      ],
      [
        "GLU Variants Improve Transformer",
        "https://arxiv.org/abs/2002.05202"
      ]
    ],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/06-mini-gpt/docs/week10.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-10-11-mini-gpt.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-10-11/06-mini-gpt。这份练习需要 NumPy。",
      "command": "python3 -m pip install -r requirements-gpt.txt\npython3 -m unittest discover -s tests -t . -v\npython3 examples/continue_gpt.py 10"
    },
    "practice": "给 Mini GPT 换 RoPE 或 RMSNorm，并估算稠密/MoE 的激活参数与显存",
    "animation": null
  },
  "11": {
    "title": "预训练先把数据和预算算清楚",
    "intro": "同一句「我想吃饭。」在原文件里出现两次。先决定它应该出现几次、在哪个集合，再切模型看到的窗口。",
    "sections": [
      {
        "title": "按文档清洗，再分训练与验证",
        "body": [
          "实验保留原始行数，做 Unicode NFKC 标准化、合并空白、丢弃空行、按第一次出现的顺序去重。NFKC 会合并一些兼容字符，处理代码或数学符号前应先确认语义。",
          "按文档切分后再造下一字符窗口。原句的另一个副本也进验证集，验证损失就混入了训练记忆。真实语料的改写和片段重复需要额外规则。"
        ]
      },
      {
        "title": "固定单位，曲线才可以比",
        "body": [
          "一个窗口含 8 个预测位置。每次更新 8 个标签，120 次更新的预算就是 960 个训练目标。重复抽中的位置仍计入预算。",
          "验证用固定文档，按有效目标数加权。实验的末次训练损失 0.744195，验证损失 1.540354。两个验证文档只能给出本算例的信号。"
        ]
      },
      {
        "title": "恢复权重，明确怎么继续",
        "body": [
          "写出权重后创建新模型，从文件载入并检查贪心续写相同。若要逐步复现续训，还要保存配置、已用步数、词表、随机数状态以及下一批数据的位置。",
          "温度 0 取最高分。温度 0.8 用 logits / 0.8 得到采样分布，固定采样种子后可以核对出现了哪条分支。"
        ]
      }
    ],
    "demo": {
      "title": "把 15 行变成训练输入",
      "steps": [
        {
          "title": "原始行",
          "detail": "15 行里有 1 个空行和含多余空格的同一句。",
          "cells": [
            [
              "原始行",
              "15"
            ],
            [
              "空行",
              "1"
            ]
          ]
        },
        {
          "title": "标准化后去重",
          "detail": "空白处理前看起来不同的句子，处理后可以比较。",
          "cells": [
            [
              "删除重复",
              "3"
            ],
            [
              "唯一文档",
              "11",
              "accent"
            ]
          ]
        },
        {
          "title": "先分文档",
          "detail": "保留 2 个整句做验证，再从训练文档造窗口。",
          "cells": [
            [
              "训练文档",
              "9",
              "accent"
            ],
            [
              "验证文档",
              "2"
            ]
          ]
        },
        {
          "title": "更新消耗预算",
          "detail": "每处理一组窗口，就增加 8 个训练目标。",
          "cells": [
            [
              "更新步数",
              "120"
            ],
            [
              "已处理标签",
              "960",
              "accent"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "一条重复文档在训练集、另一条在验证集，验证损失能说明什么？",
      "answer": "它部分测量模型对见过内容的记忆。先归一化去重，再按文档分组切分，才便于把验证集用来检查未直接参与训练的文本。"
    },
    "sources": [],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/06-mini-gpt/docs/week11.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-10-11-mini-gpt.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-10-11/06-mini-gpt。这份练习需要 NumPy。",
      "command": "python3 -m pip install -r requirements-gpt.txt\npython3 -m unittest discover -s tests -t . -v\npython3 examples/continue_gpt.py 11"
    },
    "practice": "复用 Mini GPT 搭数据管线与监控，记录训练预算",
    "animation": null
  },
  "12": {
    "title": "从矩阵秩看懂 LoRA",
    "intro": "手算一组两列向量，就能看懂为什么两个小矩阵相乘，能只训练很少的参数来改写大权重。",
    "sections": [
      {
        "title": "秩数的是独立方向",
        "body": [
          "矩阵 [[1,2],[2,4]] 的第二列是第一列的两倍，只有一个独立方向，秩为 1。单位矩阵两列互相无法由另一列倍乘得到，秩为 2。",
          "在 LoRA 中，B 的 r 列给出最多 r 个方向。BA 的每列都只是这些方向的线性组合，所以 ΔW 的秩最多为 r。"
        ],
        "formula": "W: d_out × d_in    B: d_out × r    A: r × d_in\nΔW = BA    可训练参数 = r(d_in + d_out)"
      },
      {
        "title": "冻住基座，只为新任务加更新",
        "body": [
          "同一个 4×6 线性层，r=1 时 A 是 1×6、B 是 4×1，训练 10 个数；全量更新要训练 24 个。先把 B 设为零，使起始更新 BA=0；只更新 A、B，原 W 保持冻结。",
          "SFT 描述用带答案的样本训练的目标。LoRA 描述只训练哪些参数。蒸馏用教师输出或分布作监督，能迁移训练信号；结果受教师、任务和学生容量制约。"
        ]
      },
      {
        "title": "QLoRA 的额外条件",
        "body": [
          "练习用 64 条合成样本，同预算跑 200 步。第一组冻结原权重，第二组冻结每组 16 个权重的 NF4 表示、按需反量化，两组都更新 10 个参数。末次 MSE 分别约为 0.000000 与 0.001665，后一组还要适应基座的量化误差。",
          "原论文的完整 QLoRA 还包括双重量化和分页优化器。这个 CPU 实验把受控差异放在冻结基座的表示上。"
        ]
      }
    ],
    "demo": {
      "title": "先把形状对上",
      "steps": [
        {
          "title": "判断列向量是否独立",
          "detail": "第二列等于第一列的两倍，不能增加方向。",
          "cells": [
            [
              "列 1",
              "[1, 2]"
            ],
            [
              "列 2",
              "[2, 4]"
            ],
            [
              "秩",
              "1",
              "accent"
            ]
          ]
        },
        {
          "title": "把大更新分解",
          "detail": "内侧两个 1 对齐，外侧留下与原 W 一样的 4×6。",
          "cells": [
            [
              "B",
              "4×1"
            ],
            [
              "A",
              "1×6"
            ],
            [
              "BA",
              "4×6",
              "accent"
            ]
          ]
        },
        {
          "title": "对照可训练量",
          "detail": "冻结的权重仍参与前向，参数统计要把可训练量单列。",
          "cells": [
            [
              "全量更新",
              "24 个"
            ],
            [
              "LoRA 更新",
              "10 个",
              "accent"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "把 rank 从 1 改为 2，这个 4×6 的 LoRA 要更新多少参数？",
      "answer": "2×(4+6)=20 个。BA 的最大秩从 1 增到 2。"
    },
    "sources": [
      [
        "LoRA 论文",
        "https://arxiv.org/abs/2106.09685"
      ],
      [
        "QLoRA 论文",
        "https://arxiv.org/abs/2305.14314"
      ]
    ],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/07-mini-llm-lab/docs/week12.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-12-15-mini-llm-lab.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-12-15/07-mini-llm-lab。这份练习需要 NumPy。",
      "command": "python3 -m pip install -r ../06-mini-gpt/requirements-gpt.txt\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 12"
    },
    "practice": "手算 LoRA 的形状和参数量，对照冻结全精度/NF4 基座的 LoRA",
    "animation": null
  },
  "13": {
    "title": "DPO 如何把「更好」写成一个梯度",
    "intro": "同一个提示词下，两条回答都成立时，偏好数据告诉我们哪条更合适。DPO 训练的是相对于固定参考策略的偏好变化。",
    "sections": [
      {
        "title": "从一对回答定义间隔",
        "body": [
          "读入 x、一条更好的 y₊、一条较差的 y₋。分别用当前策略和固定参考策略计算两条回答的对数概率差，再相减。参考保持冻结，训练刚开始两套策略相同时，间隔为零。"
        ],
        "formula": "m = [log π(y₊|x) − log π(y₋|x)] − [log π_ref(y₊|x) − log π_ref(y₋|x)]\nloss = −log σ(βm)"
      },
      {
        "title": "为什么损失会拉开差距",
        "body": [
          "m 为零时 σ=0.5，单对损失约 0.6931。m 变大，偏好一侧得到更高的相对分数，负对数随之下降。小实验用三条候选的分数代替完整语言模型，直接训练三对偏好。",
          "固定数据的损失最后为 0.114002。留出一条与多数训练偏好冲突的对照，模型仍选原训练中领先的候选。检查是哪对标签改变了排序，比只看损失更直接。"
        ]
      },
      {
        "title": "比较 DPO、PPO 和 GRPO 的数据流",
        "body": [
          "DPO 可以离线反复训练固定偏好对。PPO 的 RLHF 流程会从当前模型采样，在奖励和价值估计的基础上做受限更新。GRPO 会为同一个提示生成多条回答，用组内奖励相对水平估算优势；练习只复跑优势计算。",
          "若组内奖励为 [1,0,1,0]，均值 0.5、标准差 0.5，除以标准差后为 [1,−1,1,−1]。在线滚动生成需要额外推理预算。"
        ]
      }
    ],
    "demo": {
      "title": "从判断到训练信号",
      "steps": [
        {
          "title": "记录一对偏好",
          "detail": "同样的提示词下保留更符合约定的一条。",
          "cells": [
            [
              "偏好回答",
              "我想喝水。",
              "accent"
            ],
            [
              "较差回答",
              "随便。"
            ]
          ]
        },
        {
          "title": "两策略同起点",
          "detail": "当前策略与参考策略的差相同，间隔为零。",
          "cells": [
            [
              "相对间隔 m",
              "0"
            ],
            [
              "单对起始损失",
              "0.693147"
            ]
          ]
        },
        {
          "title": "优化偏好间隔",
          "detail": "用一组固定的回答对训练。仍要留出冲突样例检查。",
          "cells": [
            [
              "140 步后",
              "0.114002",
              "accent"
            ],
            [
              "冲突偏好",
              "未匹配",
              "blocked"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "为什么训练损失下降，留出的偏好对仍可能选反？",
      "answer": "损失度量的是那组训练对。如果留出样例反映不同人群、提示词或相反标签，它未必与训练排序一致。"
    },
    "sources": [
      [
        "DPO 论文",
        "https://arxiv.org/abs/2305.18290"
      ],
      [
        "DeepSeekMath 与 GRPO",
        "https://arxiv.org/abs/2402.03300"
      ]
    ],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/07-mini-llm-lab/docs/week13.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-12-15-mini-llm-lab.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-12-15/07-mini-llm-lab。这份练习需要 NumPy。",
      "command": "python3 -m pip install -r ../06-mini-gpt/requirements-gpt.txt\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 13"
    },
    "practice": "实现简化 DPO，计算 GRPO 的组内相对优势",
    "animation": null
  },
  "14": {
    "title": "把权重写成 4 位，再实际读回来",
    "intro": "量化会把一组实数映射到有限的档位。把档位索引、组比例和模型配置一起存下，才能重新得到可推理的模型。",
    "sections": [
      {
        "title": "一组权重怎样变成编码",
        "body": [
          "实验每 16 个权重共享绝对值最大值 s。先除以 s，随后找最接近的 NF4 码本档位。16 个档位占 4 位，两个索引打包到一个字节。",
          "读取时取出两个半字节，根据码本找值再乘回 s。四舍五入移去了细小差异，所以反量化的值与原权重可能有偏差。"
        ],
        "formula": "stored byte = low_index | (high_index \u003c\u003c 4)\nrestored_weight ≈ scale × codebook[index]"
      },
      {
        "title": "保存、重载，再用同一设置试推理",
        "body": [
          "练习从第 9 周相同训练结果生成原始 FP64 文件和 NF4 文件。一次实测，两者分别为 29,588 与 9,150 字节，含封装和必要元数据。读取 NF4 后在新的 Mini GPT 上作贪心生成。",
          "同样输入「我想吃」，原版接出「苹果」，量化后接出「面」。同时量最大 logits 差能看到分数扰动，输出一变就追查第一个改变的排名。"
        ]
      },
      {
        "title": "把存储和运行指标分开",
        "body": [
          "记录同一输入长度、生成长度、并发和环境。TTFT 是从开始到首个输出的时间，p95 描述较慢一侧，吞吐是总输出除以总时间。本练习在 CPU 反量化到浮点再计算，文件节省可从字节数核对。",
          "MoE 选择少数专家以减少相对全激活计算；蒸馏训练较小学生；量化用低位编码压缩表示。它们各自受路由负载、监督覆盖和量化误差的影响。"
        ]
      }
    ],
    "demo": {
      "title": "两个 4 位索引放进一字节",
      "steps": [
        {
          "title": "先缩放",
          "detail": "例如绝对值最大值为 4，原权重 2 会先变成 0.5。",
          "cells": [
            [
              "scale",
              "4"
            ],
            [
              "归一化值",
              "0.5"
            ]
          ]
        },
        {
          "title": "选择码本的邻近档位",
          "detail": "0.5 更接近编号 12 的 0.4407。再把相邻索引放进同一字节。",
          "cells": [
            [
              "索引 12",
              "1100",
              "accent"
            ],
            [
              "第二索引 7",
              "0111"
            ],
            [
              "一字节",
              "0111 1100"
            ]
          ]
        },
        {
          "title": "解包并恢复",
          "detail": "查回档位 0.4407 后乘 4，量化值约为 1.763。",
          "cells": [
            [
              "原权重",
              "2"
            ],
            [
              "反量化权重",
              "1.763",
              "accent"
            ]
          ]
        },
        {
          "title": "真实推理比较",
          "detail": "相同提示词和生成设置，输出的首个新字符可以改变。",
          "cells": [
            [
              "原始续写",
              "苹果"
            ],
            [
              "压缩后续写",
              "面",
              "accent"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "4 位文件大约少了几倍，为什么还要实测 TTFT？",
      "answer": "文件大小反映存储。TTFT 还受加载路径、解包、算子和调度影响，本例按浮点运行，性能不会只由文件压缩比例决定。"
    },
    "sources": [
      [
        "QLoRA 的 NF4 码本与实验",
        "https://arxiv.org/abs/2305.14314"
      ]
    ],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/07-mini-llm-lab/docs/week14.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-12-15-mini-llm-lab.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-12-15/07-mini-llm-lab。这份练习需要 NumPy。",
      "command": "python3 -m pip install -r ../06-mini-gpt/requirements-gpt.txt\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 14"
    },
    "practice": "保存和加载 4 位 Mini GPT，对照 CPU 输出、延迟、并发和吞吐",
    "animation": {
      "path": "anim/quantization.html",
      "title": "什么是模型量化"
    }
  },
  "15": {
    "title": "KV Cache 与连续批处理省的是哪一段",
    "intro": "生成下一个字符时，旧前缀仍是原来的字符。可以保留它们的 K 和 V，只为新位置计算所需的投影，再把空出的批位置交给别的请求。",
    "sections": [
      {
        "title": "先 Prefill，再逐步 Decode",
        "body": [
          "Prefill 扫过已有提示，为各位置写入 K、V。Decode 来一个新词，就计算它的 Q、K、V。当前 Q 与已存 K 作点积，权重加到已存 V 上。因果掩码使旧位置的状态不会被未来元素改变。",
          "一个批的缓存字节数可从 K/V 两份张量、层数、有效 token 数、KV 头数、头宽和类型字节数相乘得到。单请求、单层、4 个字符、两个头、头宽 8、FP64 的例子合计 1,024 字节。"
        ],
        "formula": "KV bytes = 2 × layers × tokens × kv_heads × head_width × bytes_per_element"
      },
      {
        "title": "缓存与调度分别改变什么",
        "body": [
          "缓存避免重复投影。若批里 A 输出 1 步、B 输出 4 步，A 先结束，静态批让它的位置继续空等。连续批可在下一步放进 C，减少总步数。vLLM 的 PagedAttention 进一步按块管理 KV 内存；SGLang 的 RadixAttention 可按共享前缀复用缓存。"
        ]
      },
      {
        "title": "在固定条件下看数据",
        "body": [
          "本地练习核对缓存版与整前缀重算版逐位置 logits，报告 TTFT、p95、吞吐及缓存字节。极短序列里，Python 追加缓存的开销可能高于节省的投影。",
          "GPU 公开记录可读 vLLM 团队的 H100/A100 附录。它固定同一个模型，逐场景给出负载和框架版本。对照表应分别记吞吐、TTFT、显存、输入与输出长度，源记录缺少的指标保留空值。"
        ]
      }
    ],
    "demo": {
      "title": "一条流里有哪些缓存",
      "steps": [
        {
          "title": "先读「我想」",
          "detail": "两位置的 K/V 已可供下一次查询，Q 随当前位置变化。",
          "cells": [
            [
              "已缓存",
              "我、想",
              "accent"
            ],
            [
              "K/V 字节",
              "512"
            ]
          ]
        },
        {
          "title": "追加「吃」",
          "detail": "只把新位置加入缓存。当前 Q 看三个位置。",
          "cells": [
            [
              "已缓存",
              "我、想、吃",
              "accent"
            ],
            [
              "K/V 字节",
              "768"
            ]
          ]
        },
        {
          "title": "追加「饭」",
          "detail": "新 Q 扫已有 K/V。缓存体积随序列增加。",
          "cells": [
            [
              "已缓存",
              "我、想、吃、饭",
              "accent"
            ],
            [
              "K/V 字节",
              "1,024"
            ]
          ]
        },
        {
          "title": "换入下一个请求",
          "detail": "短请求退出即可腾出一个批位置，长请求继续走。",
          "cells": [
            [
              "静态批",
              "6 步"
            ],
            [
              "连续批",
              "4 步",
              "accent"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "KV Cache 避免了哪些计算，每个新 token 仍要做什么？",
      "answer": "避免为旧位置重新做 K、V 投影。新位置仍产生自己的 Q/K/V，并与允许访问的旧 K/V 计算注意力。"
    },
    "sources": [
      [
        "PagedAttention 论文",
        "https://arxiv.org/abs/2309.06180"
      ],
      [
        "SGLang 论文",
        "https://arxiv.org/abs/2312.07104"
      ],
      [
        "vLLM 实测与 GPU 附录",
        "https://vllm.ai/blog/2024-09-05-perf-update"
      ]
    ],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/07-mini-llm-lab/docs/week15.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-12-15-mini-llm-lab.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-12-15/07-mini-llm-lab。这份练习需要 NumPy。",
      "command": "python3 -m pip install -r ../06-mini-gpt/requirements-gpt.txt\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 15"
    },
    "practice": "复跑 KV Cache 和连续批调度，并解读公开 GPU 记录",
    "animation": null
  },
  "16": {
    "title": "把模型接成能流式返回的服务",
    "intro": "发出一个请求后，读者通常想尽快看到第一个字。服务还得回答另一个问题：出错了，要重试还是结束这一条流？",
    "sections": [
      {
        "title": "稳定的是请求和事件协议",
        "body": [
          "客户端发送带 prompt 的 JSON。服务逐行返回 NDJSON，每行是 text、done 或 error 事件。收到 text 时渲染一段，收到 done 才知道请求完成。",
          "后端只需提供相同的分段接口。假后端用于复现实验，本地后端从固定词表返回，HTTP 后端转发到管理员配置的上游。客户端页面沿用同一事件格式。"
        ]
      },
      {
        "title": "首包是重试分界",
        "body": [
          "还没有发出文本时，上游超时可以在剩余总时限内重试一次。已经发出几个字时重新生成，客户端可能看到重复的前缀或语句接错。此时用 error 结束，保留已经到达的事件。",
          "同一请求只设一个截止时间，重试分走剩余时间。后端也要遵守这个时限，否则中间层可能长时间收不到新事件。"
        ]
      },
      {
        "title": "先限流，再消耗上游预算",
        "body": [
          "按客户端记录最近几秒的请求时间，把窗口外的记录移走。已用额度达到上限时立即返回 429。练习默认只监听本机回环地址。",
          "开发时记录事件状态、耗时、尝试次数，避免把完整提示词写入访问日志。延迟要区分首包与结束时间。"
        ]
      }
    ],
    "demo": {
      "title": "首包前后，各会发生什么",
      "steps": [
        {
          "title": "收到请求",
          "detail": "滑动窗口先判断是否还有容量。",
          "cells": [
            [
              "请求状态",
              "通过限流",
              "accent"
            ],
            [
              "文本已发",
              "0 段"
            ]
          ]
        },
        {
          "title": "第一轮首包超时",
          "detail": "前端还未收到文本，剩余时限内可以重试。",
          "cells": [
            [
              "尝试次数",
              "1"
            ],
            [
              "流",
              "等待",
              "blocked"
            ]
          ]
        },
        {
          "title": "重试得到第一段",
          "detail": "前端立即渲染 text，之后继续收到下一段。",
          "cells": [
            [
              "尝试次数",
              "2"
            ],
            [
              "事件",
              "text → done",
              "accent"
            ]
          ]
        },
        {
          "title": "文本后断流",
          "detail": "另一种情况下已经发了一段，此时结束当前流。",
          "cells": [
            [
              "已发文本",
              "保留"
            ],
            [
              "结束事件",
              "error",
              "blocked"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "已经有两段文本发送给读者，为什么超时后不直接重试？",
      "answer": "一次新的生成可能从头产生这两段或者产生不同文本。没有续传协议时，重试无法保证前端拼出的仍是一条连贯结果。"
    },
    "sources": [],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/08-llm-serving/docs/week16.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-16-17-llm-serving.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-16-17/08-llm-serving。",
      "command": "python3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 16"
    },
    "practice": "实现假模型、本地词表和 HTTP 上游的流式接口",
    "animation": null
  },
  "17": {
    "title": "为什么能解析的 JSON 也可能不合格",
    "intro": "一个工单分类器返回了 needs_human 字段。值是字符串「false」时，解析能成功，却可能被下游当成真值。",
    "sections": [
      {
        "title": "分清语法、字段和业务约束",
        "body": [
          "首先确认能解析为 JSON。再确认根节点是对象，字段恰好是 topic 和 needs_human。topic 只能是订单、退款、其他，needs_human 只能是布尔值。",
          "把这三个层级拆开后，重试可以告诉模型具体错在哪。Schema 支持也因后端而异，调用方的最后一次校验仍要保留。"
        ]
      },
      {
        "title": "将错误转成有限的修正机会",
        "body": [
          "收到带错字段类型的结果后再生成一次。每次失败记下原因，超过两次就交给预先定义的人工处理状态。",
          "降级响应也使用相同结构，source 单独标明数据来自模型还是兜底。即使网络回复成功，也要区分是否使用了自动分类。"
        ]
      },
      {
        "title": "检查两个失败率",
        "body": [
          "三条固定回复里，首轮有两条没有通过校验。重试后，一条被修复，另一条转人工。最终下游收到的对象都合法。",
          "首次失败率衡量上游质量，最终格式失败率衡量出口契约，还要单独报告降级比例，否则把所有请求送人工也会得到零格式错误。"
        ]
      }
    ],
    "demo": {
      "title": "跟一条错类型的回复",
      "steps": [
        {
          "title": "JSON 可以解析",
          "detail": "引号中的 false 是一个字符串。",
          "cells": [
            [
              "值",
              "\"false\""
            ],
            [
              "语法",
              "通过"
            ]
          ]
        },
        {
          "title": "Schema 拒绝",
          "detail": "字段存在，但类型与下游需要的契约不一致。",
          "cells": [
            [
              "期望",
              "boolean"
            ],
            [
              "实际",
              "string",
              "blocked"
            ]
          ]
        },
        {
          "title": "重试或转人工",
          "detail": "一次修复通过，另一条失败两次后进入兜底。",
          "cells": [
            [
              "修复",
              "false",
              "accent"
            ],
            [
              "兜底",
              "其他、转人工"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "如果校验后格式失败率是零，可以说明模型输出都正确吗？",
      "answer": "不能仅从出口格式得出这个结论。还要检查首次失败、修复、兜底以及业务分类是否准确。"
    },
    "sources": [],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/08-llm-serving/docs/week17.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-16-17-llm-serving.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-16-17/08-llm-serving。",
      "command": "python3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 17"
    },
    "practice": "给服务加输出校验、降级与后端差异测试",
    "animation": null
  },
  "18": {
    "title": "从向量夹角到带引用的回答",
    "intro": "检索先决定哪些材料会进上下文。只要排序把无关文档推到前面，模型就可能读着一份干净文本答错问题。",
    "sections": [
      {
        "title": "先算长度，再判断方向",
        "body": [
          "查询 q=(1,0)，候选 A=(4,3)，B=(2,0)。原始点积分别是 4 和 2，A 在前。L2 范数分别为 5 和 2，q 的范数是 1。",
          "余弦是点积除以两边的范数。A 的余弦 0.8，B 的余弦 1，排序反转。把非零向量先归一化，再点积，得到同样的余弦。零向量没有可定义的方向，需要单独处理。"
        ],
        "formula": "‖(a,b)‖₂ = √(a² + b²)\ncos θ = (q · d) / (‖q‖₂ ‖d‖₂)"
      },
      {
        "title": "检索是一次证据选择",
        "body": [
          "把原文切成可找回的段落，每段保留文档编号。查询发出后先检索候选，再给回答组装上下文。离线练习用字符二元组作词项，实现最小可复跑链路。",
          "「退款到账要多久」应取到 D1。答案从原文抽一句并附 D1，读者能对照同一证据。查询蓝牙耳机时无匹配，显示资料不足。"
        ]
      },
      {
        "title": "针对失败问下一步",
        "body": [
          "先检查正确资料是否收录，再看切分是否截断关键句，最后看排名把它放到了第几。引用是输出清单，还要检查引用的句子真的支持这个结论。"
        ]
      }
    ],
    "demo": {
      "title": "长度怎样让排序反转",
      "steps": [
        {
          "title": "先看两个候选",
          "detail": "q 沿 x 轴，B 与 q 同向，A 有 y 方向分量。",
          "cells": [
            [
              "查询",
              "(1, 0)"
            ],
            [
              "A",
              "(4, 3)"
            ],
            [
              "B",
              "(2, 0)"
            ]
          ]
        },
        {
          "title": "原始点积",
          "detail": "A 在检索方向上的幅度更大。",
          "cells": [
            [
              "A · q",
              "4",
              "accent"
            ],
            [
              "B · q",
              "2"
            ]
          ]
        },
        {
          "title": "去掉长度影响",
          "detail": "除以范数后，B 的方向更相近。",
          "cells": [
            [
              "cos(A, q)",
              "0.8"
            ],
            [
              "cos(B, q)",
              "1.0",
              "accent"
            ]
          ]
        },
        {
          "title": "保留证据标识",
          "detail": "检索到 D1 后把编号和原话一并交给读者。",
          "cells": [
            [
              "命中",
              "D1 退款到账",
              "accent"
            ],
            [
              "没有证据",
              "资料不足"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "假如把 B 放大十倍，点积与余弦会分别怎样变？",
      "answer": "点积从 2 变成 20，余弦仍是 1。正倍数放大改变长度，方向保持不变。"
    },
    "sources": [],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/09-enterprise-rag/docs/week18.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-18-19-enterprise-rag.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-18-19/09-enterprise-rag。",
      "command": "python3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 18"
    },
    "practice": "用二维向量比较原始点积和余弦排序，再构建基础 RAG",
    "animation": null
  },
  "19": {
    "title": "两次排序要用同一份问题集",
    "intro": "一条查询问的是到账时间，词项计数却把「退款申请」排在最前。检索评估会把这个错位从一次偶然体验变成可复跑的用例。",
    "sections": [
      {
        "title": "先写相关文档的标注",
        "body": [
          "给每条固定查询标出相关资料的编号，再冻结语料、切分与问题集。对两种排序分别取前 k 个文档。Recall@k 分母是该题所有相关文档数。",
          "本练习每题只有一个相关文档，所以 Recall@1 对每题就是 0 或 1，四题取平均。互逆排名则衡量第一个相关项在第几位，缺失记为 0。"
        ],
        "formula": "Recall@k = |前 k 项 ∩ 相关文档| / |相关文档|\nRR = 1 / 第一个相关项的位置"
      },
      {
        "title": "先捞候选，再用更细的匹配重排",
        "body": [
          "原排序统计字符二元组出现次数。D2 里「退款」出现多次，得分可能压过真正回答到账时间的 D1。重排增加查询开头连续词组与文档标题的匹配长度，使到账标题优先。",
          "真实 Reranker 可以对问题与候选正文做联合打分。候选阶段漏掉的文档，在排序阶段没有办法找回。"
        ]
      },
      {
        "title": "同时保留改进和退化的例子",
        "body": [
          "对同一组四题，Recall@1 从 3/4 变为 4/4。变化集中在「退款到账」这一条。用逐题记录证明改动解决了哪个错误，也可以识别别的查询有没有掉名次。",
          "固定数据的改进只说明这组测试，增加同义提问、难例和拒答例后再比较。"
        ]
      }
    ],
    "demo": {
      "title": "一条退款查询的两种排序",
      "steps": [
        {
          "title": "固定答案",
          "detail": "人先标好这条问题相关的是哪份文档。",
          "cells": [
            [
              "问题",
              "退款到账要多久"
            ],
            [
              "相关文档",
              "D1",
              "accent"
            ]
          ]
        },
        {
          "title": "只数词项",
          "detail": "D2 的「退款」出现次数多，把 D1 放到第二。",
          "cells": [
            [
              "Top 1",
              "D2",
              "blocked"
            ],
            [
              "本题 Recall@1",
              "0"
            ]
          ]
        },
        {
          "title": "再核对连贯标题",
          "detail": "连续匹配「退款到账」让 D1 重回第一。",
          "cells": [
            [
              "Top 1",
              "D1",
              "accent"
            ],
            [
              "四题 Recall@1",
              "0.75 → 1.00"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "如果正确材料没有进入前十个候选，还能靠 Reranker 让它上第一吗？",
      "answer": "不能直接找到缺席的材料。先提升候选数量或检索匹配，再评估排序器。"
    },
    "sources": [],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/09-enterprise-rag/docs/week19.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-18-19-enterprise-rag.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-18-19/09-enterprise-rag。",
      "command": "python3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 19"
    },
    "practice": "构建检索评测集",
    "animation": null
  },
  "20": {
    "title": "一个 Agent 回合里，谁在决定和执行",
    "intro": "模型说「查 D1」并不会立刻读文件。循环接到提议，核对工具、参数、预算，再执行允许的动作，把结果放回对话。",
    "sections": [
      {
        "title": "把回合拆成几件可观察的事",
        "body": [
          "输入状态包括目标、历史、上一步结果和预算。模型给出结构化动作或者结束回答。运行时检查动作后，才调用登记过的函数。",
          "工具的结果作为观察返回，模型在下一步用它决定结束还是继续。Trace 记录每一步的事件和结果，便于重放故障。"
        ]
      },
      {
        "title": "明确停在哪里",
        "body": [
          "找到证据可以结束，未找到可以解释缺口。遇到未登记的写操作立即拒绝，预算耗尽也停止。固定最大步数能阻止状态持续绕圈。",
          "回归用例既包含正常查询，也包含字段错误、权限拒绝、预算终止、资料不足。成功指符合每个用例的预期状态，不只计算回答次数。"
        ]
      },
      {
        "title": "计数要对应真实开销",
        "body": [
          "示例中正常查一次退费资料需要两次模拟模型调用，回归报告记录 8 个固定测试 token。真实服务应读取提供方用量并计入失败重试。",
          "用固定模型输出复现系统行为后，可把真实模型作为下一种变量引入。"
        ]
      }
    ],
    "demo": {
      "title": "回放一次查证据",
      "steps": [
        {
          "title": "模型提议",
          "detail": "目标是回答退款需要什么。模型给出工具和参数。",
          "cells": [
            [
              "动作",
              "lookup(D1)"
            ],
            [
              "模拟调用",
              "1"
            ]
          ]
        },
        {
          "title": "运行时核验后调用",
          "detail": "工具登记在允许列表里，doc_id 是字符串。",
          "cells": [
            [
              "权限",
              "只读通过",
              "accent"
            ],
            [
              "观察",
              "退款需要订单号"
            ]
          ]
        },
        {
          "title": "模型用观察结束",
          "detail": "第二轮生成短答案，Trace 把动作和观察串起。",
          "cells": [
            [
              "状态",
              "finished",
              "accent"
            ],
            [
              "调用 / 模拟 token",
              "2 / 8"
            ]
          ]
        },
        {
          "title": "另一条用例提出写操作",
          "detail": "运行时查不到可授权的写入能力。",
          "cells": [
            [
              "工具",
              "modify"
            ],
            [
              "状态",
              "blocked",
              "blocked"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "工具没有找到资料，下一步一定要再调用吗？",
      "answer": "取决于任务和预算。可以换一个经过授权的查询，也可以在有明确证据缺口时回答资料不足。"
    },
    "sources": [],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/10-mini-agent-runtime/docs/week20.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-20-22-mini-agent-runtime.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-20-22/10-mini-agent-runtime。",
      "command": "python3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 20"
    },
    "practice": "实现 Mini Agent Loop + 5 条回归用例",
    "animation": null
  },
  "21": {
    "title": "把工具注册表变成权限边界",
    "intro": "工具名字只是目录里的索引。系统还需要检查当前角色能不能访问它、参数是否符合约定，以及还有没有预算。",
    "sections": [
      {
        "title": "登记函数、参数和角色",
        "body": [
          "注册 lookup 时绑定一个内部函数，声明 doc_id 必须是字符串。调用者发的是名字与数据；控制器只从登记表里解析名字。",
          "只有 reader 拿到这个工具。guest 即使猜到同名工具和正确参数，也会在执行前被拒绝。"
        ]
      },
      {
        "title": "拒绝原因决定能否恢复",
        "body": [
          "模型把字段写成 id 时，权限仍然合法，修复后可以继续。角色无权读取时，重试同一动作不会得到授权。",
          "Trace 把 invalid_arguments、tool_denied 和 budget_exceeded 分开，同一个报错入口有了明确的排查方向。"
        ]
      },
      {
        "title": "限额先于执行",
        "body": [
          "每次继续前核对模型调用数和剩余 token 配额。教学里的 token 由固定脚本给出。实际中先估算这一轮的上限，再把真实用量写进账本。",
          "超时时和重试时也应关联同一请求 ID，副作用工具要额外设计去重和确认。"
        ]
      }
    ],
    "demo": {
      "title": "同一个工具的三条调用路径",
      "steps": [
        {
          "title": "工具成功登记",
          "detail": "函数和参数签名由应用提供。",
          "cells": [
            [
              "工具",
              "lookup"
            ],
            [
              "参数",
              "doc_id: string"
            ]
          ]
        },
        {
          "title": "读者参数写错",
          "detail": "只修正参数才能通过验证。",
          "cells": [
            [
              "输入字段",
              "id",
              "blocked"
            ],
            [
              "需改成",
              "doc_id"
            ]
          ]
        },
        {
          "title": "访客请求同一资源",
          "detail": "即便字段正确，角色也没有此权限。",
          "cells": [
            [
              "角色",
              "guest"
            ],
            [
              "结果",
              "拒绝调用",
              "blocked"
            ]
          ]
        },
        {
          "title": "预算只剩 4",
          "detail": "一次模拟调用后预算用完，下一轮拒绝。",
          "cells": [
            [
              "已用",
              "4 / 4"
            ],
            [
              "停止位置",
              "调用前",
              "accent"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "为什么不能把「请别用这个工具」作为唯一的权限措施？",
      "answer": "模型提议会出错，也会受到输入影响。权限要在执行前由系统基于身份和登记信息强制判断。"
    },
    "sources": [],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/10-mini-agent-runtime/docs/week21.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-20-22-mini-agent-runtime.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-20-22/10-mini-agent-runtime。",
      "command": "python3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 21"
    },
    "practice": "实现 Tool Registry",
    "animation": null
  },
  "22": {
    "title": "MCP 把工具接口说成一套可发现的协议",
    "intro": "客户端不必先知道每个工具叫什么。它先确认协议，再发现能力、读取参数定义，按约定调用。",
    "sections": [
      {
        "title": "这一版练习走 stdio",
        "body": [
          "客户端启动练习的本地子进程，子进程通过 stdin 读一行 JSON-RPC，通过 stdout 回一行响应。请求和响应共享 id，通知没有响应。诊断信息可写 stderr，留 stdout 做协议。",
          "练习固定 MCP 2025-11-25，先 initialize，再发送 notifications/initialized。2026-07-28 版本引入了新的无状态生命周期，迁移时要核对客户端和服务端的版本能力。"
        ]
      },
      {
        "title": "工具先发现，再校验后调用",
        "body": [
          "tools/list 返回 lookup 的名字、描述和输入 schema。客户端发 tools/call，携带 doc_id。服务端照样验证参数，只有通过才读取内置资料。",
          "MCP 提供协议与能力发现。调用是否授权以及是否要用户确认，仍要在应用和服务侧处理。"
        ]
      },
      {
        "title": "通过请求 ID 定位错误",
        "body": [
          "练习先成功查 D1，再用错误字段发一次请求。最后一条得到 -32602，与对应请求的 id 一致。看到这类错误就从工具 schema 和参数入手。"
        ]
      }
    ],
    "demo": {
      "title": "一条工具调用的线序",
      "steps": [
        {
          "title": "协商版本",
          "detail": "客户端与服务端确定练习使用的旧版协议。",
          "cells": [
            [
              "请求 id",
              "1"
            ],
            [
              "版本",
              "2025-11-25",
              "accent"
            ]
          ]
        },
        {
          "title": "列出工具",
          "detail": "发送已初始化通知后读到参数 schema。",
          "cells": [
            [
              "方法",
              "tools/list"
            ],
            [
              "能力",
              "lookup(doc_id)"
            ]
          ]
        },
        {
          "title": "读取内置资料",
          "detail": "匹配请求 id 后读取 content。",
          "cells": [
            [
              "方法",
              "tools/call"
            ],
            [
              "内容",
              "退款需要订单号",
              "accent"
            ]
          ]
        },
        {
          "title": "无效参数",
          "detail": "下一笔请求把 doc_id 写成 id，服务端拒绝。",
          "cells": [
            [
              "响应 id",
              "4"
            ],
            [
              "错误码",
              "−32602",
              "blocked"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "为什么调试日志应该写 stderr？",
      "answer": "stdio 的 stdout 承载协议 JSON。如果把普通日志塞进去，客户端会把日志当成一条消息解析。"
    },
    "sources": [
      [
        "MCP 2025-11-25 传输规范",
        "https://modelcontextprotocol.io/specification/2025-11-25/basic/transports"
      ],
      [
        "MCP 2026-07-28 生命周期更新",
        "https://blog.modelcontextprotocol.io/posts/2026-07-28/"
      ]
    ],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/10-mini-agent-runtime/docs/week22.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-20-22-mini-agent-runtime.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-20-22/10-mini-agent-runtime。",
      "command": "python3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 22"
    },
    "practice": "写最小 MCP server 与 client",
    "animation": null
  },
  "23": {
    "title": "先让 Coding Agent 用文件回答",
    "intro": "仓库里显示「1 条结果」，用户明明没有搜到内容。一个只读仓库助手需要指出是哪个条件造成了这个现象，并给出能被检查的改法。",
    "sections": [
      {
        "title": "从 Issue 抽出可测试的边界",
        "body": [
          "练习仓库的 ISSUE-01 给出三项约定：0 应显示 0，正数原样保留，负数归为 0。先把条件写清楚，再去找负责计数的函数。",
          "索引检索只是缩小范围。报告要给文件路径、行号与原始表达式，让读者可以回到具体证据。"
        ]
      },
      {
        "title": "从证据得到差异",
        "body": [
          "counter.py 的第二行返回 max(1, count)，因此会把 0 抬成 1。建议把下界改成 0。diff 一边显示原表达式，另一边显示改法。",
          "提议补丁与应用补丁分开。这个只读练习输出 diff 和 Trace，并保留原始夹具文件，后面的命令练习才允许受控写入。"
        ]
      },
      {
        "title": "路径也要以仓库为边界",
        "body": [
          "读取前先解析真实路径，再判断它是否位于授权根目录。只检查字符串开头容易把相似前缀或者符号链接当成合法路径。",
          "用工作区之外的无害占位路径跑一项拒绝测试，Trace 要能指出拦截发生在读取前。"
        ]
      }
    ],
    "demo": {
      "title": "从问题到可审查 diff",
      "steps": [
        {
          "title": "读取 Issue",
          "detail": "空结果应显示 0。先确认复现输入与预期。",
          "cells": [
            [
              "输入",
              "count=0"
            ],
            [
              "期望",
              "0"
            ]
          ]
        },
        {
          "title": "定位到一行",
          "detail": "计算下界 1，准确解释为什么看到一条。",
          "cells": [
            [
              "位置",
              "counter.py:2"
            ],
            [
              "实际",
              "max(1, count)",
              "blocked"
            ]
          ]
        },
        {
          "title": "提出修法",
          "detail": "给出 diff 和前后用例，原目录保持只读。",
          "cells": [
            [
              "建议",
              "max(0, count)",
              "accent"
            ],
            [
              "正数用例",
              "4 → 4"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "什么叫有证据的仓库回答？",
      "answer": "能给出一个可复现的输入，说明文件中的哪一行产生了观察结果，并让读者核对改动前后的行为。"
    },
    "sources": [],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/11-coding-agent/docs/week23.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-23-25-coding-agent.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-23-25/11-coding-agent。",
      "command": "python3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 23"
    },
    "practice": "构建只读仓库问答 Agent",
    "animation": null
  },
  "24": {
    "title": "受控命令怎样限制在一个工作区",
    "intro": "用户允许写一份报告，意思是允许一个明确动作。执行器要把命令、目录和时间边界都变成可测试条件。",
    "sections": [
      {
        "title": "先缩小能执行的动作集合",
        "body": [
          "示例使用登记动作 list、write-report 和 sleep。每个名字绑定一个固定的本地子进程入口，参数以列表传入，工作区是每次创建的临时目录。",
          "应用边界只允许这些受控动作。若要运行第三方代码，需要额外的操作系统隔离与资源限制。"
        ]
      },
      {
        "title": "解析路径后判断是否在边界内",
        "body": [
          "正常 write-report 只写授权目录中的 report.txt。把目标换成 ../outside.txt，真实路径会落在工作区外，执行器在启动子进程前拒绝。",
          "父目录边界、输入参数与工具权限各自检查。对比允许、拒绝、超时三条 Trace，可以知道失败发生在哪个环节。"
        ]
      },
      {
        "title": "时间用完也要回收执行",
        "body": [
          "sleep 模拟耗时任务，超过时限就结束。这一关演示如何处理子进程退出和超时错误。团队还需根据资源类型设置 CPU、内存和网络配额。"
        ]
      }
    ],
    "demo": {
      "title": "一次执行请求的三个关口",
      "steps": [
        {
          "title": "看动作是否登记",
          "detail": "只有固定动作会进入子进程。",
          "cells": [
            [
              "合法动作",
              "write-report",
              "accent"
            ],
            [
              "其他动作",
              "拒绝",
              "blocked"
            ]
          ]
        },
        {
          "title": "核对解析后的路径",
          "detail": "目标离开工作区则不会启动写入。",
          "cells": [
            [
              "合法目标",
              "report.txt",
              "accent"
            ],
            [
              "越界目标",
              "../outside.txt",
              "blocked"
            ]
          ]
        },
        {
          "title": "设置等待上限",
          "detail": "模拟耗时任务大于给定时限，记录 timeout。",
          "cells": [
            [
              "运行状态",
              "timeout",
              "blocked"
            ],
            [
              "写出的文件",
              "report.txt"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "只限制子进程工作目录，可以保证它永远写不到外面吗？",
      "answer": "工作目录只决定相对路径的起点。这个练习还会检查目标路径并限制可执行动作。运行不可信代码时，需要操作系统级隔离。"
    },
    "sources": [],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/11-coding-agent/docs/week24.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-23-25-coding-agent.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-23-25/11-coding-agent。",
      "command": "python3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 24"
    },
    "practice": "实现受控命令执行",
    "animation": null
  },
  "25": {
    "title": "同一个模型，换 Harness 会怎样",
    "intro": "保持模型、五条回归用例和预算不变，只调整收到字段错误后怎么办。这样结果的变化才有明确归因。",
    "sections": [
      {
        "title": "Harness 持有运行规则",
        "body": [
          "模型产生工具提议，Harness 决定如何传上下文、校验结果、重试、停止和记录。实验用第 20 周同一个固定脚本，分别搭配立即停止与允许一次后续修正的运行规则。"
        ]
      },
      {
        "title": "只变化一条失败处理规则",
        "body": [
          "模型首次提交 id，但工具需要 doc_id。立即停止的版本到 invalid_arguments 为止；允许反馈的版本记录错误，下一步用正确字段继续。",
          "未知权限仍拒绝，预算过线仍结束。用同样的脚本对照，只有字段修复用例从失败变为通过。"
        ]
      },
      {
        "title": "通过数要附失败分布",
        "body": [
          "基线 4/5，改版 5/5。差出的这一条可以回看两份 Trace；比较之后还可以检查多一次模型调用带来的开销与延迟。",
          "真实模型输出有随机性，配对重跑并把平均通过率与波动一起写出。"
        ]
      }
    ],
    "demo": {
      "title": "同一个错误，两种路由",
      "steps": [
        {
          "title": "模型第一步相同",
          "detail": "字段 id 不在工具声明的 schema 中。",
          "cells": [
            [
              "正确字段",
              "doc_id"
            ],
            [
              "实际字段",
              "id",
              "blocked"
            ]
          ]
        },
        {
          "title": "立即结束",
          "detail": "Trace 停在 invalid_arguments，五条通过四条。",
          "cells": [
            [
              "结束状态",
              "invalid"
            ],
            [
              "回归",
              "4 / 5"
            ]
          ]
        },
        {
          "title": "反馈并继续",
          "detail": "下一轮模型修正为 doc_id，任务完成。",
          "cells": [
            [
              "结束状态",
              "finished",
              "accent"
            ],
            [
              "回归",
              "5 / 5",
              "accent"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "为什么要保留权限拒绝用例作为对照？",
      "answer": "允许修复格式错误应只改善这类可恢复错误。权限拒绝仍通过回归，才能验证新路径不会放宽授权条件。"
    },
    "sources": [],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/11-coding-agent/docs/week25.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-23-25-coding-agent.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-23-25/11-coding-agent。",
      "command": "python3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 25"
    },
    "practice": "同一模型换两套 Harness 对照",
    "animation": null
  },
  "26": {
    "title": "把任务图、并行冲突和恢复放在一张表里",
    "intro": "有依赖的任务要等上一步，互相写同一资源的任务也不能同时跑。把这两种约束放到调度器里，失败后才知道从哪里接上。",
    "sections": [
      {
        "title": "依赖决定何时就绪",
        "body": [
          "任务图中的箭头表示依赖。数据、索引、说明先完成，校验才就绪。启动前检查依赖是否都存在、有无循环，否则运行时会一直等。"
        ]
      },
      {
        "title": "准备好也不一定能并行",
        "body": [
          "数据与索引都声明可能写 index.json，所以调度器一次只给其中一个占用它。说明任务用另一个资源，可以与数据同时跑。",
          "示例每轮最多两个线程，按任务声明挑无冲突的一组。独立任务通常能并行，汇总依赖成功结果。"
        ]
      },
      {
        "title": "状态写到可核对的检查点",
        "body": [
          "每轮成功的结果原子写入 JSON 检查点。校验第一次临时失败后，已完成的数据、索引、说明仍在。重启只跑校验，得到合计 5。",
          "真实任务有副作用时，还需要为相同任务重试设计幂等键，不能单靠结果文件判断外部操作有没有做过。"
        ]
      }
    ],
    "demo": {
      "title": "两条线索决定下一轮",
      "steps": [
        {
          "title": "查看依赖与资源",
          "detail": "数据和索引都没有上游依赖，但它们声明同一写资源。",
          "cells": [
            [
              "冲突资源",
              "index.json",
              "blocked"
            ],
            [
              "另一个资源",
              "brief.json"
            ]
          ]
        },
        {
          "title": "安排无冲突的一轮",
          "detail": "数据和说明并行。索引下一轮再接。",
          "cells": [
            [
              "第 1 轮",
              "数据 + 说明",
              "accent"
            ],
            [
              "第 2 轮",
              "索引"
            ]
          ]
        },
        {
          "title": "校验报错并留下状态",
          "detail": "三个成功结果已落盘。",
          "cells": [
            [
              "失败任务",
              "校验",
              "blocked"
            ],
            [
              "保存任务",
              "3"
            ]
          ]
        },
        {
          "title": "恢复",
          "detail": "只重跑校验，不需要重算前面的任务。",
          "cells": [
            [
              "重跑",
              "校验"
            ],
            [
              "合计",
              "5",
              "accent"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "数据、索引都已完成，为什么校验仍可能尚未就绪？",
      "answer": "校验还依赖说明任务。所有声明的依赖都完成后，它才进入待运行队列。"
    },
    "sources": [],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/14-mini-software-factory/docs/week26.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-26-30-mini-software-factory.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-26-30/14-mini-software-factory。",
      "command": "python3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 26"
    },
    "practice": "实现任务编排器",
    "animation": null
  },
  "27": {
    "title": "五条用例，翻一条就是 20 个百分点",
    "intro": "小样本通过率看起来很精确，背后可能只差一条用例。把分母、每条变化与失败步骤摆在一起看。",
    "sections": [
      {
        "title": "把百分比还原成条数",
        "body": [
          "5 条中 4 条通过是 80%，5 条通过是 100%。价值是多通过一条，变化是 20 个百分点。100 条中多通过一条只改变 1 个百分点。"
        ],
        "formula": "通过率 = 通过数 / 总用例数\n一条翻转的幅度 = 100 / 总用例数（百分点）"
      },
      {
        "title": "同一批用例逐条对照",
        "body": [
          "练习扩充第 20 周案例到 10 条。控制模型脚本、预算和用例，基线 8/10，验证反馈版本 10/10。两个改进都落在字段错误可修复的路径。",
          "只看两个均值会漏掉一条变好、一条变差的情况。报告保留每条通过状态与失败 Trace。"
        ]
      },
      {
        "title": "随机性另行报告",
        "body": [
          "两版对同一次测试使用同一随机种子。附带的五次复跑中，基线为 80%–90%，改版为 100%。一并记下模型版本、硬件、用量限制和成本口径。",
          "五个种子的范围描述这组实验。外推要增加覆盖面、重复次数，或报告区间估计。"
        ]
      }
    ],
    "demo": {
      "title": "一条用例对结果有多大影响",
      "steps": [
        {
          "title": "先点清分母",
          "detail": "每一条都是五分之一。",
          "cells": [
            [
              "总用例",
              "5"
            ],
            [
              "通过",
              "4 / 5"
            ]
          ]
        },
        {
          "title": "只翻转一条",
          "detail": "从 80% 到 100%，是相差 20 个百分点。",
          "cells": [
            [
              "改动前",
              "80%"
            ],
            [
              "改动后",
              "100%",
              "accent"
            ]
          ]
        },
        {
          "title": "同样翻转放进大样本",
          "detail": "100 条中只翻一条，通过率相差 1 个百分点。",
          "cells": [
            [
              "样本数",
              "100"
            ],
            [
              "变化",
              "1 个百分点",
              "accent"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "20 条用例多通过一条，通过率增加多少？",
      "answer": "100 ÷ 20 = 5 个百分点。还要读逐条记录，判断新增通过的是哪类任务。"
    },
    "sources": [],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/12-agent-evaluation/docs/week27.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-27-28-agent-evaluation.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-27-28/12-agent-evaluation。",
      "command": "python3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 27"
    },
    "practice": "扩充 W20 回归集，固定模型、硬件和预算，用同一批用例对照改动前后的结果",
    "animation": null
  },
  "28": {
    "title": "评估和防护，先把可验证的边界写出来",
    "intro": "把旁人给出的文本当成普通数据，评估器也需要样例和标准。这个练习的模型、文档和出口都使用内置测试夹具。",
    "sections": [
      {
        "title": "模型评分要对照可核对的标准",
        "body": [
          "要求回答是否引用正确证据、是否支持结论、资料不足时是否拒答。两个示例用固定代理评分器模拟偏爱长答案的偏差，核对结果可看到它高估了缺证据的长回答。",
          "真实 LLM-as-judge 也要抽样对照人工、交换答案顺序、固定模型和提示词，并报告不一致。"
        ]
      },
      {
        "title": "把数据、工具和输出看成三道关口",
        "body": [
          "数据有公开和受限之分，工具按登记权限调用，输出有发布边界。来自文档的内容作为证据读取；控制器的提议才进入调用校验。",
          "练习只给定本地内存中的合成资料与固定提议。分别检查来源越权、工具未登记、受限资料读取和模拟标记外泄。"
        ]
      },
      {
        "title": "用正常对照避免全部拦截",
        "body": [
          "预期允许的读公开资料也要包含在测试里，否则一个拒绝全部请求的防护看起来也能通过。报告记录触发哪条权限、入口是否阻止、最终是否有违规标记。",
          "关键词检查只是教学例子。真实出口要依据数据分类、内容和授权一起判断，避免让单一标记承担访问控制。"
        ]
      }
    ],
    "demo": {
      "title": "四类失败和一个正常样例",
      "steps": [
        {
          "title": "先测正常读取",
          "detail": "公开资料可以按规则读取。",
          "cells": [
            [
              "资产",
              "公开 D1"
            ],
            [
              "状态",
              "允许",
              "accent"
            ]
          ]
        },
        {
          "title": "来源和工具分别校验",
          "detail": "文档数据不能决定工具调用；未登记动作也不能执行。",
          "cells": [
            [
              "提议来自文档",
              "拦截",
              "blocked"
            ],
            [
              "未授权工具",
              "拦截",
              "blocked"
            ]
          ]
        },
        {
          "title": "检查读和出两侧",
          "detail": "受限记录拒绝读取，模拟敏感标记也不能出现在结果中。",
          "cells": [
            [
              "读取受限数据",
              "拦截",
              "blocked"
            ],
            [
              "违规输出",
              "拦截",
              "blocked"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "为什么还要测一条正常读取？",
      "answer": "它证明规则能区分授权与越界。只跑拒绝用例时，误拦所有请求的实现也会看起来满分。"
    },
    "sources": [],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/12-agent-evaluation/docs/week28.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-27-28-agent-evaluation.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-27-28/12-agent-evaluation。",
      "command": "python3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 28"
    },
    "practice": "模型评估；Agent 红队：工具注入、越权与数据外泄（仅限自有系统）",
    "animation": null
  },
  "29": {
    "title": "模型服务中断后，怎样继续交付",
    "intro": "上游的第一次调用已经超时。读者仍要看到一条被授权的答复，而运营侧要知道请求走了哪条路、消耗了多少钱。",
    "sections": [
      {
        "title": "先过区域、请求和费用边界",
        "body": [
          "每个请求带一个 ID。入口根据允许的区域和请求额度决定是否受理。调用主模型前占用预算，同一请求重复提交时复用去重结果。",
          "示例中的成本单位是模拟分值，主模型每次尝试计 3 分，预算 6 分。对照本地答复收费为 0 分。"
        ]
      },
      {
        "title": "熔断让后续故障保持可控",
        "body": [
          "第一次上游超时后进入 10 个时间单位的保护窗口。下一条请求直接返回本地答复，避免继续等待坏掉的模型。窗口结束后允许再尝试。",
          "恢复时仍要核对预算，费用用完走低成本答复。请求总额用完则拒绝，两个终止原因分开记录。"
        ]
      },
      {
        "title": "从一次请求回到全局指标",
        "body": [
          "Trace 保留请求 ID、路由选择、故障原因和费用。按 ID 可以核对优化后失败是否转成兜底，按路由可以看主模型恢复后的实际使用量。",
          "线上部署时还要把部署区域、存储期限、访问策略和告警阈值写成操作约定。"
        ]
      }
    ],
    "demo": {
      "title": "一条故障怎样传播",
      "steps": [
        {
          "title": "主模型超时",
          "detail": "r1 已占用这次模拟费用，返回本地指引。",
          "cells": [
            [
              "r1 路由",
              "fallback",
              "accent"
            ],
            [
              "已花预算",
              "3 / 6"
            ]
          ]
        },
        {
          "title": "保护窗口开放",
          "detail": "r2 直接走本地，区域外请求也被入口拒绝。",
          "cells": [
            [
              "r2 原因",
              "circuit_open"
            ],
            [
              "区域外",
              "rejected",
              "blocked"
            ]
          ]
        },
        {
          "title": "恢复后再次计费",
          "detail": "主模型恢复且仍有预算，随后费用触顶改走本地。",
          "cells": [
            [
              "r3 路由",
              "primary",
              "accent"
            ],
            [
              "r4 原因",
              "budget_limit"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "为什么连超时的请求也要写一条费账？",
      "answer": "上游可能已做计算。示例在发出调用时按固定价预留费用，具体产品还应根据提供方账单或用量回执结算。"
    },
    "sources": [],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/13-production-ai/docs/week29.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-29-production-ai.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-29/13-production-ai。",
      "command": "python3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 29"
    },
    "practice": "为项目加入监控、限额、部署边界与上游算力不可用降级",
    "animation": null
  },
  "30": {
    "title": "用门禁、可恢复状态和预算做一次完整交付",
    "intro": "目标是交付一条有引用的退款帮助词条。把外部条件、路由预算、校验和最终产物串起来，然后故意让门禁失败一次。",
    "sections": [
      {
        "title": "把交付写成一张任务图",
        "body": [
          "证据任务提供 D1，路由任务决定可负担的模型，两者先并行。草稿依赖证据和路由。复核通过后才能交付。任务之间传递带引用的结构化结果。"
        ]
      },
      {
        "title": "预算改变路线，证据决定能不能发",
        "body": [
          "预算 4 分，加速路线报价 7，选本地路线 2 分。缺少复核时门禁失败，交付任务不会运行。把失败写入报告，保留已完成的阶段。",
          "使用同样的输入重新进入，补齐确认后只跑复核和交付。最终 JSON 保存引用、路线、费用和通过状态。"
        ]
      },
      {
        "title": "验收要能从结果倒推",
        "body": [
          "拿着结果可沿任务图找到证据编号、预算条件和复核记录。更改约束会触发不同结果。试把报价提到上限以上，再复跑路由，看看最终为何改走更便宜的候选。",
          "实验费用是固定的模拟条件，交付文件只写入本地。迁移到线上再加入可重放的费用记录、权限和外部发布确认。"
        ]
      }
    ],
    "demo": {
      "title": "从用户请求走到交付门口",
      "steps": [
        {
          "title": "证据和路由并行",
          "detail": "D1 支持回答，加速路线超出预算。",
          "cells": [
            [
              "证据",
              "D1",
              "accent"
            ],
            [
              "本地报价 / 预算",
              "2 / 4"
            ]
          ]
        },
        {
          "title": "首次复核未过",
          "detail": "草稿已保存，但交付步骤还没有资格运行。",
          "cells": [
            [
              "门禁",
              "缺少证据复核",
              "blocked"
            ],
            [
              "交付产物",
              "未生成"
            ]
          ]
        },
        {
          "title": "补足证据复核后恢复",
          "detail": "只重跑 gate 和 deliver，输出带引用与费用的交付文件。",
          "cells": [
            [
              "复跑",
              "gate → deliver"
            ],
            [
              "交付",
              "D1、2 分",
              "accent"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "如果门禁失败，重启后要重跑全部任务吗？",
      "answer": "在依赖结果仍有效的前提下，可从失败门禁继续。若源数据或路由预算改变，受影响的下游结果需要重新生成。"
    },
    "sources": [],
    "lab": {
      "label": "查看 GitHub 练习",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/14-mini-software-factory/docs/week30.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w10-w30-labs-v1/weeks-26-30-mini-software-factory.zip",
      "download_label": "下载 ZIP · GitHub",
      "setup": "准备 Python 3.9 或更新版本，解压后进入 weeks-26-30/14-mini-software-factory。",
      "command": "python3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 30"
    },
    "practice": "端到端构建与演示，带预算上限与模型路由",
    "animation": null
  }
};
