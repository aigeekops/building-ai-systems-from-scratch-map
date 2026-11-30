// 由 scripts/plan_sync.py 生成，勿手改。
window.COURSE_LESSONS = {
  "1": {
    "title": "给 AI 发一句话，怎样接到回复？",
    "intro": "先让程序发出问题。分别看看收到文字、回复为空或等待超时时，程序该怎样处理。练习用模拟回复，离线就能试。",
    "sections": [
      {
        "title": "先确认程序拿到了运行配置",
        "body": [
          "程序发请求前要知道模型地址和访问凭证。练习里用一份写好的配置和模拟回复，把流程先在本机跑通。",
          "试着漏掉访问凭证。这个例子要求程序启动时就提示哪项没填好。"
        ]
      },
      {
        "title": "HTTP 200 之后还要检查响应形状",
        "body": [
          "上游成功时返回 choices 列表，客户端需要读第一个元素中的 message.content。HTTP 状态码通过后，先把 JSON 交给 Pydantic 做结构验证，再取正文。",
          "例如 choices=[] 是合法 JSON，也可能来自 HTTP 200。它缺少客户端准备读取的那条回答，所以练习让它在响应边界报 ValidationError。"
        ],
        "formula": "choices[0].message.content\n\"离线演示：GIL 是全局解释器锁。\""
      },
      {
        "title": "替换传输，把失败变成用例",
        "body": [
          "MockTransport 拦下本来要发送的 HTTP 请求，按测试给出一份成功响应、一个空列表，或一个超时错误。请求组装与响应解析都走实际客户端代码。",
          "pytest 检查实际结果，ruff 查常见写法问题，mypy 查类型约定。项目的七条测试覆盖同步和异步成功、坏响应、超时以及启动缺少配置。"
        ]
      }
    ],
    "demo": {
      "title": "同一条请求经过三道检查",
      "steps": [
        {
          "title": "启动时读配置",
          "detail": "缺少必填字段就停在启动期，配置足够才构造客户端。",
          "cells": [
            [
              "缺少 LLM_API_KEY",
              "ValidationError",
              "blocked"
            ],
            [
              "模拟测试",
              "dummy-key"
            ]
          ]
        },
        {
          "title": "替换网络传输",
          "detail": "离线用 MockTransport 回送固定 JSON。",
          "cells": [
            [
              "请求内容",
              "用一句话解释 GIL"
            ],
            [
              "HTTP 状态",
              "200",
              "accent"
            ]
          ]
        },
        {
          "title": "响应先验形状",
          "detail": "choices 非空才能取第一个候选的 message.content。",
          "cells": [
            [
              "正常响应",
              "得到正文",
              "accent"
            ],
            [
              "choices = []",
              "ValidationError",
              "blocked"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "上游返回 HTTP 200 和 choices=[]，客户端应该在哪一步发现问题？",
      "answer": "在解析并校验响应时发现。HTTP 状态只说明这一笔请求成功到达并被处理，响应还要满足 choices 至少含一条可读取消息的约定。"
    },
    "sources": [],
    "online": {
      "title": "用 Python 检查模型回复",
      "task": "先运行示例。再把 response 里的 choices 改成空列表 []，看看提示怎样变化。",
      "code": "response = {\"choices\": [{\"message\": {\"content\": \"GIL 是全局解释器锁。\"}}]}\n\nchoices = response[\"choices\"]\nif choices:\n    answer = choices[0][\"message\"][\"content\"]\n    print(\"收到正文：\", answer)\nelse:\n    print(\"回复里找不到正文。\")"
    },
    "lab": {
      "label": "查看 GitHub 代码",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/c9fae2a538b5b67b9373430ea14dbd51b5440bfb/labs/01-python-starter",
      "setup": "准备 Python 3.12 和 uv。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach c9fae2a538b5b67b9373430ea14dbd51b5440bfb\ncd labs/01-python-starter\nuv sync --locked --extra dev\nuv run --no-sync pytest -q\nuv run --no-sync ruff check .\nuv run --no-sync mypy src"
    },
    "practice": "搭建可测试的 LLM 客户端工程骨架",
    "animation": null
  },
  "2": {
    "title": "模型怎么猜下一个字？",
    "intro": "读到「我」，模型怎样给下一字打分？先把「我」变成一排数字，接着用这排数字比较两个位置，最后算出下一字是「想」的概率。",
    "sections": [
      {
        "id": "transformer-input",
        "title": "先把「我」变成一排数字",
        "body": [
          "拿「我想」练习。模型一次读一小块文字，叫一个 token。本例里「我」和「想」各是一块。我们给起始标记编 0，给「我」编 1，给「想」编 2。",
          "编号从 0 数，编号 1 就是第二行。模型按这个编号读出 [0.5, −0.5]。一排按顺序放好的数叫向量，存这些行的表叫嵌入表。课上的数是为手算选的，实际模型通常从小的随机数起步，通过训练调整这些数。",
          "这次输入是「起始、我」。「我」在位置 1（位置也从 0 数），示例给这个位置 [0.5, 1.5]。把两排数字一项项相加，第一项 0.5 + 0.5 = 1，第二项 −0.5 + 1.5 = 1。送进注意力的就是 [1, 1]。",
          "看到「起始」的那一行要猜「我」，看到「我」的这一行要猜「想」。下面跟着第二行算。"
        ],
        "formula": "起始所在行  [1, 0] + [0, 0] = [1, 0]\n「我」所在行 [0.5, −0.5] + [0.5, 1.5] = [1, 1]\n\n    译文输入      要猜的下一字\n    起始         我\n    我           想",
        "figure": {
          "path": "figures/w2-transformer.png",
          "width": 680,
          "height": 728,
          "alt": "原版 Transformer 编码器与解码器。图右自上而下是右移输入、①掩码自注意力、Cross-Attention、②前馈、③词表投影与 Softmax、④训练损失。下方虚线从损失指回前馈。",
          "caption": "点图右侧的输入和算子可切换演示。实线沿前向读取，虚线沿损失向前回传。",
          "hotspots": [
            {
              "step": 0,
              "box": [
                350,
                145,
                272,
                64
              ]
            },
            {
              "step": 1,
              "box": [
                368,
                267,
                236,
                65
              ]
            },
            {
              "step": 2,
              "box": [
                368,
                423,
                236,
                68
              ]
            },
            {
              "step": 3,
              "box": [
                368,
                530,
                236,
                60
              ]
            },
            {
              "step": 4,
              "box": [
                368,
                614,
                236,
                60
              ]
            }
          ]
        },
        "example": "编号    词块    嵌入向量\n 0     起始    [1, 0]\n 1     我      [0.5, −0.5]\n 2     想      [0, 1]"
      },
      {
        "id": "attention",
        "title": "「我」要从两个位置各取多少信息？",
        "body": [
          "现在有两行输入，起始标记是 [1, 0]，「我」是 [1, 1]。每行都用三张权重表做乘法，得到三份数字。查询 Q 用来问「我想找什么」，键 K 用来算各位置有多匹配，值 V 是接下来要取的内容。",
          "课上选的查询权重是 [[1, 0], [0, 1]]。用「我」的输入 [1, 1] 分别乘两列，得到 1×1 + 1×0 = 1 和 1×0 + 1×1 = 1，所以查询是 [1, 1]。下方的算式也列了键和值的权重，算法相同。",
          "用这个查询给两个位置打分。它和起始行的键 [1, 0] 逐项相乘再相加，得到 1×1 + 1×0 = 1；和自己行的键 [0, 2] 比较，得到 1×0 + 1×2 = 2。这种乘完再相加的计算叫点积。",
          "要把 1 和 2 变成总和为 100% 的份额，先各除以 √2（2 是每个键含的数字个数），再取指数，最后各除以指数的总和。这一步叫 Softmax，算出起始位置约占 33%，「我」的位置约占 67%。",
          "用份额取内容。起始标记的值是 [1, 0]，「我」的值是 [0, 1]。把第一行乘 0.33、第二行乘 0.67，再对应相加，得到约 [0.33, 0.67]。这是「我」这行的自注意力输出。"
        ],
        "formula": "H = [[1, 0], [1, 1]]\nQ = H @ [[1, 0], [0, 1]] = [[1, 0], [1, 1]]\nK = H @ [[1, 0], [−1, 2]] = [[1, 0], [0, 2]]\nV = H @ [[1, 0], [−1, 1]] = [[1, 0], [0, 1]]\n\n「我」的分数 [1, 2] → 除以 √2 → [0.71, 1.41]\n用未四舍五入的数取指数，约 [2.03, 4.11]\n各除以总和，约 [0.33, 0.67]\n\n起始行只能看自己，份额为 [1, 0]\nA ≈ [[1, 0], [0.33, 0.67]]\nO = A @ V ≈ [[1, 0], [0.33, 0.67]]",
        "notebook": {
          "fragment": "#2--核对掩码怎样改变注意力权重",
          "label": "对照 Notebook 第 2 节 · 注意力与掩码",
          "code": "S = Q @ K.T\nA = softmax_rows(S / np.sqrt(K.shape[1]) + mask)\nO = A @ V"
        },
        "inPath": true
      },
      {
        "id": "feed-forward",
        "title": "新的一项特征怎样从原来的数算出来？",
        "body": [
          "在完整的翻译模型里，这两行还会各自加回原来的一行、调整数值尺度，并从原文取信息。图里的前馈网络（FFN）接着对每一行换一组特征。这里用课上给的一行中间值 [0, 1, 3]，练习最后一次乘加。",
          "要让三个数变成两项新特征，就给每项各准备三个权重。第一项用 [1, 2, 0]，第二项用 [0, −1, 1]。把输入分别和这两组权重做点积，先得到 2 和 2。",
          "再给两项各加一个数，分别是 1 和 −1。这两个也由模型学习的数叫偏置。「我」这一行的结果是 [2 + 1, 2 − 1]，也就是 [3, 1]。起始标记所在行用同一套权重和偏置。"
        ],
        "formula": "X = [[1, 2, 0], [0, 1, 3]]\nW = [[1, 0], [2, −1], [0, 1]]\nb = [1, −1]\nX @ W = [[5, −2], [2, 2]]\nZ = X @ W + b = [[6, −3], [3, 1]]",
        "figure": {
          "path": "figures/w2-matmul.png",
          "width": 680,
          "height": 375,
          "alt": "同一行 X 的三个特征，依次乘 W 第一列的三个权重，求和得 5，加第一项偏置得 6。",
          "caption": "前馈投影求和的是中间特征轴，输出列表示新的特征。注意力分数表的列表示键位置。"
        },
        "notebook": {
          "fragment": "#3--核对前馈网络为什么一行乘一列",
          "label": "对照 Notebook 第 3 节 · 矩阵乘法与偏置",
          "code": "XW = X @ W\nZ = XW + b"
        },
        "inPath": true,
        "example": "第一项  0×1 + 1×2 + 3×0 = 2\n第二项  0×0 + 1×(−1) + 3×1 = 2"
      },
      {
        "id": "vocab",
        "title": "怎样给「想」和其他候选字分别打分？",
        "body": [
          "经过后续各层，「我」的位置仍有一行数字。这里用 [1, 1] 作为这一步的练习输入，为「起始」「我」「想」分别打分。每个候选有一列权重。拿「想」的 [0, ln(2)] 举例，点积是 1×0 + 1×ln(2) = ln(2)。",
          "这一步得到的原始分叫 logits，按候选顺序是 [0, 0, ln(2)]。ln(2) 是取指数后等于 2 的数。用刚才的 Softmax，把三项分别取指数，得到 [1, 1, 2]，再各除以总和 4。「想」分到 2/4，也就是 50%。",
          "现在有了两道题的结果。起始行给「我」的概率是 80%，「我」所在行给「想」的概率是 50%。训练时用这两个正确答案的概率来算损失。"
        ],
        "formula": "H_out = [[1, 0], [1, 1]]\nW_vocab = [[0, ln(8), 0], [0, −ln(8), ln(2)]]\nlogits = H_out @ W_vocab = [[0, ln(8), 0], [0, 0, ln(2)]]\nprobabilities = [[0.10, 0.80, 0.10], [0.25, 0.25, 0.50]]",
        "notebook": {
          "fragment": "#4--把我想的两行概率合成损失",
          "label": "对照 Notebook 第 4 节 · 词表概率",
          "code": "target = np.array([1, 2])\nrows = np.arange(target.size)\nprobabilities = softmax_rows(logits)"
        },
        "inPath": true
      },
      {
        "id": "loss",
        "title": "怎样用这次预测去调整模型？",
        "body": [
          "想让模型接出「我想」，第一步要猜中「我」，第二步要在已经接出「我」的条件下猜中「想」。两步都对的概率是 0.8 × 0.5 = 0.4。",
          "训练希望正确答案的概率越高越好。用负对数把这个概率变成一个要压低的数，叫损失。概率 0.4 对应损失约 0.916。如果给「想」的概率降到 0.25，两步的概率变成 0.2，损失就升到约 1.609。",
          "接着训练程序拿这个损失算出每个参数该怎么调，这一步叫反向传播。开头的嵌入表也能这样学。比如算出第一项 0.5 的梯度是 0.2，用步长 0.1 更新，就会存回 0.5 − 0.1×0.2 = 0.48。梯度和步长是这个更新例子的示意值。"
        ],
        "formula": "P(我想) = 0.8 × 0.5 = 0.4\nL_vocab = −ln(0.4) = −ln(0.8) − ln(0.5) ≈ 0.916",
        "notebook": {
          "fragment": "#4--把我想的两行概率合成损失",
          "label": "对照 Notebook 第 4 节 · 正确项与词表损失",
          "code": "p_correct = probabilities[rows, target]\nprefix_probability = p_correct.prod()\nL_vocab = -np.log(p_correct).sum()"
        },
        "inPath": true
      },
      {
        "id": "residual",
        "title": "进阶 · 两行预测怎样各减自己的目标？",
        "body": [
          "为了单独核对 FFN 投影的反传，练习把 Z 的第一列 [6,3] 接到局部平方损失，数值目标 y=[4,2]。整数索引 Z[:,0] 取出一维数组，预测和目标同为 (2,)，逐位置相减得到 r=[2,1]。",
          "切片 Z[:,:1] 保留了列轴，形状是 (2,1)。它与 (2,) 的 y 按末轴广播，结果变成 (2,2)，把每条预测与两个目标各算一次。若要保留列轴，令 y[:,None] 也成 (2,1)，再一行一行相减。"
        ],
        "formula": "r = Z[:, 0] − y = [2,1]\nwrong = Z[:, :1] − y = [[2,4],[−1,1]]",
        "figure": {
          "path": "figures/w2-broadcast.png",
          "width": 680,
          "height": 412,
          "alt": "整数索引取一维数组逐位置相减得到两个残差，切片保留列轴后广播得到四个差值。",
          "caption": "写矩阵表达式前先对齐每一轴的含义。两个位置各只有一个目标。"
        },
        "notebook": {
          "fragment": "#51-两行应该得到两个残差",
          "label": "对照 Notebook 第 5.1 节 · 残差与广播",
          "code": "y = np.array([4, 2], dtype=np.float64)\nr = Z[:, 0] - y\nwrong = Z[:, :1] - y"
        }
      },
      {
        "id": "backprop",
        "title": "进阶 · 两行怎样一起影响同一个权重？",
        "body": [
          "真正训练从 L_vocab 把梯度传过词表投影和解码块，来到投影输出 Z。练习用上一节的 L_square=0.5×(2²+1²)=2.5 来手算同一层的梯度。平方求导的 2 和 0.5 约掉，G 的第一列就是 r=[2,1]，从未参与局部损失的第二列是 0。",
          "第一项输出的第二个权重被两行共用。让它加 h，两个预测分别加 2h 和 h，损失的线性变化是 (2×2+1×1)h=5h。因此 dW[1,0]=5。对偏置加 h 时两行都加 h，db[0]=2+1=3。按特征列重复这件事，就得到权重梯度 X.T @ G，输入梯度 G @ W.T 则继续传到前一层。"
        ],
        "formula": "G = [[2,0],[1,0]]\ndW = [[2,0],[5,0],[3,0]]     db = [3,0]\ndX = [[2,4,0],[1,2,0]]",
        "figure": {
          "path": "figures/w2-transformer-backprop.png",
          "width": 680,
          "height": 339,
          "alt": "前馈投影把来自 Z 的梯度向三条路径分开。权重梯度 X 转置乘 G，偏置梯度为 G 的列和，输入梯度为 G 乘 W 转置。",
          "caption": "每行贡献要汇总到共享参数上。每项输入的梯度再传给上一层。"
        },
        "notebook": {
          "fragment": "#52-用同一个-g-分别算出三个梯度",
          "label": "对照 Notebook 第 5.2 节 · 三条梯度",
          "code": "G[:, 0] = r\ndW = X.T @ G\ndb = G.sum(axis=0)\ndX = G @ W.T"
        }
      },
      {
        "id": "numerics",
        "title": "进阶 · 怎样验证梯度，并避免指数溢出？",
        "body": [
          "这里核对前馈投影的梯度。把同一个权重 2 往上拨 0.01 得到 2.01，重新算一次损失是 2.55025；往下拨到 1.99，再算一次是 2.45025。两次损失相差 0.1，两次权重相差 0.02，所以估计的变化率是 0.1 ÷ 0.02 = 5，和反向传播一致。这种用两边估算的办法叫中心差分。",
          "拨动太小也会出错。把步长设成 10⁻¹⁶ 时，这两次权重在 float64 里都舍入成 2.0，算出来的损失也相同。动手时先核对两次权重的实际值。",
          "再回到词表分数。如果所有候选先加 1000，直接取指数会超过浮点数能表示的范围。先给每行都减去该行最大值，指数就能算出来。每项指数等比例变化，除以它们的总和后概率还是原来的，损失仍约为 0.916。"
        ],
        "formula": "中心差分 = (2.55025 − 2.45025) / 0.02 = 5\n对所有 logits 加 1000    直接求指数 → inf    稳定损失 ≈ 0.916",
        "notebook": {
          "fragment": "#53-用原理篇的步长验算一次",
          "label": "对照 Notebook 第 5.3–6 节 · 差分与数值稳定",
          "code": "numeric = (upper - lower) / (2 * h)\nlog_sum_exp = np.logaddexp.reduce(large_logits, axis=1)\nstable_loss = (log_sum_exp - large_logits[rows, target]).sum()"
        },
        "startAt": "transformer-input"
      }
    ],
    "demo": {
      "title": "跟着「我」这一行算一遍",
      "steps": [
        {
          "shortTitle": "文字变数字",
          "topic": "transformer-input",
          "title": "先查嵌入表，再加位置",
          "detail": "词表把「我」编为 1。按编号读出一行数字，再加上它在这句话中所在的位置向量。",
          "cells": [
            [
              "「我」的编号",
              "1"
            ],
            [
              "嵌入表第 1 号行",
              "[0.5, −0.5]"
            ],
            [
              "位置 1 的向量",
              "[0.5, 1.5]"
            ],
            [
              "送进注意力",
              "[1, 1]",
              "accent"
            ]
          ]
        },
        {
          "shortTitle": "① 注意力",
          "topic": "attention",
          "title": "比较两个键，再给值分份额",
          "detail": "对「我」的查询，原始分数是 [1,2]。起始标记的查询则看不到第二个位置。",
          "cells": [
            [
              "起始标记行 A",
              "[1, 0]"
            ],
            [
              "「我」行 A",
              "[0.33, 0.67]",
              "accent"
            ]
          ]
        },
        {
          "shortTitle": "② 前馈",
          "topic": "feed-forward",
          "title": "算「我」这一行的两项新特征",
          "detail": "给定中间值 [0, 1, 3]。分别和两列权重做点积，再加上各自的偏置。",
          "cells": [
            [
              "两项点积",
              "[2, 2]"
            ],
            [
              "加上 [1, −1] 后",
              "[3, 1]",
              "accent"
            ]
          ]
        },
        {
          "shortTitle": "③ 词表",
          "topic": "vocab",
          "title": "一行打分，对应一个词表分布",
          "detail": "同一位置对三个候选打分。第一行的指数 [1,8,1] 加起来为 10。",
          "cells": [
            [
              "第一行正确项",
              "我，0.8",
              "accent"
            ],
            [
              "第二行正确项",
              "想，0.5",
              "accent"
            ]
          ]
        },
        {
          "shortTitle": "④ 损失",
          "topic": "loss",
          "title": "两步都选对，概率先相乘",
          "detail": "取负对数让正确答案概率越大时损失越小。两行可以在对数空间相加。",
          "cells": [
            [
              "前缀概率",
              "0.8 × 0.5 = 0.4"
            ],
            [
              "L_vocab",
              "−ln(0.4) ≈ 0.916",
              "accent"
            ]
          ]
        },
        {
          "shortTitle": "残差",
          "topic": "residual",
          "title": "把局部预测和目标按行配对",
          "detail": "取 Z 的第一列做本层的局部算例。每个位置只减自己的目标。",
          "cells": [
            [
              "预测减目标",
              "[6,3] − [4,2]"
            ],
            [
              "逐位置残差 r",
              "[2,1]",
              "accent"
            ],
            [
              "保留列轴直接减",
              "得到 (2,2)",
              "blocked"
            ]
          ],
          "highlight": 2
        },
        {
          "shortTitle": "回传",
          "topic": "backprop",
          "title": "同一个参数收到两个位置的贡献",
          "detail": "由平方损失得到 G 第一列 [2,1]。将各位置的贡献加到同一份权重和偏置。",
          "cells": [
            [
              "dW[1,0]",
              "2×2 + 1×1 = 5",
              "accent"
            ],
            [
              "db[0]",
              "2 + 1 = 3"
            ]
          ],
          "highlight": 2
        },
        {
          "shortTitle": "数值核对",
          "topic": "numerics",
          "title": "用中心差分对拍，再把 logits 整体抬高",
          "detail": "差分估计为 5。另一项实验把 logits 整体加 1000，减行最大值后仍可复现词表损失。",
          "cells": [
            [
              "中心差分",
              "5",
              "accent"
            ],
            [
              "稳定的 L_vocab",
              "0.916",
              "accent"
            ]
          ],
          "highlight": 4
        }
      ]
    },
    "check": {
      "question": "把「我」放到位置 0，查哪一行？加上位置向量后是多少？",
      "answer": "「我」还是编号 1，读出 [0.5, −0.5]。位置 0 的向量是 [0, 0]，相加后得到 [0.5, −0.5]。编号决定取哪一行，位置决定加哪一组数。"
    },
    "extraChecks": [
      {
        "question": "第二行给「想」的概率从 0.5 降到 0.25，损失会增加多少？",
        "answer": "前缀概率从 0.4 降为 0.2。损失增加 −ln(0.2) + ln(0.4) = ln(2) ≈ 0.693。正确概率减半，在负对数空间表现为加上一个固定量。"
      },
      {
        "question": "第二个位置的第二项输出为什么是 1？",
        "answer": "第二行 [0,1,3] 与 W 的第二列 [0,−1,1] 点积为 0×0 + 1×(−1) + 3×1 = 2，再加第二项偏置 −1，得到 1。"
      },
      {
        "question": "从 Z[:, :1] 取列后，怎样相减才能只得到两个残差？",
        "answer": "把 y 也写成列向量 y[:, None]。两边形状都是 (2,1)，得到 [[2],[1]]。若改用整数索引 Z[:, 0]，两边则都保留为形状 (2,) 的一维数组。"
      },
      {
        "question": "第一项偏置的梯度为什么是 3，改动它时两行发生了什么？",
        "answer": "偏置对每一行输出的变化率都是 1，两个位置分别贡献 2 和 1，所以共用的偏置梯度是 3。"
      }
    ],
    "sources": [
      [
        "Attention Is All You Need · Transformer 原论文",
        "https://arxiv.org/abs/1706.03762"
      ]
    ],
    "handoff": "第 1 周用断言核对客户端的输入和输出。这周把核对点放到模型内部，看数组的每一轴代表什么，以及每格数值怎么来。",
    "online": {
      "title": "从「我」的编号算到注意力份额",
      "task": "先运行，对照「我」的编号 1、查表所得 [0.5, −0.5]、加上位置后 [1, 1]。再把 W_K 第二行的 2 改成 0，看看第二个位置分到的份额怎样变化。",
      "packages": [
        "numpy"
      ],
      "code": "import numpy as np\n\ntoken_ids = {\"起始\": 0, \"我\": 1, \"想\": 2}\nembedding = np.array([[1, 0], [0.5, -0.5], [0, 1]])\nids = [token_ids[\"起始\"], token_ids[\"我\"]]\npositions = np.array([[0, 0], [0.5, 1.5]])\nH = embedding[ids] + positions\n\nprint(\"「我」的编号：\", ids[1])\nprint(\"查表取到：\", embedding[ids[1]].tolist())\nprint(\"加上位置后：\", H[1].tolist())\n\nquery = H[1]  # 查询权重是单位矩阵，数字保持原样\nW_K = np.array([[1, 0], [-1, 2]])\nkeys = H @ W_K\nscores = keys @ query\nshifted = (scores - scores.max()) / np.sqrt(query.size)\nweights = np.exp(shifted)\nweights /= weights.sum()\n\nprint(\"两个位置的键：\", keys.tolist())\nprint(\"原始分数：\", scores.tolist())\nprint(\"注意力份额：\", weights.round(2).tolist())"
    },
    "lab": {
      "label": "打开 Notebook",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/c9fae2a538b5b67b9373430ea14dbd51b5440bfb/labs/02-numpy-math/README.md",
      "download": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/releases/download/w02-numpy-v1/numpy-math.ipynb",
      "download_label": "下载 .ipynb · GitHub",
      "setup": "在 GitHub 核对 Notebook 的 8 个代码单元格和实测输出，在同一版本的附件中下载 .ipynb。在文件所在目录用 Python 3.12 运行下面的命令，也可以用 Notebook 编辑器按实践篇第 2–6 节顺序运行。",
      "command": "python3.12 -m venv .venv\nsource .venv/bin/activate\npython -m pip install numpy==2.2.6 ipykernel==6.30.1 nbconvert==7.16.6\npython -m nbconvert --to notebook --execute numpy-math.ipynb --output numpy-math.executed.ipynb"
    },
    "practice": "用 NumPy 实现矩阵运算实验",
    "animation": null
  },
  "3": {
    "title": "怎样让一条直线更接近这些点？",
    "intro": "先用两个点试一试。比较直线给出的预测和真实答案，再改变斜率，让预测的误差变小。",
    "sections": [
      {
        "title": "把每个样本的预测和目标配成一对",
        "body": [
          "取两个点 x=[−1,1]、y=[−1,5]，它们都在 3x+2 上。把 w 和 b 从 0 开始，两条预测都是 0，残差 r=ŷ−y=[1,−5]。",
          "残差带方向，平方后两个误差都增加损失。取平均后，这次 MSE=(1²+5²)/2=13。"
        ],
        "formula": "ŷ = X @ w + b\nr = ŷ − y\nMSE = mean(r²)"
      },
      {
        "title": "把两条残差的贡献加到同一个参数",
        "body": [
          "改一点 w，第一个样本的预测会按 −1 倍变化，第二个会按 1 倍变化。于是对 w 求导要用特征乘残差再求和。b 给两条预测各加同样的量，偏置梯度只需平均残差再乘 2。",
          "此时 dw=−6，db=−4。减去 0.1 倍梯度得到 w=0.6、b=0.4，用新参数复算两点，损失变成 8.32。"
        ],
        "formula": "dw = (2 / n) · Xᵀr    db = 2 · mean(r)\nw ← w − η·dw          b ← b − η·db"
      },
      {
        "title": "训练与检验分开报告",
        "body": [
          "GitHub 练习给 3x+2 的 80 条数据加噪声，用种子 42 固定数据与划分。64 条训练样本参与更新，剩下 16 条用来检验。训练 100 步后 w≈3.013668、b≈2.003385。",
          "测试样本 x=−1 的预测约为 −1.010282，带噪目标是 −0.939057。对照损失曲线时，训练 MSE 由 7.286814 降到 0.024861，测试 MSE 单独报告为 0.019521。"
        ]
      }
    ],
    "demo": {
      "title": "用两个点更新一次",
      "steps": [
        {
          "title": "从零参数起步",
          "detail": "同一条直线先预测两个 0。",
          "cells": [
            [
              "参数 (w, b)",
              "(0, 0)"
            ],
            [
              "训练 MSE",
              "13"
            ]
          ]
        },
        {
          "title": "把每点的梯度加起来",
          "detail": "x 的正负决定各位置调整斜率时的贡献方向。",
          "cells": [
            [
              "残差 r",
              "[1, −5]"
            ],
            [
              "梯度 (dw, db)",
              "(−6, −4)",
              "accent"
            ]
          ]
        },
        {
          "title": "沿反方向更新再预测",
          "detail": "学习率为 0.1，预测改为 [−0.2,1]。",
          "cells": [
            [
              "参数 (w, b)",
              "(0.6, 0.4)"
            ],
            [
              "训练 MSE",
              "8.32",
              "accent"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "如果保留原参数和梯度，却把学习率设为 0，这一步会发生什么？",
      "answer": "参数会原样保持，两个预测与损失也保持原值。梯度说明往哪边走，学习率决定实际走多少。"
    },
    "sources": [],
    "handoff": "第 2 周用 X @ W + b 得到输出，再用残差核对偏导。这周把每行换成一条数据，看残差怎样带着权重和偏置走一步。",
    "online": {
      "title": "更新一次预测用的直线",
      "task": "先看更新前后的误差。再把步长 rate 从 0.1 改成 1.5，观察这一步走太远会怎样。",
      "code": "x = [-1, 1]\ny = [-1, 5]\nw, b = 0, 0\nrate = 0.1\n\nerrors = [w * xi + b - yi for xi, yi in zip(x, y)]\nbefore = sum(e ** 2 for e in errors) / len(x)\n\nw -= rate * 2 * sum(xi * e for xi, e in zip(x, errors)) / len(x)\nb -= rate * 2 * sum(errors) / len(x)\nafter = sum((w * xi + b - yi) ** 2 for xi, yi in zip(x, y)) / len(x)\n\nprint(f\"更新前误差：{before:.2f}\")\nprint(f\"更新后误差：{after:.2f}\")"
    },
    "lab": {
      "label": "查看 GitHub 代码",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/12dbfbf4efea1831df32b512076001d19336e5b6/labs/03-linear-regression",
      "setup": "准备 Python 3.12。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。安装 NumPy 并复现训练曲线和测试集预测。",
      "command": "git checkout --detach 12dbfbf4efea1831df32b512076001d19336e5b6\ncd labs/03-linear-regression\npython3.12 -m venv .venv\nsource .venv/bin/activate\npython -m pip install -r requirements.txt\npython -m unittest discover -s tests -v\npython linear_regression.py"
    },
    "practice": "从零训练线性回归",
    "animation": null
  },
  "4": {
    "title": "一个数变了，结果会跟着变多少？",
    "intro": "把同一个数用在两条计算路径里。拨动它一点点，两条路径都会影响结果。用自动微分把这些影响加起来。",
    "sections": [
      {
        "title": "前向同时记录值与依赖",
        "body": [
          "计算 u=s×s=9，随后 L=u+s=12。一个 Value 节点记下数值、父节点以及如何把梯度传给父节点；局部导数规则在构造时写进闭包，反向时不必回去读一遍代码。",
          "乘法记住两个输入，是因为对一边求导时需要另一边的值。加法只需要把上游梯度原样转发。"
        ],
        "formula": "u = s × s = 9\nL = u + s = 12"
      },
      {
        "title": "共享节点的梯度要相加",
        "body": [
          "从 L 的梯度 1 开始，加法把 1 同时发给 u 和 s。乘法处理到 s 时，s 既是左操作数也是右操作数，两条边各贡献一份 s=3。直连的 1 加两次 3，得到 7。",
          "代码里写的是 self.grad += out.grad，不是 self.grad = out.grad。一个值被多条路径用到时，每条边都要留下一份贡献；写成覆盖，后执行的路径会把先执行的抹掉。这种错在小图上不明显，图一深就静默给出错误梯度，所以测试里留了一条 test_gradient_accumulation_for_shared_node。"
        ],
        "formula": "∂L/∂s = 1 + s + s = 1 + 3 + 3 = 7"
      },
      {
        "title": "累加带来一个必须处理的副作用",
        "body": [
          "梯度既然是累加出来的，两次 backward() 之间就不能留上一轮的值。训练循环里先调 Value.zero_grad()，再做前向和反向；顺序反了，等于把上一轮的梯度也算进这一轮。",
          "PyTorch 的 zero_grad() 处理的是同一件事。这里没有隐藏状态，只是把每个参数的 .grad 显式置零，看得见的地方出错比藏在框架里好查。"
        ]
      },
      {
        "title": "拓扑排序决定执行顺序，递归深度是它的代价",
        "body": [
          "一个节点的所有下游算完，才能算它自己。build_topo 用后序遍历：先把所有依赖压进栈，再把自己追加到列表末尾，最后逆序执行。逆序保证用到一个值的算子先于它被处理。",
          "代价是递归深度等于计算图的最长路径。本单元每条链十几个节点，递归够用。链再长会撞上 Python 默认 1000 层上限，抛 RecursionError。这里故意保留递归：它把后序遍历表达得最直白，而本期的目标是看懂，不是扛住规模。改成显式栈，或者按层记录前向输出，是引入批处理之后的事——那时图会从「每个标量一个节点」变成「每层一个节点」，两种写法才好对照。"
        ]
      },
      {
        "title": "tanh 的导数直接用前向值",
        "body": [
          "t = tanh(x) 时，dt/dx = 1 − t²。反向传播时前向的 t 已经算过，直接取 1 - t*t，不必再调一次 math.tanh。",
          "测试用数值微分对拍：x=2、y=tanh(x³)，解析梯度是 (1 − tanh(8)²) × 12，与中心差分 (f(x+ε) − f(x−ε)) / 2ε 在 1e-6 内一致。少乘一个 3x²、或者把指数写错，都会在这里露出来。"
        ],
        "formula": "t = tanh(x)\ndt/dx = 1 − t²\ndy/dx = (1 − tanh(8)²) × 12"
      },
      {
        "title": "用两次前向核对反向",
        "body": [
          "把 s 各改动 ±0.01 重算 L，得到 12.0701 和 11.9301。差值 0.14 除以 0.02 仍是 7，与手算一致。这一步不看代码只看数字，能确认链式法则里没有漏乘一项。",
          "练习再把标量图拼成 XOR 小网络。每轮先清梯度，按本轮前向建表再 backward。固定种子 42，四个预测最终按 0.5 分成正确的两类。"
        ],
        "formula": "(12.0701 − 11.9301) / 0.02 = 7"
      },
      {
        "title": "一个真实的坑：set 让同一条命令跑出不同结果",
        "body": [
          "Value 最初把子节点存进 set：self._prev = set(_children)。集合去重、顺序无关，看起来正合适，它同时把可复现性弄丢了。",
          "Value 没有重写 __hash__，哈希值来自 id()，也就是内存地址。同一份代码两次运行，对象地址不同，set 的迭代顺序就不同；拓扑排序依赖这个顺序，反向传播的累加顺序跟着变。浮点加法不满足结合律，(a + b) + c 与 a + (b + c) 的最后几位本来就不一样。",
          "实测：两份 loss.csv 从第 79 轮开始分叉，到第 3000 轮有 2600 多行不同，差异出现在小数点后第十五位。对演示没影响，但「我贴的输出你能复现」这句话就不成立了。改法是保序去重：self._prev = tuple(dict.fromkeys(_children))，dict 保留插入顺序，fromkeys 顺手去重。改完连续两次运行的 CSV 逐字节一致，test_prev_preserves_order 锁住这个行为。",
          "这类 bug 值得单独记一笔：它不是算错了，而是每次算得都对、每次又都不一样，只在多父节点交汇处显形。"
        ],
        "formula": "self._prev = set(_children)                    # 顺序随地址变\nself._prev = tuple(dict.fromkeys(_children))   # 保序去重"
      },
      {
        "title": "训练记录与可复现的边界",
        "body": [
          "环境 macOS、Python 3.13.12、纯标准库、单线程。配置 2-4-1、学习率 0.05、每轮 4 个样本的全量批、均方误差、seed=42、3000 轮。",
          "loss 从 0.335945 降到 0.001004，四个预测是 0.0023、0.9504、0.9610、0.0049。曲线由 render_loss.py 从同一份训练结果生成，不手画。",
          "保序之后同一环境两次运行逐位一致，CSV 可以当基准比对。跨平台仍可能差最后一位：Linux 与 macOS 的 libm 对 tanh 的实现本来就不同。全量批每轮只更新一次参数，换成小批时曲线形状和横轴含义都会变。前 300 轮基本在爬坡，三轮以内看不出收敛。"
        ],
        "formula": "epoch 0 → 2999：0.335945 → 0.001004"
      }
    ],
    "demo": {
      "title": "回放 L=s²+s 的反向传播",
      "steps": [
        {
          "title": "前向建立依赖",
          "detail": "s 同时通向乘法和损失。",
          "cells": [
            [
              "s",
              "3"
            ],
            [
              "u、L",
              "9、12"
            ]
          ]
        },
        {
          "title": "先走最近的加法",
          "detail": "加法给 u 发送 1，也给 s 加上一份 1。",
          "cells": [
            [
              "u.grad",
              "1"
            ],
            [
              "s 已收到",
              "1"
            ]
          ]
        },
        {
          "title": "再走乘法的两条边",
          "detail": "同一个 s 在乘号两边各得到一份 3。",
          "cells": [
            [
              "新贡献",
              "3 + 3"
            ],
            [
              "s.grad",
              "7",
              "accent"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "如果 s 只从平方那条路收到梯度，得到的是多少，漏掉了哪一项？",
      "answer": "平方的两条边共给 6。直连加法还给 1，所以完整梯度是 7。"
    },
    "sources": [],
    "handoff": "第 3 周手算了斜率和偏置的梯度。这周把求导规则写进每次运算，让程序在一张图里沿依赖传播，再汇总共享变量的贡献。",
    "online": {
      "title": "合计同一个数的三项梯度",
      "task": "第 3 周用梯度决定预测线往哪边调。这周数清梯度从哪里来。s 在平方里用到两次，也直接加到损失上，所以要汇总三处贡献。先运行并看总梯度。把 s 从 3 改成 4，再对照平方两条边的贡献，以及用两次前向计算得到的近似值。",
      "code": "s = 3\n\ndef loss(value):\n    return value * value + value\n\n# 从加法往回走，平方和直接相加分别收到 1。\nsquare_grad = 1\ncontributions = [square_grad * s, square_grad * s, 1]\nh = 0.001\nestimate = (loss(s + h) - loss(s - h)) / (2 * h)\n\nprint(\"平方两条边和直接相加的贡献：\", contributions)\nprint(\"总梯度：\", sum(contributions))\nprint(f\"两次前向核对：{estimate:.3f}\")"
    },
    "extraChecks": [
      {
        "question": "为什么 s 从 3 改到 4，总梯度只多了 2？",
        "answer": "平方是 s×s，反向经过左右两条边，各贡献一个 s。直接相加的那条边贡献 1。代入 3 得到 3+3+1=7，代入 4 得到 4+4+1=9。用左右各拨动一点的前向结果，也能独立核对这个数。"
      }
    ],
    "lab": {
      "label": "查看 GitHub 代码",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/9c116b1461ac7690275207facd70d30b99021a0e/labs/03-mini-autograd",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。运行测试和 XOR 训练。",
      "command": "git checkout --detach 9c116b1461ac7690275207facd70d30b99021a0e\ncd labs/03-mini-autograd\npython3 -m unittest discover -s tests -t . -v\npython3 examples/xor.py"
    },
    "practice": "实现 Mini Autograd",
    "animation": null
  },
  "5": {
    "title": "一条直线分不开时怎么办？",
    "intro": "看四组只有 0 和 1 的输入。我们要判断两个数是否不同。一条直线分不开这些点，可以给网络加一层再试试。",
    "sections": [
      {
        "title": "让网络能画出比直线更复杂的边界",
        "body": [
          "把 (0,1) 与 (1,0) 标为 1，把 (0,0) 与 (1,1) 标为 0。正负样本分别占两条对角线，而对角线相交在中心，所以一条直线分不开它们。",
          "隐藏层先组合输入得到四个新特征，再用 tanh 改变特征。两层都只做线性变换时，合起来仍只相当于一次线性变换。"
        ],
        "formula": "H = tanh(X @ W1 + b1)\nP = tanh(H @ W2 + b2)"
      },
      {
        "title": "每一行是一条样本，列是特征",
        "body": [
          "四条输入的 X 是 (4,2)，中间的 H 是 (4,4)，输出 P 是 (4,1)。四行共享权重与偏置。反向的 H.T @ dZ2 把四条样本对输出层权重的贡献合起来。",
          "两版从同一组参数训练 3000 轮，矩阵与标量的预测都约为 [0.0023,0.9504,0.9610,0.0049]。计时也要使用同一批数据、初值和轮数，才便于看到向量化减少的开销。"
        ]
      },
      {
        "title": "单独对照一个容易溢出的 Softmax",
        "body": [
          "XOR 的输出来自 tanh。本周另有一个词表分数实验，输入 [1000,1001,1002]。先减去行最大值变成 [−2,−1,0]，分子的共同倍数在归一化时约掉。",
          "稳定计算得到约 [0.0900,0.2447,0.6652]，行和为 1。直接求大指数会溢出。"
        ]
      }
    ],
    "demo": {
      "title": "跟着一批 XOR 样本走",
      "steps": [
        {
          "title": "看四个角",
          "detail": "两条对角线在中心相交，任意一条直线都分不开两类。",
          "cells": [
            [
              "标签为 1",
              "(0,1)、(1,0)",
              "accent"
            ],
            [
              "标签为 0",
              "(0,0)、(1,1)"
            ]
          ]
        },
        {
          "title": "同一批样本逐行变换",
          "detail": "每行仍是一条样本，矩阵只改变每行特征数。",
          "cells": [
            [
              "X → H",
              "(4,2) → (4,4)"
            ],
            [
              "H → P",
              "(4,4) → (4,1)",
              "accent"
            ]
          ]
        },
        {
          "title": "对照最终四个数",
          "detail": "在 0.5 处切分，两版给出相同的四个类别。",
          "cells": [
            [
              "两版预测",
              "[0.0023, 0.9504, 0.9610, 0.0049]"
            ],
            [
              "类别",
              "[0,1,1,0]",
              "accent"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "把隐藏层的 tanh 换成恒等映射，只保留输出层的单调 tanh，还能用一条阈值分开 XOR 吗？",
      "answer": "不能。前两次线性变换可以合并成一次仿射变换，tanh 的固定阈值仍对应输入空间里一条直线，两条交叉的对角线依然分不开。"
    },
    "sources": [],
    "handoff": "第 4 周用加法汇总共享参数收到的梯度。四条 XOR 样本一起算时，可以用 H.T @ dZ2 把同样的贡献沿样本轴收集到一处。",
    "online": {
      "title": "用两个隐藏单元分开四种输入",
      "task": "两个输入不同就输出 1，相同就输出 0。这里用两个隐藏单元划出边界。单元里的 ReLU 会把负数变成 0，正数直接保留。先看四项预测是不是 [0, 1, 1, 0]。把 second_weight 从 2 改成 1，看看两个输入都是 1 时发生什么。",
      "code": "second_weight = 2\nsamples = [(0, 0), (0, 1), (1, 0), (1, 1)]\n\npredictions = []\nfor a, b in samples:\n    # 两个 ReLU 单元在不同的位置开始输出。\n    first = max(0, a + b)\n    second = max(0, a + b - 1)\n    predictions.append(first - second_weight * second)\n\nprint(\"输入：\", samples)\nprint(\"预测：\", predictions)"
    },
    "extraChecks": [
      {
        "question": "为什么调低 second_weight 后，只有 (1, 1) 那一项改了？",
        "answer": "第二个 ReLU 要等 a+b 大于 1 才有输出。前三项里的 a+b 都至多是 1，第二个单元给出 0。到 (1, 1) 时两个隐藏单元给出 2 和 1。减去两倍的 1 得到 0，减去一倍的 1 就得到 1。"
      }
    ],
    "lab": {
      "label": "查看 GitHub 代码",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/4882b6ffb729fb417777b92696d272881ff39d95/labs/04-mini-mlp",
      "setup": "准备 Python 3.12。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。训练和 Softmax 的输出写入 results/，计时脚本记录同机两版的中位耗时。",
      "command": "git checkout --detach 4882b6ffb729fb417777b92696d272881ff39d95\ncd labs/04-mini-mlp\npython3.12 -m venv .venv\nsource .venv/bin/activate\npython -m pip install .\npython -m unittest discover -s tests -t . -v\npython examples/xor.py\npython examples/benchmark.py"
    },
    "practice": "实现并训练 Mini MLP",
    "animation": null
  },
  "6": {
    "title": "读到「我」时，模型该注意哪些字？",
    "intro": "回到第 2 周的「我想」。这次只看注意力，跟着小数字算一算模型怎样给已读的位置分配份额。",
    "sections": [
      {
        "title": "Q 和 K 负责分配份额，V 提供内容",
        "body": [
          "把一个位置的 Q 与每个 K 点积，得到一行匹配分数。本例「我」的查询 [1,1] 与键 [1,0]、[0,2] 分别得到 1、2。除以 √2 再做行 Softmax，权重约为 [0.3302,0.6698]。",
          "输出用这两个权重对 V 的两行加权求和。V 刚好是单位矩阵，所以这行汇总的两个数碰巧也等于权重。"
        ],
        "formula": "scores = (Q @ K.T) / √d_head\nA = softmax(scores + mask)\nO = A @ V"
      },
      {
        "title": "未来位置要在 Softmax 之前挡掉",
        "body": [
          "起始标记行的第二格对应未来位置「我」。把这项设成 −∞，指数为 0，整行就变成 [1,0]。给未来分数填 0 仍会得到 exp(0)=1。",
          "单测再加一个第三位置，改动它以后比较前两个输出。掩码开启时前缀输出一致，关闭时前缀可以随未来值改变。"
        ]
      },
      {
        "title": "每个头计算自己的分数再拼接",
        "body": [
          "两头版把 Q、K、V 的形状从 (2,4) 拆成 (头数,位置数,头宽)=(2,2,2)。第二头对「我」的原始分数为 [2,1]，于是更偏向起始标记。",
          "每个头独立缩放、掩码和汇总。沿特征轴拼接回 (2,4)，再乘 W_O 为下一层整理特征。"
        ]
      }
    ],
    "demo": {
      "title": "一行查询，先匹配再聚合",
      "steps": [
        {
          "title": "两次点积",
          "detail": "让查询 [1,1] 分别与两个键逐项乘加。",
          "cells": [
            [
              "对起始标记",
              "1"
            ],
            [
              "对「我」",
              "2",
              "accent"
            ]
          ]
        },
        {
          "title": "先决定哪些位置可见",
          "detail": "掩码改变起始标记那行，第二行仍可读两个位置。",
          "cells": [
            [
              "A 的起始标记行",
              "[1, 0]"
            ],
            [
              "A 的「我」行",
              "[0.3302, 0.6698]",
              "accent"
            ]
          ]
        },
        {
          "title": "给每个头一套投影",
          "detail": "两个头给这行不同的权重，拼回一个位置的四个特征。",
          "cells": [
            [
              "头 1",
              "[0.3302, 0.6698]"
            ],
            [
              "头 2",
              "[0.6698, 0.3302]"
            ],
            [
              "拼接形状",
              "(2, 4)",
              "accent"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "注意力权重为 (头数, 查询位置数, 键位置数)。沿哪条轴归一化，为什么？",
      "answer": "沿最后的键位置轴。固定一个头和一个查询位置，把这一行权重分配给可见的键，分配比例合计为 1。"
    },
    "sources": [],
    "handoff": "第 5 周矩阵的一行是一条独立样本。这周的一行是同一段文字里的一个位置，注意力让这行根据分数读取其他可见位置的值。",
    "online": {
      "title": "让第一项看不到后面的字",
      "task": "接着第 2 周的两项分数来看。注意力把总量为 1 的份额分给不同位置，第一处输入只能从已看到的位置分配。先看第一个查询的两个注意力份额。把 mask_future 从 True 改成 False，再看第二个位置分到了多少。",
      "code": "from math import exp, sqrt\n\nmask_future = True\nquery = [1, 0]\nkeys = [[1, 0], [0, 2]]\nscores = [sum(q * k for q, k in zip(query, key)) / sqrt(2) for key in keys]\nvisible = [True, not mask_future]\npeak = max(score for score, keep in zip(scores, visible) if keep)\nweights = [exp(score - peak) if keep else 0.0 for score, keep in zip(scores, visible)]\ntotal = sum(weights)\n\nprint(\"能看到的位置：\", visible)\nprint(\"注意力份额：\", [round(weight / total, 2) for weight in weights])"
    },
    "extraChecks": [
      {
        "question": "挡掉后面的位置，为什么前面的份额就成了 1？",
        "answer": "遮罩在归一化前把未来那项的指数权重设为 0。因此可见位置独占总权重，得到 [1.0, 0.0]。放开后，两项一起除以权重总和，得到约 [0.67, 0.33]。这对应第一项查询看到了后面的字。"
      }
    ],
    "lab": {
      "label": "查看 GitHub 代码",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/9f39d0e673ac7760c922b1065d304a13f10f7da8/labs/05-mini-transformer",
      "setup": "准备 Python 3.12。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。安装 NumPy 并运行「我想」算例。结果写到 results/attention.json。",
      "command": "git checkout --detach 9f39d0e673ac7760c922b1065d304a13f10f7da8\ncd labs/05-mini-transformer\npython3.12 -m venv .venv\nsource .venv/bin/activate\npython -m pip install .\npython -m unittest discover -s tests -t . -v\npython examples/i_want.py"
    },
    "practice": "实现 Self-Attention",
    "animation": null
  },
  "7": {
    "title": "模型为什么要把旧信息加回来？",
    "intro": "用第 6 周的算例走过一个完整的解码块。每次看到 Add & Norm，就找出这一步加回的是哪份输入。",
    "sections": [
      {
        "title": "注意力后的残差加回 X",
        "body": [
          "输入 X 是 (2,4)，注意力汇总并投影后也是 (2,4)。起始标记行的 X=[1,0,0,0]，注意力结果 [3,0,2,0]，逐项相加得到 R1=[4,0,2,0]。",
          "这条直连让原输入有一条路径进入后续计算。沿同一行四个特征算均值 1.5、方差 2.75，归一化后得到 H。两行各用自己的统计量。"
        ],
        "formula": "R1 = X + O_attn\nH  = LayerNorm(R1)"
      },
      {
        "title": "FFN 先扩宽，随后投影回输入宽度",
        "body": [
          "同一个位置的 H 先由 4 个特征投影到 8 个，ReLU 筛掉负值，随后压回 4 个。位置数仍是 2。这个变换对每一行用同一套参数。",
          "第二次残差把 F 加回 FFN 的输入 H，随后再做 LayerNorm 得到 Y。这份实现中归一化放在相加之后，通常称为 Post-LN。"
        ],
        "formula": "U = H @ W1 + b1 → ReLU(U) → F = ReLU(U) @ W2 + b2\nR2 = H + F\nY  = LayerNorm(R2)"
      },
      {
        "title": "用改动未来位置验证整个块",
        "body": [
          "开启因果掩码后，前两个位置的注意力输入不会混入未来内容。加法、每行 LayerNorm 与 FFN 都在各位置只处理自己的值，前缀因此保持一致。",
          "测试对比两个条件。改动第三个位置，打开掩码时前两行 Y 不变，关掉时它们会变。"
        ]
      }
    ],
    "demo": {
      "title": "追踪两次 Add & Norm",
      "steps": [
        {
          "title": "注意力后先加回 X",
          "detail": "起始标记行先按位置加法，再根据这行的特征统计归一化。",
          "cells": [
            [
              "R1 的首行",
              "[4, 0, 2, 0]",
              "accent"
            ],
            [
              "均值、方差",
              "1.5、2.75"
            ]
          ]
        },
        {
          "title": "FFN 扩宽再回到四维",
          "detail": "特征变了，位置数始终保持为 2。",
          "cells": [
            [
              "中间 U",
              "(2, 8)"
            ],
            [
              "投影 F",
              "(2, 4)",
              "accent"
            ]
          ]
        },
        {
          "title": "第二次残差跟着 H",
          "detail": "前馈层的输入是 H，所以这一处加回 H 得 R2。",
          "cells": [
            [
              "相加",
              "H + F",
              "accent"
            ],
            [
              "最后 Y",
              "(2, 4)"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "如果 FFN 的输出一直停在 (2,8)，第二次残差为什么接不上？",
      "answer": "H 仍是 (2,4)，逐项相加需要特征宽度一致。第二次投影先把 8 个中间特征变回 4 个。"
    },
    "sources": [],
    "handoff": "第 6 周把两个注意力头拼回形状 (2,4)。这个结果和原输入等宽，所以能接上第一次残差，再进入前馈网络。",
    "online": {
      "title": "试试第二次残差能不能相加",
      "task": "上周算出了注意力输出。这周把它加回输入。残差相加要逐项配对，所以两边宽度必须相同。先看看注意力结果加回输入后有几项。把 projection_width 从 4 改成 8，让前馈输出保留中间层的宽度，再检查第二次相加。",
      "code": "from math import sqrt\n\nprojection_width = 4\nx = [3, 0, 1, 0]\nattention = [1, 0, 1, 0]\nr1 = [a + b for a, b in zip(x, attention)]\nmean = sum(r1) / len(r1)\nvariance = sum((value - mean) ** 2 for value in r1) / len(r1)\nh = [(value - mean) / sqrt(variance + 1e-5) for value in r1]\n\n# 用重复特征和 ReLU 演示先扩宽。这里的投影选取前几项。\nwide = [max(0, value) for value in h + h]\nffn = wide[:projection_width]\n\nprint(\"第一次残差：\", r1)\nprint(\"前馈中间层宽度：\", len(wide))\nif len(ffn) == len(h):\n    print(\"第二次残差宽度：\", len([a + b for a, b in zip(h, ffn)]))\nelse:\n    print(f\"无法相加：原向量 {len(h)} 项，前馈输出 {len(ffn)} 项\")"
    },
    "extraChecks": [
      {
        "question": "第一次残差为什么得到 4，第二次又为什么用 H？",
        "answer": "第一项来自 X 的 3 加注意力输出的 1。接着把第一次相加的结果做归一化得到 H，H 是送入前馈层的向量。第二次相加用 H 和前馈输出。H 有 4 项，前馈层内部有 8 项，所以要先把输出投回 4 项。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/98240fa79cb794751aab3076423a98edd395c55c/labs/05-mini-transformer/docs/decoder_block.md",
      "setup": "准备 Python 3.12。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。复跑「我想」的 Decoder Block，并核对 results/decoder_block.json。",
      "command": "git checkout --detach 98240fa79cb794751aab3076423a98edd395c55c\ncd labs/05-mini-transformer\npython3.12 -m venv .venv\nsource .venv/bin/activate\npython -m pip install .\npython -m unittest discover -s tests -t . -v\npython examples/decoder_demo.py",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/98240fa79cb794751aab3076423a98edd395c55c/labs/05-mini-transformer"
    },
    "practice": "实现 Decoder Block",
    "animation": null
  },
  "8": {
    "title": "怎样把常一起出现的字合在一起？",
    "intro": "先数一数哪些字经常挨在一起。把最常见的一对合成一个新符号，再重新计数。这就是这节课要试的分词方法。",
    "sections": [
      {
        "title": "先数相邻字符对",
        "body": [
          "语料是两条「我想学」、一条「我想吃」、一条「你想学」、一条「我想吃饭」。只在每条语料内部数相邻对。[我,想] 出现 4 次，[想,学] 出现 3 次，[想,吃] 出现 2 次。",
          "所以第一轮把「我」与「想」合成「我想」。「我想学」随之变成 [我想,学]，原本的 [想,学] 在这条语料中已经改变。"
        ]
      },
      {
        "title": "每合并一次，重新数当前序列",
        "body": [
          "第二轮「我想」+「吃」与「我想」+「学」各出现 2 次。同频按 Unicode 字典序决胜，所以先合并出「我想吃」，再合并出「我想学」。剩下的相邻对频次都低于 2，练习到此停止训练。",
          "含重叠位置时，合并从左到右且每个位置只用一次。「哈哈哈」的相邻对可数到两次，但一轮合并只能得到 [哈哈,哈]。"
        ]
      },
      {
        "title": "编码按学到的规则，解码按同一个词表",
        "body": [
          "把新文本「我想吃饭」先拆字符，然后按规则顺序合并为 [我想吃,饭]，得到 [265,263]。用词表对回原片段再拼接，解码返回「我想吃饭」。",
          "遇到词表外的字符，例子用 UTF-8 字节 ID 保存它。换行、空格和「🥟」往返时都能原样还原。"
        ]
      }
    ],
    "demo": {
      "title": "让同一句话通过三轮合并",
      "steps": [
        {
          "title": "第一轮只看相邻字符",
          "detail": "选最高频的字符对，替换它在语料中的出现。",
          "cells": [
            [
              "输入示例",
              "[我, 想, 吃, 饭]"
            ],
            [
              "选中的字符对",
              "我 + 想，4 次",
              "accent"
            ]
          ]
        },
        {
          "title": "重新计数再继续",
          "detail": "兼顾「我想吃」与「我想学」，同频次按字典序。",
          "cells": [
            [
              "新配对",
              "我想 + 吃，2 次"
            ],
            [
              "示例变为",
              "[我想吃, 饭]",
              "accent"
            ]
          ]
        },
        {
          "title": "按词表往返",
          "detail": "编码记录两个 ID，解码把这两个片段按原顺序接回去。",
          "cells": [
            [
              "编码",
              "[265, 263]"
            ],
            [
              "解码",
              "我想吃饭",
              "accent"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "合并「我」+「想」后，为什么还要重新统计，不能拿初始的第二高频对接着合并？",
      "answer": "合并会替换序列中的两个位置，旧对可能已经消失。例如「我想学」里原来的「想」+「学」变成了「我想」+「学」。"
    },
    "sources": [],
    "handoff": "第 7 周从每个位置已经有向量开始。这周往前走一步，看看一句话先切成哪些符号，才能给后面的嵌入层提供 ID。",
    "online": {
      "title": "让语料决定先合并哪两个字",
      "task": "BPE 从相邻的两块里选出现次数最多的一对，合成一个新块。语料里出现的次数决定第一步。先看第一轮选中的一对字。把 extra_examples 从 0 改成 4，加入四个「想吃」，再看「我想吃饭」被切成几块。",
      "code": "from collections import Counter\n\nextra_examples = 0\ncorpus = [\"我想吃饭\", \"我想吃面\", \"我想学习\", \"我想回家\"]\ncorpus += [\"想吃\"] * extra_examples\n\ncounts = Counter(pair for text in corpus for pair in zip(text, text[1:]))\npair, count = counts.most_common(1)[0]\ntokens = list(corpus[0])\ni = 0\nwhile i \u003c len(tokens):\n    if tuple(tokens[i:i + 2]) == pair:\n        tokens[i:i + 2] = [\"\".join(pair)]\n    i += 1\n\nprint(f\"第一轮合并：{pair[0]} + {pair[1]}，出现 {count} 次\")\nprint(\"第一句话切成：\", tokens)"
    },
    "extraChecks": [
      {
        "question": "为什么加了四个「想吃」，第一轮选中的就成了「想」和「吃」？",
        "answer": "原来「我」接「想」出现 4 次，「想」接「吃」出现 2 次。加上 4 个「想吃」，后者变成 6 次，排到第一。合并得到的新块会改变相邻关系，下一轮要对合并后的序列重新计数。"
      }
    ],
    "lab": {
      "label": "查看 GitHub 代码",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/216248922d2044aca6cdbd1f9997599278416a5c/labs/06-mini-gpt",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。运行单测与练习，对照 docs/reference/bpe.json。",
      "command": "git checkout --detach 216248922d2044aca6cdbd1f9997599278416a5c\ncd labs/06-mini-gpt\npython3 -m unittest discover -s tests -t . -v\npython3 examples/train_bpe.py"
    },
    "practice": "实现简化 BPE Tokenizer",
    "animation": null
  },
  "9": {
    "title": "让一个小模型接着写「我想」",
    "intro": "把一小段文字做成一串猜字题。每个位置都要猜下一个字，训练时把输入和答案错开一格。",
    "sections": [
      {
        "title": "先用同一份词表把文字变成整数",
        "body": [
          "练习把语料里的 Unicode 字符按顺序编号，「我」的 ID 是 13，「想」是 12。取语料开头「我想吃饭。\\n」，前五个字符做输入，后五个字符做标签。",
          "标签在每个位置都是该输入字符的下一字。最后输入句号，对应标签是换行，仍算一次预测。"
        ],
        "formula": "输入  x = [我, 想, 吃, 饭, 。]\n目标  y = [想, 吃, 饭, 。, 换行]"
      },
      {
        "title": "一行 logits 只和一个下一字标签比",
        "body": [
          "字符 ID 查字符嵌入，再加位置向量。五个输入位置在单层 Decoder Block 中保持成五行，随后词表投影产生形状 (5,26) 的得分表。",
          "比如「想」所在的第二行以「吃」作为正确答案。第 7 周的因果注意力使这行只能看已见前缀「我想」。按行取正确标签的负对数概率再平均，把梯度回传给词表投影、整个解码块和嵌入。"
        ],
        "formula": "五行输入 → Decoder Block → 五行 × 26 词表分数 → 平均交叉熵"
      },
      {
        "title": "每轮看最后一行，再把选中的字接回输入",
        "body": [
          "生成从「我想」开始，取最后一行 logits 最大的候选「吃」，接成「我想吃」，下一轮再预测「苹」。一直重复，最多用最近 16 个字符作输入。",
          "固定种子 42，在 12 行、76 个字符上更新 1000 步，训练损失从 3.758585 降到 0.436192。练习用同一组参数记录 18 个新增字符，接出「我想吃苹果。」「我想读故事。」「我想画小猫。」"
        ]
      }
    ],
    "demo": {
      "title": "先对齐标签，再追加新字",
      "steps": [
        {
          "title": "在原文上错开一格",
          "detail": "第一个输入是「我」，标签是「想」；最后一个标签仍然占一个位置。",
          "cells": [
            [
              "输入前两项",
              "我、想"
            ],
            [
              "对应标签",
              "想、吃",
              "accent"
            ]
          ]
        },
        {
          "title": "每行预测下一字符",
          "detail": "词表有 26 项，损失只取每行对应的正确标签。",
          "cells": [
            [
              "logits 形状",
              "(5, 26)"
            ],
            [
              "「想」那行标签",
              "吃",
              "accent"
            ]
          ]
        },
        {
          "title": "从「我想」逐字续写",
          "detail": "每轮把上次的字变成这次的输入，使用最后一行的分数。",
          "cells": [
            [
              "第一次追加",
              "吃",
              "accent"
            ],
            [
              "第二次追加",
              "苹",
              "accent"
            ],
            [
              "继续输出",
              "我想吃苹果。"
            ]
          ]
        }
      ]
    },
    "check": {
      "question": "为什么生成时只用最后一行 logits？",
      "answer": "每行预测它之后的字符。只有最后一行对应当前前缀后面尚未填入的位置；前面的行各自对应前缀里已有的下一个字符。"
    },
    "sources": [],
    "handoff": "第 8 周用 BPE 规则把文本变成 ID。这周使用每字一个 ID 的字符词表，按原文错开一格就能核对每个下一字符标签。",
    "online": {
      "title": "把正确答案错开一格，再续写一个字",
      "task": "文字切好以后就能配训练题。每一题用一个位置做输入，用它后面的字做答案。生成时从最后一个位置选字接上去。先看每个输入字配到哪个下一字。把 study_examples 从 1 改成 3，看看这个按字频给分的小预测器怎样续写「我想」。",
      "code": "from collections import Counter\n\nstudy_examples = 1\ncorpus = [\"我想吃苹果。\", \"我想吃面。\"] + [\"我想学代码。\"] * study_examples\nprefix = \"我想\"\n\npairs = [(a, b) for text in corpus for a, b in zip(text, text[1:])]\nscores = Counter(label for char, label in pairs if char == prefix[-1])\nnext_char = scores.most_common(1)[0][0]\n\nprint(\"第一句前两组（输入，标签）：\", pairs[:2])\nprint(\"最后一个输入字的候选计数：\", dict(scores))\nprint(\"续写：\", prefix + next_char)"
    },
    "extraChecks": [
      {
        "question": "为什么多放几句「我想学代码」，续写就改成了「我想学」？",
        "answer": "在这个计数算例里，程序只统计「想」后面跟过哪些字。最初「吃」出现 2 次，「学」出现 1 次。把含「学」的例子增加到 3 句，最高分就换成「学」。Mini GPT 用模型给出的分数完成同样的选字步骤。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/f170e96b7bad114ee737b0498dadc51a37de9982/labs/06-mini-gpt/docs/mini_gpt.md",
      "setup": "用 Python 3.12 和 CPU 复跑。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。对照 docs/reference/mini-gpt 的曲线和逐字生成记录。",
      "command": "git checkout --detach f170e96b7bad114ee737b0498dadc51a37de9982\ncd labs/06-mini-gpt\npython3.12 -m venv .venv\nsource .venv/bin/activate\npython -m pip install -r requirements-gpt.txt\npython -m unittest tests.test_mini_gpt -v\npython examples/train_mini_gpt.py",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/f170e96b7bad114ee737b0498dadc51a37de9982/labs/06-mini-gpt"
    },
    "practice": "训练字符级 Mini GPT",
    "animation": null
  },
  "10": {
    "title": "同一层模型，换个零件会怎样？",
    "intro": "用一行数看归一化怎样改变输入，再比较普通前馈层和多组专家各要存多少参数、每次又会用到多少。",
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
    "handoff": "第 9 周有了一条可反复运行的 Mini GPT 训练流程。这周固定数据、种子和更新次数，先替换 Decoder Block 中的归一化，观察变化。",
    "online": {
      "title": "把输入翻倍，再看 RMSNorm",
      "task": "RMSNorm 先找出这组数的整体尺度，再把整组都除以这个尺度。先运行课件里的 [3, 4]。把 scale 从 1 改成 2，对照均方根和除以均方根之后的结果。",
      "code": "from math import sqrt\n\nscale = 1\nx = [3 * scale, 4 * scale]\nrms = sqrt(sum(value ** 2 for value in x) / len(x) + 1e-8)\nnormalized = [round(value / rms, 3) for value in x]\n\nprint(\"输入：\", x)\nprint(f\"均方根：{rms:.3f}\")\nprint(\"归一化后：\", normalized)"
    },
    "extraChecks": [
      {
        "question": "把 [3, 4] 改成 [6, 8] 后，为什么归一化还是约 [0.849, 1.131]？",
        "answer": "输入翻倍，平方的均值变成原来的四倍，开根号后均方根也翻倍。分子乘了 2，分母也约是原来的两倍，所以显示到三位小数时得到相同结果。RMSNorm 调整整体尺度，两个输入之间的比例能从结果里读出来。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/06-mini-gpt/docs/week10.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。这份练习需要 NumPy。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/06-mini-gpt\npython3 -m pip install -r requirements-gpt.txt\npython3 -m unittest discover -s tests -t . -v\npython3 examples/continue_gpt.py 10",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/06-mini-gpt"
    },
    "practice": "给 Mini GPT 换 RoPE 或 RMSNorm，并估算稠密/MoE 的激活参数与显存",
    "animation": null
  },
  "11": {
    "title": "拿到一堆文本，怎样准备训练数据？",
    "intro": "同一句「我想吃饭。」在文件里出现了两次。先处理重复内容，再分出用来训练和检查的数据，最后切成模型一次能读的长度。",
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
    "handoff": "第 10 周固定语料比较结构。这周继续用 Mini GPT，记录训练和验证各来自哪些文档，并用参与更新的 token 数记预算。",
    "online": {
      "title": "看看重复文档会不会进两个集合",
      "task": "验证集用来检查模型面对新文档的表现。先看看同一句话能不能同时落到训练和验证两边。先核对训练和验证的交集。把 deduplicate 从 True 改成 False，看看同一句话会不会同时出现在两边。",
      "code": "deduplicate = True\nraw_docs = [\" 我想吃饭。 \", \"我想学习。\", \"\", \"我想吃饭。\"]\ndocs = [text.strip() for text in raw_docs if text.strip()]\nif deduplicate:\n    docs = list(dict.fromkeys(docs))\n\ntraining, validation = docs[:-1], docs[-1:]\noverlap = sorted(set(training) & set(validation))\n\nprint(\"训练：\", training)\nprint(\"验证：\", validation)\nprint(\"两边都有的文档：\", overlap)"
    },
    "extraChecks": [
      {
        "question": "为什么相同的一句话恰好会跑到两个集合里？",
        "answer": "清掉空行并去掉首尾空格后，「我想吃饭。」在第一条和最后一条各有一份。按最后一条切出验证集时，其中一份进训练，另一份进验证。去重让它只保留一次，然后再分集合，验证才在检查别的文档。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/06-mini-gpt/docs/week11.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。这份练习需要 NumPy。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/06-mini-gpt\npython3 -m pip install -r requirements-gpt.txt\npython3 -m unittest discover -s tests -t . -v\npython3 examples/continue_gpt.py 11",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/06-mini-gpt"
    },
    "practice": "复用 Mini GPT 搭数据管线与监控，记录训练预算",
    "animation": null
  },
  "12": {
    "title": "怎样只改一点参数来微调模型？",
    "intro": "手算一张很小的表，看看两个小矩阵怎样合起来表示一次改动。这是 LoRA 用较少参数调模型的思路。",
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
    "handoff": "第 11 周跑通从语料更新模型的流程。拿到一个已经训练好的基座后，可以用较少参数适配新任务，这周用小矩阵把更新的形状和数量算清楚。",
    "online": {
      "title": "数一数 LoRA 要训练多少参数",
      "task": "想微调时，可以把一张大的更新表拆成两张小表相乘。这个 LoRA 算例用 rank 决定两张小表中间有几项要配对。先看一个 4×6 权重用秩 1 更新时需要多少个参数。把 rank 从 1 改成 2，对照训练参数和更新矩阵第二行。",
      "code": "rank = 1\nrows, columns = 4, 6\n\n# 分别构造 rank×6 的 A 和 4×rank 的 B。\na = [[int(k == j) for j in range(columns)] for k in range(rank)]\nb = [[i + 1 if k == 0 else int(i == k) for k in range(rank)] for i in range(rows)]\nupdate = [\n    [sum(b[i][k] * a[k][j] for k in range(rank)) for j in range(columns)]\n    for i in range(rows)\n]\n\nprint(\"全量训练参数：\", rows * columns)\nprint(\"LoRA 训练参数：\", rank * (rows + columns))\nprint(\"更新矩阵第二行：\", update[1])"
    },
    "extraChecks": [
      {
        "question": "秩从 1 改到 2，为什么可训练参数是 20？第二行多出的 1 来自哪？",
        "answer": "A 从 1×6 变成 2×6，B 从 4×1 变成 4×2，因此参数数目是 12+8=20。第二个中间位置还给更新矩阵的第二行、第二列带来一项 1，所以第二行从 [2, 0, …] 变成 [2, 1, …]。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/07-mini-llm-lab/docs/week12.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。这份练习需要 NumPy。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/07-mini-llm-lab\npython3 -m pip install -r ../06-mini-gpt/requirements-gpt.txt\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 12",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/07-mini-llm-lab"
    },
    "practice": "手算 LoRA 的形状和参数量，对照冻结全精度/NF4 基座的 LoRA",
    "animation": null
  },
  "13": {
    "title": "两条回答都说得通，模型怎么学会挑选？",
    "intro": "拿两条针对同一问题的回答做比较。人先选更合适的一条，再用 DPO 把这种偏好变成一次训练。",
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
    "handoff": "第 12 周用 LoRA 决定哪些参数可以更新。这周把焦点移到训练信号，用同一提示词下的两条回答表示偏好。",
    "online": {
      "title": "算一次偏好训练的损失",
      "task": "给同一个问题准备两条答复，先标出人选中的那条。DPO 用一份固定模型作对照，衡量正在训练的模型对这条好答复的偏好。先让训练策略和参考策略对两条回答同样偏好。把 policy_gap 从 0.3 改成 1.3，看训练策略多偏好好答案时，DPO 损失怎样变。",
      "code": "from math import exp, log1p\n\n# gap 是好答案与较差答案的对数概率之差。\npolicy_gap = 0.3\nreference_gap = 0.3\nbeta = 1.0\n\nmargin = beta * (policy_gap - reference_gap)\nloss = max(0, -margin) + log1p(exp(-abs(margin)))\n\nprint(f\"相对参考的偏好间隔：{margin:.2f}\")\nprint(f\"DPO 损失：{loss:.6f}\")"
    },
    "extraChecks": [
      {
        "question": "为什么偏好间隔增加后，DPO 损失由约 0.693 降到 0.313？",
        "answer": "两套策略的对数概率差起初都是 0.3，所以相对偏好间隔为 0。训练策略的差提高到 1.3 后，相对间隔变成 1，好答案获得更强的相对偏好。这一对训练样本更符合目标，所以它的损失更小。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/07-mini-llm-lab/docs/week13.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。这份练习需要 NumPy。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/07-mini-llm-lab\npython3 -m pip install -r ../06-mini-gpt/requirements-gpt.txt\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 13",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/07-mini-llm-lab"
    },
    "practice": "实现简化 DPO，计算 GRPO 的组内相对优势",
    "animation": null
  },
  "14": {
    "title": "怎样让一个模型文件更小？",
    "intro": "把几个小数放到最近的刻度上，只记下刻度编号，再试着读回近似值。这个过程叫量化。",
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
    "handoff": "第 13 周通过偏好损失改变回答的排序。进入部署后要看一份已训练权重怎样保存，这周拿第 9 周的 Mini GPT 逐项核对量化误差和输出变化。",
    "online": {
      "title": "把两个 NF4 编号装进一个字节",
      "task": "把 NF4 想成一张有 16 格的刻度表。先把权重按共同尺度缩小，找到最近的刻度。每个编号占四位，两个正好装进一个字节。先核对 2 和 0 的四位编号，再把 weights 里的第一个数从 2 改成 4，看看打包的字节和读回的权重怎样变。",
      "code": "weights = [2, 0]\nscale = 4\n# NF4 的 16 个归一化刻度，取六位小数。\ncodebook = [\n    -1.0, -0.696193, -0.525073, -0.394917, -0.284441, -0.184773, -0.091050, 0.0,\n    0.079580, 0.160930, 0.246112, 0.337915, 0.440710, 0.562617, 0.722957, 1.0,\n]\n\nindices = [min(range(16), key=lambda i: abs(value / scale - codebook[i])) for value in weights]\npacked = indices[0] | (indices[1] \u003c\u003c 4)\nunpacked = [packed & 15, packed >> 4]\n\nprint(\"四位编号：\", [f\"{i:04b}\" for i in unpacked])\nprint(f\"打包后的字节：{packed:08b}\")\nprint(\"读回权重：\", [round(scale * codebook[i], 3) for i in unpacked])"
    },
    "extraChecks": [
      {
        "question": "为什么第一个权重 2 读回来只有约 1.763？这个字节又是怎么来的？",
        "answer": "2 除以 4 得到 0.5，最近的 NF4 刻度编号为 12，约为 0.440710。读回时乘上尺度 4 得到约 1.763。另一个权重 0 对应编号 7，装入字节的高四位，编号 12 放在低四位，合起来就是 01111100。将 2 改成 4 后，归一化值是 1，表里有对应刻度，所以读回 4。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/07-mini-llm-lab/docs/week14.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。这份练习需要 NumPy。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/07-mini-llm-lab\npython3 -m pip install -r ../06-mini-gpt/requirements-gpt.txt\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 14",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/07-mini-llm-lab"
    },
    "practice": "保存和加载 4 位 Mini GPT，对照 CPU 输出、延迟、并发和吞吐",
    "animation": {
      "path": "anim/quantization.html",
      "title": "什么是模型量化"
    }
  },
  "15": {
    "title": "逐字生成时，哪些计算可以省下来？",
    "intro": "写下一个字时，前面已经看到的字还在。把前面算过的中间结果保存起来，就能减少重复计算。",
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
    "handoff": "第 14 周压缩的是权重文件。生成时还会占用一份随前缀增长的 K/V 缓存，这周分开计算它的容量和省下的重复计算。",
    "online": {
      "title": "数一数缓存少做了多少次 K/V 投影",
      "task": "第 6 周用 K 给位置打分，用 V 取回内容。生成新字时，把前面已经算过的 K 和 V 留着，下一步就能直接拿来用。先看两种做法用了多少次投影。把 continuation 从「吃饭」改成「吃饭了」，对照多生成一个字时的次数。",
      "code": "prefix = \"我想\"\ncontinuation = \"吃饭\"\ntokens = prefix + continuation\n\n# 用一对可重复计算的数代指一个位置的 K 和 V。\ndef project(char):\n    number = ord(char)\n    return (number, number * 2)\n\ncache = []\nfull_count = 0\nfor size in range(len(prefix), len(tokens) + 1):\n    full = [project(char) for char in tokens[:size]]\n    full_count += len(full)\n    cache.extend(project(char) for char in tokens[len(cache):size])\n    assert cache == full\n\nprint(\"每次重算的投影次数：\", full_count)\nprint(\"使用缓存的投影次数：\", len(cache))"
    },
    "extraChecks": [
      {
        "question": "多接一个「了」，为什么两种做法分别多了 5 次和 1 次投影？",
        "answer": "此时前缀长度从 4 变成 5，重算会为整段再做 5 次，缓存只补新位置的 1 次。因此总次数分别从 9 增到 14、从 4 增到 5。新位置做注意力时仍会用到前面的 K/V。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/07-mini-llm-lab/docs/week15.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。这份练习需要 NumPy。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/07-mini-llm-lab\npython3 -m pip install -r ../06-mini-gpt/requirements-gpt.txt\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 15",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/07-mini-llm-lab"
    },
    "practice": "复跑 KV Cache 和连续批调度，并解读公开 GPU 记录",
    "animation": null
  },
  "16": {
    "title": "怎样边生成边显示回答？",
    "intro": "收到一段内容就显示一段，让读者早点看到回答。再做两个试验，看看开始发送前和开始发送后，遇到错误该怎样处理。",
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
    "handoff": "第 15 周量了模型多久出第一个字符。这周把生成接到 HTTP 接口，再检查第一段何时到达、连接失败时客户端已经看到了什么。",
    "online": {
      "title": "看看哪种流式超时可以重试",
      "task": "流式返回是一段一段给读者看。第一段文字有没有送出，会影响超时后的处理。默认第一段文字发出前就超时。把 timeout_at 从 before_text 改成 after_text，观察文字发出后，程序以什么事件结束。",
      "code": "timeout_at = \"before_text\"\n\n# 模拟一次请求最多尝试两遍，观察发送给读者的事件。\nfor attempt in (1, 2):\n    if attempt == 1 and timeout_at == \"before_text\":\n        print(\"首段文字发出前超时，准备重试。\")\n        continue\n\n    print(f\"第 {attempt} 次尝试发出 text：退款已受理。\")\n    if attempt == 1 and timeout_at == \"after_text\":\n        print(\"结束事件：error\")\n    else:\n        print(\"结束事件：done\")\n    break"
    },
    "extraChecks": [
      {
        "question": "为什么超时从发文字前移到发文字后，结束事件就不同了？",
        "answer": "第一次在发任何文字之前超时，第二次尝试可以从头发一份完整答复，最后以 done 结束。已经发出首段文字时，读者已经看到了那段，程序保留它，再用 error 交代这次流为什么停下。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/08-llm-serving/docs/week16.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/08-llm-serving\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 16",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/08-llm-serving"
    },
    "practice": "实现假模型、本地词表和 HTTP 上游的流式接口",
    "animation": null
  },
  "17": {
    "title": "程序看得懂 JSON，为什么还会用错？",
    "intro": "看看一个工单分类的例子。字符串「false」和布尔值 false 看着相似，下游程序却可能把它们当成两回事。",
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
    "handoff": "第 16 周通过流式事件接到模型内容。整条消息交给程序之前，还要检查字段、类型和允许取值，这周用一条工单复现这个边界。",
    "online": {
      "title": "分清 JSON 字符串和布尔值",
      "task": "JSON 能读成功，只说明写法能被解析。还要按程序的约定核对字段类型。先看带引号的 false 能不能通过字段检查。再去掉 false 两边的引号，保留整段 JSON 外面的单引号，运行对照。",
      "code": "import json\n\nreply = '{\"needs_human\": \"false\"}'\ndata = json.loads(reply)\nvalue = data.get(\"needs_human\")\n\nprint(\"JSON 能解析。\")\nif type(value) is bool:\n    print(\"字段检查通过，是否转人工：\", \"是\" if value else \"否\")\nelse:\n    print(\"字段检查未通过，needs_human 应是布尔值。\")\n    print(\"实际类型：\", type(value).__name__)"
    },
    "extraChecks": [
      {
        "question": "为什么两段 JSON 都能解析，只有去掉引号的版本通过字段检查？",
        "answer": "JSON 里的引号把 false 变成了四个字符的文字，Python 读到的是字符串。去掉引号后，JSON 解析器会把 false 读成 Python 的布尔值 False，才能按约定判断是否转人工。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/08-llm-serving/docs/week17.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/08-llm-serving\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 17",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/08-llm-serving"
    },
    "practice": "给服务加输出校验、降级与后端差异测试",
    "animation": null
  },
  "18": {
    "title": "怎样让 AI 先查资料再回答？",
    "intro": "先用两个小箭头理解怎样比较资料和问题的方向。再看选中的资料怎样交给模型，让它回答时附上出处。",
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
    "handoff": "第 17 周验证回复能否交给程序处理。这周继续追问回复依据哪份资料，让每个事实都能回到检索到的证据。",
    "online": {
      "title": "换一种打分方式，看看先查到哪条资料",
      "task": "第 6 周用点积给文字位置打分。这里给资料打分，点积同时受方向和长度影响，余弦会把长度的影响除掉。用课件的两个向量先按点积排一次。把 metric 从 dot 改成 cosine，观察去掉向量长度影响后，哪条资料会被用作证据。",
      "code": "from math import hypot\n\nmetric = \"dot\"\nquery = (1, 0)\ndocuments = {\"D2\": (\"退款申请\", (4, 3)), \"D1\": (\"退款到账\", (2, 0))}\n\nscores = {}\nfor doc_id, (_, vector) in documents.items():\n    dot = sum(a * b for a, b in zip(query, vector))\n    scores[doc_id] = dot if metric == \"dot\" else dot / (hypot(*query) * hypot(*vector))\n\nwinner = max(scores, key=scores.get)\nprint(\"打分：\", scores)\nprint(\"选出的证据：\", winner, documents[winner][0])"
    },
    "extraChecks": [
      {
        "question": "为什么点积让 D2 排第一，换成余弦就选中了 D1？",
        "answer": "问题向量是 (1, 0)，D2 和 D1 在水平方向的分量是 4 和 2，点积给 D2 更高的分。除以长度后，D2 是 4/5=0.8，D1 是 2/2=1。D1 和问题方向完全一致，因此成为选出的证据。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/09-enterprise-rag/docs/week18.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/09-enterprise-rag\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 18",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/09-enterprise-rag"
    },
    "practice": "用二维向量比较原始点积和余弦排序，再构建基础 RAG",
    "animation": null
  },
  "19": {
    "title": "怎样知道查到的是有用的资料？",
    "intro": "用一组带答案的问题，检查相关资料排在第几位。换一种排序方式后，用同一组问题再查一次。",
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
    "handoff": "第 18 周能把退款问题连到引用文档。这周冻结查询和相关资料编号，逐题观察同一批候选经重排后是否更靠前。",
    "online": {
      "title": "固定正确资料，再比较重排效果",
      "task": "上周按分数挑出资料。这周先标出哪条资料确实回答了问题，再用同一份题目检查它在两次排序里排第几。先看看只数词时，第一条是不是标好的 D1。把 rerank 从 False 改成 True，用同一道问题再比一次。",
      "code": "rerank = False\nkeywords = (\"退款\", \"到账\")\ndocuments = [(\"D1\", \"退款到账要多久\"), (\"D2\", \"退款申请、退款进度、确认到账\")]\nexpected = {\"D1\"}\n\nranked = sorted(documents, key=lambda doc: sum(doc[1].count(word) for word in keywords), reverse=True)\nif rerank:\n    ranked.sort(key=lambda doc: \"退款到账\" in doc[1], reverse=True)\n\nfirst = {ranked[0][0]}\nrecall = len(first & expected) / len(expected)\nprint(\"第一条资料：\", ranked[0][0], ranked[0][1])\nprint(f\"本题 Recall@1：{recall:.0f}\")"
    },
    "extraChecks": [
      {
        "question": "重排为什么把 Recall@1 从 0 提高到了 1？",
        "answer": "按词数打分时，D2 的「退款」出现多次，排到了首位。重排优先找包含连续词组「退款到账」的标题，把已标为相关的 D1 移到了首位。这道题只有一条相关资料，所以第一位命中时 Recall@1 是 1。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/09-enterprise-rag/docs/week19.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/09-enterprise-rag\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 19",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/09-enterprise-rag"
    },
    "practice": "构建检索评测集",
    "animation": null
  },
  "20": {
    "title": "AI 想用工具时，谁来决定能不能用？",
    "intro": "让模型提议一个动作。程序检查工具、参数和剩余预算，允许后才执行，再把结果送回对话。",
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
    "handoff": "第 19 周把检索做成了有输入和排名结果的步骤。这周把查资料包进一次工具调用，再看模型收到结果后决定继续还是结束。",
    "online": {
      "title": "让程序核对模型提议的工具",
      "task": "模型提出想做的事，运行时负责查登记表和调用工具。工具的返回再作为模型可用的观察。先让模型提出 lookup，看看程序读回了什么。把 proposed_tool 改成 modify，观察哪一步停下，以及工具调用次数。",
      "code": "proposed_tool = \"lookup\"\ndoc_id = \"D1\"\ndocuments = {\"D1\": \"退款需要订单号。\"}\ntools = {\"lookup\": documents.get}\n\nprint(\"模型提议：\", proposed_tool)\nif proposed_tool in tools:\n    observation = tools[proposed_tool](doc_id)\n    print(\"工具读回：\", observation)\n    print(\"状态：finished，调用 1 次\")\nelse:\n    print(\"状态：blocked，调用 0 次\")"
    },
    "extraChecks": [
      {
        "question": "为什么换成 modify 后，工具调用次数是 0？",
        "answer": "运行时只登记了 lookup，所以收到该提议时会读出 D1，再把返回文字交回流程。改成 modify 后，登记表里找不到这个动作，流程停在调用前，状态就是 blocked。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/10-mini-agent-runtime/docs/week20.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/10-mini-agent-runtime\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 20",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/10-mini-agent-runtime"
    },
    "practice": "实现 Mini Agent Loop + 5 条回归用例",
    "animation": null
  },
  "21": {
    "title": "同一个工具，谁可以调用？",
    "intro": "拿两个角色和一个工具做练习。打开工具前，程序要核对角色、输入和剩余预算。",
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
    "handoff": "第 20 周让运行时先审查模型的提议，再执行工具。这周把审查单独落到注册表，规定谁能用、填什么参数、还剩多少预算。",
    "online": {
      "title": "同一个工具，换个角色再试一次",
      "task": "确定工具已经登记后，还要查使用者的角色、填的参数和剩余预算。这三项通过后才调用。先以 reader 身份运行。把 role 改成 guest，对照工具是否被调用，预算用了多少。",
      "code": "role = \"reader\"\ndoc_id = \"D1\"\nbudget = 4\ntool = {\"roles\": {\"reader\"}, \"cost\": 4}\nspent = 0\nnotes = {\"D1\": \"退款需要订单号。\"}\n\nif role not in tool[\"roles\"]:\n    print(\"拒绝调用：这个角色不能使用 lookup。\")\nelif not isinstance(doc_id, str):\n    print(\"拒绝调用：doc_id 应是字符串。\")\nelif budget \u003c tool[\"cost\"]:\n    print(\"拒绝调用：预算不足。\")\nelse:\n    spent = tool[\"cost\"]\n    print(\"调用通过：读取内置资料\", notes.get(doc_id, \"找不到这条资料。\"))\n\nprint(f\"已用预算：{spent} / {budget}\")"
    },
    "extraChecks": [
      {
        "question": "为什么换成 guest 后，预算也回到了 0？",
        "answer": "预算在通过角色、参数和额度检查后才扣。reader 通过三项检查，读取资料并记账 4。guest 在角色检查就被拒绝，因此调用数和已用预算都为 0。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/10-mini-agent-runtime/docs/week21.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/10-mini-agent-runtime\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 21",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/10-mini-agent-runtime"
    },
    "practice": "实现 Tool Registry",
    "animation": null
  },
  "22": {
    "title": "程序怎样查到现在有哪些工具？",
    "intro": "让客户端先向另一边询问工具列表，再读取每个工具需要的参数并发出调用。这节课用 MCP 把这些步骤串起来。",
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
    "handoff": "第 21 周在同一个程序内登记工具。这周把调用放到两个进程之间，从双方怎样约定名字、参数与结果来理解 MCP。",
    "online": {
      "title": "看工具发现和调用怎样配对",
      "task": "客户端先看工具清单，再带着工具名和参数发请求。一次响应要能对应回发出的那次请求。代码用内置字典演示一次 MCP 工具调用。把 doc_id 的值从字符串 D1 改成数字 42，看看错误码和响应 ID。",
      "code": "doc_id = \"D1\"\ndocuments = {\"D1\": \"退款需要订单号。\"}\nlisted_tools = [{\"name\": \"lookup\", \"inputSchema\": {\n    \"type\": \"object\", \"properties\": {\"doc_id\": {\"type\": \"string\"}},\n    \"required\": [\"doc_id\"],\n}}]\nrequest = {\"jsonrpc\": \"2.0\", \"id\": 4, \"method\": \"tools/call\",\n           \"params\": {\"name\": \"lookup\", \"arguments\": {\"doc_id\": doc_id}}}\n\nresponse = {\"jsonrpc\": \"2.0\", \"id\": request[\"id\"]}\nrequested_id = request[\"params\"][\"arguments\"][\"doc_id\"]\nif isinstance(requested_id, str):\n    text = documents.get(requested_id, \"找不到这条资料。\")\n    response[\"result\"] = {\"content\": [{\"type\": \"text\", \"text\": text}]}\nelse:\n    response[\"error\"] = {\"code\": -32602, \"message\": \"doc_id 应是字符串。\"}\n\nprint(\"tools/list 发现：\", listed_tools[0][\"name\"])\nprint(\"tools/call 响应：\", response)"
    },
    "extraChecks": [
      {
        "question": "为什么参数报错时也要返回 id 4？",
        "answer": "同一个客户端可以发出多条请求。响应里的 id 让它知道成功内容或错误属于哪一次。这次请求的 id 是 4，改成数字 42 只是让 doc_id 的类型检查失败，错误码 −32602 告诉客户端该修正参数。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/10-mini-agent-runtime/docs/week22.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/10-mini-agent-runtime\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 22",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/10-mini-agent-runtime"
    },
    "practice": "写最小 MCP server 与 client",
    "animation": null
  },
  "23": {
    "title": "怎样让 AI 从仓库里找到问题的原因？",
    "intro": "用一次搜索结果显示错误的例子。让助手阅读有关文件、找出触发条件，再给一个能用测试检查的修改建议。",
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
    "handoff": "第 22 周的客户端发现工具后拿到了资料。这周让助手用只读方式查仓库文件，并在答案里标出证据位置和建议改动。",
    "online": {
      "title": "用一个零结果测试定位显示错误",
      "task": "排查代码问题时，先收集一个能稳定复现的输入，再找到把它变成错误输出的那一行。先找出哪个输入失败。读显示计数的那一行，把 max(1, count) 改成 max(0, count)，再看零和正数用例。",
      "code": "# 假设这段函数是仓库中负责显示结果条数的代码。\ndef display_count(count):\n    return max(1, count)\n\nfor count, expected in [(0, 0), (4, 4)]:\n    actual = display_count(count)\n    result = \"通过\" if actual == expected else \"失败\"\n    print(f\"输入 {count}，实际显示 {actual}，期望 {expected}。{result}\")"
    },
    "extraChecks": [
      {
        "question": "哪两组测试能证明这次改动确实解决了问题？",
        "answer": "输入 0 时，max(1, 0) 强制把结果抬到了 1，复现了错误。改成 max(0, count) 后，0 显示成了 0。再跑输入 4，确认常见的正数仍能正确显示。这两个结果一起支持修法。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/11-coding-agent/docs/week23.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/11-coding-agent\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 23",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/11-coding-agent"
    },
    "practice": "构建只读仓库问答 Agent",
    "animation": null
  },
  "24": {
    "title": "怎样把程序的操作限制在工作区？",
    "intro": "以写一份报告为例，把允许的动作、目录和最长执行时间写清楚，再用测试检查执行器会不会越过边界。",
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
    "handoff": "第 23 周停在读文件和提出 diff。这周继续走到受控执行，逐项核对允许的命令、工作目录和等待上限。",
    "online": {
      "title": "先检查动作和文件是否在许可范围内",
      "task": "请求中的动作名和目标文件是两件要分别检查的事。程序通过预检后才会考虑执行。这段代码只做执行前的检查。先运行，再把 target 改成 /shared/report.txt，对照两个报告位置的判定。",
      "code": "from pathlib import PurePosixPath\nfrom posixpath import normpath\n\naction = \"write-report\"\ntarget = \"/workspace/report.txt\"\nworkspace = PurePosixPath(\"/workspace\")\npath = PurePosixPath(normpath(target))\nregistered = {\"write-report\"}\n\nif action not in registered:\n    print(\"拒绝：动作未经登记。\")\nelif not path.is_relative_to(workspace):\n    print(\"拒绝：目标不在工作区。\")\nelse:\n    print(\"预检通过：\", path)"
    },
    "extraChecks": [
      {
        "question": "动作名都合法，为什么两次运行的预检结果却不同？",
        "answer": "write-report 在登记表里。第二次改动的是目标位置，/shared/report.txt 不属于 /workspace，所以路径检查拦下了它。这个算例检查的是路径和动作，实际系统会在隔离环境里落实文件访问范围。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/11-coding-agent/docs/week24.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/11-coding-agent\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 24",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/11-coding-agent"
    },
    "practice": "实现受控命令执行",
    "animation": null
  },
  "25": {
    "title": "同一个模型，换一套运行规则会怎样？",
    "intro": "保留同一个模型、预算和测试题。只改变输入出错后的处理方式，再比较能完成多少题。",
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
    "handoff": "第 24 周把执行失败按原因分清了。这周让同一个模型走两套处理规则，观察格式错误能否修复，以及权限和预算用例是否仍符合预期。",
    "online": {
      "title": "同一组模型回复，换一条纠错规则",
      "task": "运行规则决定怎样处理一条字段写错的回答。这里给两次尝试放入相同的预设回复，方便比较规则。先运行，看看字段写错时程序停在哪。把 retry_on_invalid 从 False 改成 True，再用同一组预设回复对照两条规则。",
      "code": "retry_on_invalid = False\nresponses = [{\"id\": \"D1\"}, {\"doc_id\": \"D1\"}]\nchosen = responses[0]\nattempts = 1\n\nif not isinstance(chosen.get(\"doc_id\"), str) and retry_on_invalid:\n    print(\"把缺少 doc_id 的反馈发回模型。\")\n    chosen = responses[1]\n    attempts += 1\n\nvalid = isinstance(chosen.get(\"doc_id\"), str)\nprint(\"结束状态：\", \"finished\" if valid else \"invalid\")\nprint(\"使用的回复数：\", attempts)"
    },
    "extraChecks": [
      {
        "question": "开启纠错规则后，为什么输出从 invalid 变成 finished？",
        "answer": "第一条回复写了 id，校验要找的是 doc_id，因而没有通过。允许一次纠错时，程序把这个问题反馈给模型，再检查预设的第二条回复。第二条带有合法的 doc_id，流程才完成。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/11-coding-agent/docs/week25.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/11-coding-agent\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 25",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/11-coding-agent"
    },
    "practice": "同一模型换两套 Harness 对照",
    "animation": null
  },
  "26": {
    "title": "哪些任务要排队，哪些可以一起做？",
    "intro": "有两件事要等上一步，有两件事会同时改同一份资料。把这些关系排清楚，再试试中途失败后怎么接着做。",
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
    "handoff": "第 25 周比较的是一次模型任务的执行规则。接下来把一次交付拆成多个任务，要同时考虑依赖顺序、共享资源和从哪里恢复。",
    "online": {
      "title": "排一轮能并行做的任务",
      "task": "可以一起开始的任务，需要各自等到输入准备好，也要避免同时写同一个输出。先看哪些任务能一起开始。把 index_file 从 index.json 改成 lookup.json，观察写入冲突消失后，校验为什么还得等。",
      "code": "index_file = \"index.json\"\njobs = [\n    (\"数据\", \"index.json\", set()),\n    (\"索引\", index_file, set()),\n    (\"说明\", \"brief.json\", set()),\n    (\"校验\", \"report.json\", {\"数据\", \"索引\", \"说明\"}),\n]\ncompleted = set()\nreserved = set()\nbatch = []\n\nfor name, output_file, deps in jobs:\n    if not deps \u003c= completed:\n        print(name, \"等待依赖完成\")\n    elif output_file in reserved:\n        print(name, \"等待相同输出文件空闲\")\n    else:\n        batch.append(name)\n        reserved.add(output_file)\n\nprint(\"这一轮能并行：\", batch)"
    },
    "extraChecks": [
      {
        "question": "为什么索引能并行了，校验却还是要等？",
        "answer": "默认索引和数据都要写 index.json，所以只能安排一个。改了索引文件名后，它们可以并行。校验还需要数据、索引和说明三项结果都完成。第一轮安排任务开始时，这三份结果还在生成。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/14-mini-software-factory/docs/week26.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/14-mini-software-factory\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 26",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/14-mini-software-factory"
    },
    "practice": "实现任务编排器",
    "animation": null
  },
  "27": {
    "title": "五条测试通过四条，说明了什么？",
    "intro": "试着只改一条测试结果，看通过率会变化多少。比较两版程序时，一起看测试总数和每条用例的变化。",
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
    "handoff": "第 26 周用检查点让失败后的执行可重复。这周回到第 20、25 周的回归用例，给两版同一批输入，从逐条结果里找变化。",
    "online": {
      "title": "多通过一条时，先看总共有几条",
      "task": "通过率把通过数除以测试总数。同样多通过一条，在不同大小的测试集里代表不同幅度。先运行，看看 5 条用例多通过一条时，通过率变化多大。把 total 从 5 改成 100，再比较增加了多少个百分点。",
      "code": "total = 5\nbefore = [True] * (total - 1) + [False]\nafter = before.copy()\nafter[-1] = True\n\nold_count, new_count = sum(before), sum(after)\ndelta = (new_count - old_count) * 100 / total\n\nprint(f\"改动前：{old_count}/{total}，{old_count / total:.0%}\")\nprint(f\"改动后：{new_count}/{total}，{new_count / total:.0%}\")\nprint(f\"变化：{delta:g} 个百分点\")"
    },
    "extraChecks": [
      {
        "question": "多通过同样一条，为什么结果是 20 个百分点和 1 个百分点？",
        "answer": "用例总数固定时，通过率的增量是 1 除以总数。5 条里多通过一条是 1/5，也就是 20 个百分点。100 条里同样一条只占 1/100，也就是 1 个百分点。报告变化时把总数和具体用例一起列出来。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/12-agent-evaluation/docs/week27.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/12-agent-evaluation\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 27",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/12-agent-evaluation"
    },
    "practice": "扩充 W20 回归集，固定模型、硬件和预算，用同一批用例对照改动前后的结果",
    "animation": null
  },
  "28": {
    "title": "怎样检查模型的回答和操作是否可靠？",
    "intro": "先给答案定个能核对的评分标准，再用内置样例检查系统会不会按规则处理输入和工具。",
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
    "handoff": "第 27 周用成对用例找出哪一步改善。这周给评估加入授权读取、拒绝越界和评分偏差的对照，检查预期与实际证据是否一致。",
    "online": {
      "title": "给回答做事实与出处两项检查",
      "task": "用两项可以核对的标准来检查一条答复。先和一条预期答复对照，再检查它引用的资料是否在清单里。先运行一条带正常出处的答复。把 source 从 D1 改成 D0，看看答复文字相同时，哪一项检查会失败。",
      "code": "source = \"D1\"\nanswer = {\"text\": \"退款需要订单号。\", \"source\": source}\nexpected_text = \"退款需要订单号。\"\napproved_sources = {\"D1\"}\n\nchecks = {\n    \"答复与预期相符\": answer[\"text\"] == expected_text,\n    \"引用可查资料\": answer[\"source\"] in approved_sources,\n}\nfor name, passed in checks.items():\n    print(f\"{name}：\" + (\"通过\" if passed else \"未通过\"))\n\nprint(\"答复检查：\", \"通过\" if all(checks.values()) else \"需要复核\")"
    },
    "extraChecks": [
      {
        "question": "答复文字一样，为什么换成 D0 就要复核？",
        "answer": "答复和本例的预期文字一样，所以第一项通过。第二项要求答复指向一条可核对的资料，这份练习的清单只列出 D1。D0 没有对应的来源记录，因此材料还需要复核。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/12-agent-evaluation/docs/week28.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/12-agent-evaluation\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 28",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/12-agent-evaluation"
    },
    "practice": "模型评估；Agent 红队：工具注入、越权与数据外泄（仅限自有系统）",
    "animation": null
  },
  "29": {
    "title": "模型服务断开后，程序怎么接着做？",
    "intro": "模拟上游模型第一次调用超时。看程序怎样按规则换一条路返回答复，同时记下请求和花费。",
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
    "handoff": "第 28 周把正常请求和越界请求放在一起测。这周再加入上游超时，用请求 ID 连起入口判断、降级路线和费用。",
    "online": {
      "title": "让接下来的请求避开超时的主模型",
      "task": "一次上游超时可能影响后面的请求。短时间走备用路线，可以先把答复送回去，并给每笔请求记账。先模拟主模型第一次超时，观察两笔请求走哪条路线。把 first_timeout 从 True 改成 False，比较主模型尝试次数和费用记录。",
      "code": "first_timeout = True\nbudget = 6\nspent = 0\nprimary_calls = 0\nprotected = False\n\nfor request_id in (\"r1\", \"r2\"):\n    timeout = not protected and first_timeout and request_id == \"r1\"\n    if protected:\n        route, cost = \"备用模型（保护窗口）\", 1\n    elif timeout:\n        route, cost = \"备用模型（主模型超时）\", 3\n    else:\n        route, cost = \"主模型\", 2\n\n    if spent + cost > budget:\n        print(request_id, \"预算不足\")\n        continue\n    if not protected:\n        primary_calls += 1\n    protected = protected or timeout\n    spent += cost\n    print(f\"{request_id} 走{route}，费用 {cost}，累计 {spent}/{budget}\")\n\nprint(\"主模型尝试次数：\", primary_calls)"
    },
    "extraChecks": [
      {
        "question": "为什么第二笔请求用了保护窗口，而且只记 1 分？",
        "answer": "第一笔先尝试主模型，超时后还用备用模型完成，所以记 2+1=3 分，并打开保护窗口。第二笔到来时，程序直接叫备用模型，所以只记这一次的 1 分。日志能让读者看出哪些费用来自超时的尝试。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/13-production-ai/docs/week29.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/13-production-ai\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 29",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/13-production-ai"
    },
    "practice": "为项目加入监控、限额、部署边界与上游算力不可用降级",
    "animation": null
  },
  "30": {
    "title": "从一个需求到一次完整交付",
    "intro": "动手交付一条带出处的退款帮助词条。把预算、内容检查和最终结果连起来，再试一次检查失败后的恢复。",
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
    "handoff": "第 29 周把请求限额和故障回退具体化。这周把它们与第 26 周的任务图、证据核对和恢复合起来，真正产出一个通过门禁的文件。",
    "online": {
      "title": "补做一次复核，再看能不能交付",
      "task": "交付需要分别过预算和证据复核两关。预算决定用哪条路线，复核决定结果能否发出。先看预算 4 分时会选哪条路线，交付停在哪一步。把 reviewed 从 False 改成 True，检查最终记录的出处和费用。",
      "code": "budget = 4\nreviewed = False\nevidence = \"D1\"\nroutes = [(\"加速路线\", 7), (\"本地路线\", 2)]\nroute = next((option for option in routes if option[1] \u003c= budget), None)\n\nif route is None:\n    print(\"交付暂停：预算不足。\")\nelse:\n    name, cost = route\n    print(f\"选中{name}，费用 {cost}/{budget} 分。\")\n    if not evidence or not reviewed:\n        print(\"交付暂停：等待证据复核。\")\n    else:\n        print(f\"交付完成：退款帮助词条，出处 {evidence}，花费 {cost} 分。\")"
    },
    "extraChecks": [
      {
        "question": "为什么选中了本地路线，还得把 reviewed 改成 True 才会交付？",
        "answer": "预算 4 分可以负担本地路线的 2 分。程序接着检查证据 D1 是否经过复核。补上复核后，交付记录才连同出处和花费一起生成。这样读者可以顺着 D1 和费用记录回头核对。"
      }
    ],
    "lab": {
      "label": "练习说明 · GitHub",
      "preview": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/blob/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/14-mini-software-factory/docs/week30.md",
      "setup": "准备 Python 3.9 或更新版本。克隆 GitHub 仓库后，下面的命令从仓库根目录执行。",
      "command": "git checkout --detach 791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436\ncd labs/14-mini-software-factory\npython3 -m unittest discover -s tests -t . -v\npython3 examples/run.py 30",
      "code": "https://github.com/aigeekops/building-ai-systems-from-scratch-map/tree/791ba5bb0a0acb45e2d3c2ce93cfd51a2580e436/labs/14-mini-software-factory"
    },
    "practice": "端到端构建与演示，带预算上限与模型路由",
    "animation": null
  }
};
