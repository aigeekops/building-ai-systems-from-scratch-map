// 由 scripts/plan_sync.py 从课程运行记录生成，勿手改。
window.COURSE_RECORDINGS = {
  "1": [
    {
      "title": "课程运行记录",
      "file": "response_trace.json",
      "source": "units/00-prerequisites/01-python-starter/docs/reference/response_trace.json",
      "frames": [
        [
          "正常响应",
          "normal"
        ],
        [
          "响应为空",
          "empty"
        ],
        [
          "请求超时",
          "timeout"
        ]
      ],
      "data": {
        "normal": {
          "request": {
            "method": "POST",
            "path": "/v1/chat/completions",
            "body": {
              "model": "gpt-4o-mini",
              "messages": [
                {
                  "role": "user",
                  "content": "用一句话解释 GIL"
                }
              ],
              "temperature": 0.2
            }
          },
          "response": {
            "status": 200,
            "body": {
              "choices": [
                {
                  "message": {
                    "role": "assistant",
                    "content": "离线演示：GIL 是全局解释器锁。"
                  }
                }
              ]
            }
          },
          "content": "离线演示：GIL 是全局解释器锁。"
        },
        "empty": {
          "request": {
            "method": "POST",
            "path": "/v1/chat/completions",
            "body": {
              "model": "gpt-4o-mini",
              "messages": [
                {
                  "role": "user",
                  "content": "用一句话解释 GIL"
                }
              ],
              "temperature": 0.2
            }
          },
          "response": {
            "status": 200,
            "body": {
              "choices": []
            }
          },
          "error": {
            "type": "ValidationError",
            "fields": [
              {
                "loc": [
                  "choices"
                ],
                "type": "too_short",
                "context": {
                  "field_type": "List",
                  "min_length": 1,
                  "actual_length": 0
                }
              }
            ]
          }
        },
        "timeout": {
          "request": {
            "method": "POST",
            "path": "/v1/chat/completions",
            "body": {
              "model": "gpt-4o-mini",
              "messages": [
                {
                  "role": "user",
                  "content": "用一句话解释 GIL"
                }
              ],
              "temperature": 0.2
            }
          },
          "error": {
            "type": "TimeoutException",
            "message": "Connection timed out"
          }
        }
      },
      "excerpt": {
        "file": "src/ai_starter/client.py",
        "start": 22,
        "lines": [
          "request = ChatRequest(model=settings.llm_model, messages=messages)",
          "with httpx.Client(",
          "    base_url=settings.llm_base_url,",
          "    headers={\"Authorization\": f\"Bearer {settings.llm_api_key}\"},",
          "    timeout=settings.llm_timeout,",
          "    transport=transport,",
          ") as client:",
          "    response = client.post(\"/chat/completions\", json=request.model_dump())",
          "    response.raise_for_status()",
          "",
          "data = ChatResponse.model_validate(response.json())",
          "return data.choices[0].message.content"
        ]
      }
    }
  ],
  "5": [
    {
      "title": "课程运行记录",
      "file": "softmax.json",
      "source": "units/04-mini-mlp/docs/reference/softmax.json",
      "frames": [
        [
          "输入分数",
          "logits"
        ],
        [
          "直接指数是否有限",
          "naive_finite_by_row"
        ],
        [
          "稳定概率",
          "stable_probabilities"
        ],
        [
          "逐行求和",
          "stable_row_sums"
        ]
      ],
      "data": {
        "logits": [
          [
            1000.0,
            1001.0,
            1002.0
          ],
          [
            -1000.0,
            -999.0,
            -998.0
          ],
          [
            1.7976931348623157e+308,
            0.0,
            -1.7976931348623157e+308
          ]
        ],
        "naive_finite_by_row": [
          false,
          false,
          false
        ],
        "stable_probabilities": [
          [
            0.0900305732,
            0.2447284711,
            0.6652409558
          ],
          [
            0.0900305732,
            0.2447284711,
            0.6652409558
          ],
          [
            1.0,
            0.0,
            0.0
          ]
        ],
        "stable_row_sums": [
          1.0,
          1.0,
          1.0
        ]
      }
    }
  ],
  "6": [
    {
      "title": "课程运行记录",
      "file": "attention.json",
      "source": "units/05-mini-transformer/docs/reference/attention.json",
      "frames": [
        [
          "输入位置",
          "input_positions"
        ],
        [
          "单头注意力",
          "single_head"
        ],
        [
          "双头注意力",
          "two_heads"
        ]
      ],
      "data": {
        "input_positions": [
          "起始标记",
          "我"
        ],
        "single_head": {
          "shapes": {
            "Q": [
              2,
              2
            ],
            "K": [
              2,
              2
            ],
            "V": [
              2,
              2
            ],
            "A": [
              2,
              2
            ],
            "O": [
              2,
              2
            ]
          },
          "Q": [
            [
              1.0,
              0.0
            ],
            [
              1.0,
              1.0
            ]
          ],
          "K": [
            [
              1.0,
              0.0
            ],
            [
              0.0,
              2.0
            ]
          ],
          "V": [
            [
              1.0,
              0.0
            ],
            [
              0.0,
              1.0
            ]
          ],
          "raw_scores": [
            [
              1.0,
              0.0
            ],
            [
              1.0,
              2.0
            ]
          ],
          "weights": [
            [
              1.0,
              0.0
            ],
            [
              0.33023845,
              0.66976155
            ]
          ],
          "weights_without_causal_mask": [
            [
              0.66976155,
              0.33023845
            ],
            [
              0.33023845,
              0.66976155
            ]
          ],
          "output": [
            [
              1.0,
              0.0
            ],
            [
              0.33023845,
              0.66976155
            ]
          ]
        },
        "two_heads": {
          "shapes": {
            "X": [
              2,
              4
            ],
            "Q": [
              2,
              4
            ],
            "K": [
              2,
              4
            ],
            "V": [
              2,
              4
            ],
            "Q_heads": [
              2,
              2,
              2
            ],
            "K_heads": [
              2,
              2,
              2
            ],
            "V_heads": [
              2,
              2,
              2
            ],
            "A": [
              2,
              2,
              2
            ],
            "O_concat": [
              2,
              4
            ],
            "W_O": [
              4,
              4
            ],
            "O": [
              2,
              4
            ]
          },
          "raw_scores_by_head": [
            [
              [
                1.0,
                0.0
              ],
              [
                1.0,
                2.0
              ]
            ],
            [
              [
                2.0,
                1.0
              ],
              [
                2.0,
                1.0
              ]
            ]
          ],
          "weights_by_head": [
            [
              [
                1.0,
                0.0
              ],
              [
                0.33023845,
                0.66976155
              ]
            ],
            [
              [
                1.0,
                0.0
              ],
              [
                0.66976155,
                0.33023845
              ]
            ]
          ],
          "output_by_head": [
            [
              [
                1.0,
                0.0
              ],
              [
                0.33023845,
                0.66976155
              ]
            ],
            [
              [
                2.0,
                0.0
              ],
              [
                1.3395231,
                0.6604769
              ]
            ]
          ],
          "concatenated_output": [
            [
              1.0,
              0.0,
              2.0,
              0.0
            ],
            [
              0.33023845,
              0.66976155,
              1.3395231,
              0.6604769
            ]
          ],
          "output": [
            [
              3.0,
              0.0,
              2.0,
              0.0
            ],
            [
              1.66976155,
              1.33023845,
              1.3395231,
              0.6604769
            ]
          ]
        }
      }
    }
  ],
  "7": [
    {
      "title": "课程运行记录",
      "file": "decoder_block.json",
      "source": "units/05-mini-transformer/docs/reference/decoder_block.json",
      "frames": [
        [
          "计算布局",
          "layout"
        ],
        [
          "中间张量形状",
          "shapes"
        ],
        [
          "中间张量数值",
          "values"
        ]
      ],
      "data": {
        "positions": [
          "起始标记",
          "我"
        ],
        "layout": "Post-LN",
        "shapes": {
          "X": [
            2,
            4
          ],
          "Q": [
            2,
            4
          ],
          "K": [
            2,
            4
          ],
          "V": [
            2,
            4
          ],
          "Q_heads": [
            2,
            2,
            2
          ],
          "K_heads": [
            2,
            2,
            2
          ],
          "V_heads": [
            2,
            2,
            2
          ],
          "A": [
            2,
            2,
            2
          ],
          "O_concat": [
            2,
            4
          ],
          "O_attn": [
            2,
            4
          ],
          "R1": [
            2,
            4
          ],
          "H": [
            2,
            4
          ],
          "U": [
            2,
            8
          ],
          "G": [
            2,
            8
          ],
          "F": [
            2,
            4
          ],
          "R2": [
            2,
            4
          ],
          "Y": [
            2,
            4
          ]
        },
        "values": {
          "X": [
            [
              1.0,
              0.0,
              0.0,
              0.0
            ],
            [
              0.0,
              1.0,
              0.0,
              0.0
            ]
          ],
          "Q": [
            [
              1.0,
              0.0,
              1.0,
              0.0
            ],
            [
              1.0,
              1.0,
              1.0,
              0.0
            ]
          ],
          "K": [
            [
              1.0,
              0.0,
              2.0,
              0.0
            ],
            [
              0.0,
              2.0,
              1.0,
              0.0
            ]
          ],
          "V": [
            [
              1.0,
              0.0,
              2.0,
              0.0
            ],
            [
              0.0,
              1.0,
              0.0,
              2.0
            ]
          ],
          "Q_heads": [
            [
              [
                1.0,
                0.0
              ],
              [
                1.0,
                1.0
              ]
            ],
            [
              [
                1.0,
                0.0
              ],
              [
                1.0,
                0.0
              ]
            ]
          ],
          "K_heads": [
            [
              [
                1.0,
                0.0
              ],
              [
                0.0,
                2.0
              ]
            ],
            [
              [
                2.0,
                0.0
              ],
              [
                1.0,
                0.0
              ]
            ]
          ],
          "V_heads": [
            [
              [
                1.0,
                0.0
              ],
              [
                0.0,
                1.0
              ]
            ],
            [
              [
                2.0,
                0.0
              ],
              [
                0.0,
                2.0
              ]
            ]
          ],
          "A": [
            [
              [
                1.0,
                0.0
              ],
              [
                0.33023845,
                0.66976155
              ]
            ],
            [
              [
                1.0,
                0.0
              ],
              [
                0.66976155,
                0.33023845
              ]
            ]
          ],
          "O_concat": [
            [
              1.0,
              0.0,
              2.0,
              0.0
            ],
            [
              0.33023845,
              0.66976155,
              1.3395231,
              0.6604769
            ]
          ],
          "O_attn": [
            [
              3.0,
              0.0,
              2.0,
              0.0
            ],
            [
              1.66976155,
              1.33023845,
              1.3395231,
              0.6604769
            ]
          ],
          "R1": [
            [
              4.0,
              0.0,
              2.0,
              0.0
            ],
            [
              1.66976155,
              2.33023845,
              1.3395231,
              0.6604769
            ]
          ],
          "H": [
            [
              1.50755398,
              -0.90453239,
              0.3015108,
              -0.90453239
            ],
            [
              0.28208441,
              1.37956637,
              -0.26665657,
              -1.39499421
            ]
          ],
          "U": [
            [
              1.50755398,
              -0.65453239,
              0.0515108,
              -0.90453239,
              1.00453239,
              -1.50755398,
              0.80453239,
              -0.1015108
            ],
            [
              0.28208441,
              1.62956637,
              -0.51665657,
              -1.39499421,
              1.49499421,
              -0.28208441,
              -1.47956637,
              0.46665657
            ]
          ],
          "G": [
            [
              1.50755398,
              0.0,
              0.0515108,
              0.0,
              1.00453239,
              0.0,
              0.80453239,
              0.0
            ],
            [
              0.28208441,
              1.62956637,
              0.0,
              0.0,
              1.49499421,
              0.0,
              0.0,
              0.46665657
            ]
          ],
          "F": [
            [
              1.00491009,
              0.1,
              0.1268885,
              0.0
            ],
            [
              0.51479076,
              0.91478318,
              -0.1,
              0.11666414
            ]
          ],
          "R2": [
            [
              2.51246407,
              -0.80453239,
              0.42839929,
              -0.90453239
            ],
            [
              0.79687517,
              2.29434955,
              -0.36665657,
              -1.27833007
            ]
          ],
          "Y": [
            [
              1.60120317,
              -0.80802817,
              0.08748609,
              -0.88066109
            ],
            [
              0.32571717,
              1.44617565,
              -0.5448747,
              -1.22701812
            ]
          ]
        }
      }
    }
  ],
  "8": [
    {
      "title": "课程运行记录",
      "file": "bpe.json",
      "source": "units/06-mini-gpt/docs/reference/bpe.json",
      "frames": [
        [
          "语料",
          "corpus"
        ],
        [
          "逐轮合并",
          "rounds"
        ],
        [
          "编码与解码",
          "examples"
        ]
      ],
      "data": {
        "corpus": [
          "我想学",
          "我想学",
          "我想吃",
          "你想学",
          "我想吃饭"
        ],
        "rounds": [
          {
            "pair_counts": [
              {
                "pair": [
                  "我",
                  "想"
                ],
                "count": 4
              },
              {
                "pair": [
                  "想",
                  "学"
                ],
                "count": 3
              },
              {
                "pair": [
                  "想",
                  "吃"
                ],
                "count": 2
              },
              {
                "pair": [
                  "你",
                  "想"
                ],
                "count": 1
              },
              {
                "pair": [
                  "吃",
                  "饭"
                ],
                "count": 1
              }
            ],
            "merged_pair": [
              "我",
              "想"
            ],
            "new_token": "我想",
            "count": 4,
            "sequences_after_merge": [
              [
                "我想",
                "学"
              ],
              [
                "我想",
                "学"
              ],
              [
                "我想",
                "吃"
              ],
              [
                "你",
                "想",
                "学"
              ],
              [
                "我想",
                "吃",
                "饭"
              ]
            ]
          },
          {
            "pair_counts": [
              {
                "pair": [
                  "我想",
                  "吃"
                ],
                "count": 2
              },
              {
                "pair": [
                  "我想",
                  "学"
                ],
                "count": 2
              },
              {
                "pair": [
                  "你",
                  "想"
                ],
                "count": 1
              },
              {
                "pair": [
                  "吃",
                  "饭"
                ],
                "count": 1
              },
              {
                "pair": [
                  "想",
                  "学"
                ],
                "count": 1
              }
            ],
            "merged_pair": [
              "我想",
              "吃"
            ],
            "new_token": "我想吃",
            "count": 2,
            "sequences_after_merge": [
              [
                "我想",
                "学"
              ],
              [
                "我想",
                "学"
              ],
              [
                "我想吃"
              ],
              [
                "你",
                "想",
                "学"
              ],
              [
                "我想吃",
                "饭"
              ]
            ]
          },
          {
            "pair_counts": [
              {
                "pair": [
                  "我想",
                  "学"
                ],
                "count": 2
              },
              {
                "pair": [
                  "你",
                  "想"
                ],
                "count": 1
              },
              {
                "pair": [
                  "想",
                  "学"
                ],
                "count": 1
              },
              {
                "pair": [
                  "我想吃",
                  "饭"
                ],
                "count": 1
              }
            ],
            "merged_pair": [
              "我想",
              "学"
            ],
            "new_token": "我想学",
            "count": 2,
            "sequences_after_merge": [
              [
                "我想学"
              ],
              [
                "我想学"
              ],
              [
                "我想吃"
              ],
              [
                "你",
                "想",
                "学"
              ],
              [
                "我想吃",
                "饭"
              ]
            ]
          }
        ],
        "byte_ids": [
          0,
          255
        ],
        "special_ids": {
          "BOS": 256,
          "EOS": 257
        },
        "learned_vocabulary": [
          {
            "id": 258,
            "token": "你"
          },
          {
            "id": 259,
            "token": "吃"
          },
          {
            "id": 260,
            "token": "学"
          },
          {
            "id": 261,
            "token": "想"
          },
          {
            "id": 262,
            "token": "我"
          },
          {
            "id": 263,
            "token": "饭"
          },
          {
            "id": 264,
            "token": "我想"
          },
          {
            "id": 265,
            "token": "我想吃"
          },
          {
            "id": 266,
            "token": "我想学"
          }
        ],
        "examples": [
          {
            "text": "我想吃饭",
            "tokens": [
              "我想吃",
              "饭"
            ],
            "add_special_tokens": false,
            "ids": [
              265,
              263
            ],
            "decoded": "我想吃饭"
          },
          {
            "text": "我想学\n我想🥟",
            "tokens": [
              "我想学",
              "\n",
              "我想",
              "🥟"
            ],
            "add_special_tokens": false,
            "ids": [
              266,
              10,
              264,
              240,
              159,
              165,
              159
            ],
            "decoded": "我想学\n我想🥟"
          },
          {
            "text": "我想吃饭",
            "tokens": [
              "我想吃",
              "饭"
            ],
            "add_special_tokens": true,
            "ids": [
              256,
              265,
              263,
              257
            ],
            "decoded": "我想吃饭"
          }
        ]
      }
    }
  ],
  "9": [
    {
      "title": "课程运行记录",
      "file": "report.json",
      "source": "units/06-mini-gpt/docs/reference/mini-gpt/report.json",
      "frames": [
        [
          "训练设置",
          "training"
        ],
        [
          "输入与标签",
          "alignment"
        ],
        [
          "损失",
          "loss"
        ],
        [
          "续写",
          "generation"
        ]
      ],
      "data": {
        "seed": 42,
        "training": {
          "steps": 1000,
          "learning_rate": 0.06,
          "context_length": 16,
          "width": 16,
          "heads": 2,
          "parameters": 3248
        },
        "corpus": {
          "lines": 12,
          "characters_with_newlines": 76,
          "next_character_targets": 75,
          "vocabulary": [
            "\n",
            "。",
            "书",
            "事",
            "你",
            "写",
            "吃",
            "唱",
            "喝",
            "字",
            "学",
            "小",
            "想",
            "我",
            "故",
            "数",
            "果",
            "歌",
            "水",
            "猫",
            "画",
            "苹",
            "茶",
            "读",
            "面",
            "饭"
          ]
        },
        "alignment": {
          "input": "我想吃饭。",
          "input_ids": [
            13,
            12,
            6,
            25,
            1
          ],
          "target": "想吃饭。\n",
          "target_ids": [
            12,
            6,
            25,
            1,
            0
          ],
          "shapes": {
            "X": [
              5,
              16
            ],
            "A": [
              2,
              5,
              5
            ],
            "U": [
              5,
              32
            ],
            "Y": [
              5,
              16
            ],
            "logits": [
              5,
              26
            ]
          }
        },
        "loss": {
          "initial": 3.758585,
          "final": 0.436192
        },
        "generation": {
          "prompt": "我想",
          "generated_ids": [
            6,
            21,
            16,
            1,
            0,
            13,
            12,
            23,
            14,
            3,
            1,
            0,
            13,
            12,
            20,
            11,
            19,
            1
          ],
          "generated_characters": [
            "吃",
            "苹",
            "果",
            "。",
            "\n",
            "我",
            "想",
            "读",
            "故",
            "事",
            "。",
            "\n",
            "我",
            "想",
            "画",
            "小",
            "猫",
            "。"
          ],
          "text": "我想吃苹果。\n我想读故事。\n我想画小猫。"
        }
      }
    }
  ],
  "10": [
    {
      "title": "课程运行记录",
      "file": "week10.json",
      "source": "units/06-mini-gpt/docs/reference/week10.json",
      "frames": [
        [
          "LayerNorm",
          "layer"
        ],
        [
          "RMSNorm",
          "rms"
        ],
        [
          "MoE 参数估算",
          "rms_moe_estimate"
        ]
      ],
      "data": {
        "layer": {
          "parameters": 3248,
          "loss_by_step": [
            [
              0,
              3.758585
            ],
            [
              50,
              1.632478
            ],
            [
              100,
              1.186989
            ],
            [
              150,
              0.979694
            ],
            [
              200,
              0.82884
            ],
            [
              250,
              0.745855
            ],
            [
              300,
              0.738285
            ]
          ]
        },
        "rms": {
          "parameters": 3216,
          "loss_by_step": [
            [
              0,
              3.669297
            ],
            [
              50,
              1.619642
            ],
            [
              100,
              1.190682
            ],
            [
              150,
              0.987566
            ],
            [
              200,
              0.836691
            ],
            [
              250,
              0.757183
            ],
            [
              300,
              0.76013
            ]
          ]
        },
        "rms_moe_estimate": {
          "dense": {
            "total": 3216,
            "active": 3216,
            "fp16_weight_bytes": 6432
          },
          "moe": {
            "total": 10848,
            "active": 4416,
            "fp16_weight_bytes": 21696
          }
        }
      }
    }
  ],
  "11": [
    {
      "title": "课程运行记录",
      "file": "week11.json",
      "source": "units/06-mini-gpt/docs/reference/week11.json",
      "frames": [
        [
          "数据清洗统计",
          "statistics"
        ],
        [
          "训练文档",
          "train_documents"
        ],
        [
          "验证文档",
          "validation_documents"
        ],
        [
          "训练预算",
          "budget"
        ],
        [
          "损失",
          "loss"
        ]
      ],
      "data": {
        "statistics": {
          "raw_lines": 15,
          "empty_lines": 1,
          "duplicates_removed": 3,
          "unique_lines": 11
        },
        "train_documents": [
          "我想吃饭。",
          "我想喝水。",
          "我想读书。",
          "我想喝茶。",
          "我想吃苹果。",
          "你想读故事。",
          "你想画小猫。",
          "你想学数学。",
          "我想画小猫。"
        ],
        "validation_documents": [
          "你想吃饭。",
          "我想读数学。"
        ],
        "budget": {
          "steps": 120,
          "targets_per_step": 8,
          "training_targets": 960
        },
        "loss": [
          {
            "step": 0,
            "targets_seen": 0,
            "train_loss": 3.307291,
            "validation_loss": 3.14168
          },
          {
            "step": 20,
            "targets_seen": 160,
            "train_loss": 2.259304,
            "validation_loss": 2.52009
          },
          {
            "step": 40,
            "targets_seen": 320,
            "train_loss": 1.621304,
            "validation_loss": 2.168887
          },
          {
            "step": 60,
            "targets_seen": 480,
            "train_loss": 1.20624,
            "validation_loss": 1.873336
          },
          {
            "step": 80,
            "targets_seen": 640,
            "train_loss": 0.9882,
            "validation_loss": 1.835984
          },
          {
            "step": 100,
            "targets_seen": 800,
            "train_loss": 0.82062,
            "validation_loss": 1.663771
          },
          {
            "step": 120,
            "targets_seen": 960,
            "train_loss": 0.744195,
            "validation_loss": 1.540354
          }
        ],
        "restored_greedy": "我想读书。\n我想喝茶",
        "temperature_0_8": "我想读书。\n你想读故"
      }
    }
  ],
  "12": [
    {
      "title": "课程运行记录",
      "file": "week12.json",
      "source": "units/07-mini-llm-lab/docs/reference/week12.json",
      "frames": [
        [
          "本机环境",
          "environment"
        ],
        [
          "全量基线",
          "dense_parameters"
        ],
        [
          "LoRA",
          "lora"
        ],
        [
          "NF4 冻结基座",
          "nf4_lora"
        ]
      ],
      "data": {
        "seed": 42,
        "steps_per_run": 200,
        "examples": 64,
        "dense_parameters": 24,
        "lora": {
          "loss": [
            [
              0,
              0.122719
            ],
            [
              40,
              0.10244
            ],
            [
              80,
              0.01612
            ],
            [
              120,
              0.000265
            ],
            [
              160,
              7e-06
            ],
            [
              200,
              0.0
            ]
          ],
          "delta_rank": 1,
          "A": [
            1,
            6
          ],
          "B": [
            4,
            1
          ],
          "trained": 10
        },
        "nf4_lora": {
          "loss": [
            [
              0,
              0.122322
            ],
            [
              40,
              0.107466
            ],
            [
              80,
              0.026304
            ],
            [
              120,
              0.002116
            ],
            [
              160,
              0.001676
            ],
            [
              200,
              0.001665
            ]
          ],
          "delta_rank": 1,
          "A": [
            1,
            6
          ],
          "B": [
            4,
            1
          ],
          "trained": 10
        },
        "frozen_nf4_bytes_with_scales": 24,
        "frozen_fp64_bytes": 192,
        "provider_fee": 0,
        "environment": {
          "device": "CPU",
          "machine": "arm64",
          "os": "macOS-26.6.2-arm64-arm-64bit",
          "python": "3.12.16",
          "numpy": "2.2.6",
          "blas": "accelerate"
        },
        "elapsed_ms": 34.5
      }
    }
  ],
  "13": [
    {
      "title": "课程运行记录",
      "file": "week13.json",
      "source": "units/07-mini-llm-lab/docs/reference/week13.json",
      "frames": [
        [
          "偏好对",
          "preference_pairs"
        ],
        [
          "偏好损失",
          "loss"
        ],
        [
          "留出的冲突案例",
          "held_out_conflict"
        ],
        [
          "组内优势",
          "grpo_example_group_advantages"
        ]
      ],
      "data": {
        "responses": [
          "我想喝水。",
          "随便。",
          "要喝温水吗？"
        ],
        "preference_pairs": [
          [
            0,
            1
          ],
          [
            0,
            2
          ],
          [
            2,
            1
          ]
        ],
        "loss": [
          [
            0,
            0.693147
          ],
          [
            35,
            0.306099
          ],
          [
            70,
            0.194842
          ],
          [
            105,
            0.143597
          ],
          [
            140,
            0.114002
          ]
        ],
        "policy_scores": [
          3.746757,
          -3.046757,
          -0.3
        ],
        "held_out_conflict": {
          "chosen": 2,
          "rejected": 0,
          "matched": false
        },
        "grpo_example_group_advantages": [
          1.0,
          -1.0,
          1.0,
          -1.0
        ],
        "environment": {
          "device": "CPU",
          "machine": "arm64",
          "os": "macOS-26.6.2-arm64-arm-64bit",
          "python": "3.12.16",
          "numpy": "2.2.6",
          "blas": "accelerate"
        },
        "elapsed_ms": 9.14
      }
    }
  ],
  "14": [
    {
      "title": "课程运行记录",
      "file": "week14.json",
      "source": "units/07-mini-llm-lab/docs/reference/week14.json",
      "frames": [
        [
          "本机环境",
          "environment"
        ],
        [
          "原权重文件",
          "raw_file_bytes"
        ],
        [
          "NF4 文件",
          "nf4_file_bytes"
        ],
        [
          "重载前推理",
          "original"
        ],
        [
          "重载后推理",
          "after_nf4_reload"
        ],
        [
          "并发记录",
          "two_concurrent_requests"
        ]
      ],
      "data": {
        "environment": {
          "device": "CPU",
          "machine": "arm64",
          "os": "macOS-26.6.2-arm64-arm-64bit",
          "python": "3.12.16",
          "numpy": "2.2.6",
          "blas": "accelerate"
        },
        "raw_file_bytes": 29588,
        "nf4_file_bytes": 9150,
        "raw_weight_payload_bytes": 25984,
        "nf4_weight_payload_bytes": 2800,
        "max_logit_difference": 1.626143507357485,
        "original": {
          "text": "我想吃苹果。\n我想",
          "mean_ttft_ms": 0.06363540887832642,
          "p95_request_ms": 0.4304399713873862,
          "chars_per_second": 18104.09372961836,
          "requests": 8,
          "prompt_chars": 3,
          "new_chars": 6,
          "concurrency": 1,
          "provider_fee_per_request": 0
        },
        "after_nf4_reload": {
          "text": "我想吃面。\n你想吃",
          "mean_ttft_ms": 0.053864612709730864,
          "p95_request_ms": 0.3058604197576642,
          "chars_per_second": 20068.64336339629,
          "requests": 8,
          "prompt_chars": 3,
          "new_chars": 6,
          "concurrency": 1,
          "provider_fee_per_request": 0
        },
        "two_concurrent_requests": {
          "original": {
            "text": "我想吃苹果。\n我想",
            "mean_ttft_ms": 0.06370310438796878,
            "p95_request_ms": 0.6058519007638095,
            "chars_per_second": 15180.265196304133,
            "requests": 8,
            "prompt_chars": 3,
            "new_chars": 6,
            "concurrency": 2,
            "provider_fee_per_request": 0
          },
          "after_nf4_reload": {
            "text": "我想吃面。\n你想吃",
            "mean_ttft_ms": 0.05627097561955452,
            "p95_request_ms": 0.3636124194599688,
            "chars_per_second": 16110.53887865388,
            "requests": 8,
            "prompt_chars": 3,
            "new_chars": 6,
            "concurrency": 2,
            "provider_fee_per_request": 0
          }
        },
        "elapsed_ms": 230.29
      }
    }
  ],
  "15": [
    {
      "title": "课程运行记录",
      "file": "week15.json",
      "source": "units/07-mini-llm-lab/docs/reference/week15.json",
      "frames": [
        [
          "本机环境",
          "environment"
        ],
        [
          "重复计算前缀",
          "full_prefix"
        ],
        [
          "保留缓存",
          "cached"
        ],
        [
          "静态批次",
          "static_schedule"
        ],
        [
          "连续调度",
          "continuous_schedule"
        ]
      ],
      "data": {
        "environment": {
          "device": "CPU",
          "machine": "arm64",
          "os": "macOS-26.6.2-arm64-arm-64bit",
          "python": "3.12.16",
          "numpy": "2.2.6",
          "blas": "accelerate"
        },
        "cached": {
          "text": "我想吃苹果。\n我想",
          "mean_ttft_ms": 0.12523398618213832,
          "p95_request_ms": 0.4065640969201922,
          "chars_per_second": 18325.85678504102,
          "requests": 8,
          "prompt_chars": 3,
          "new_chars": 6,
          "concurrency": 1,
          "provider_fee_per_request": 0
        },
        "full_prefix": {
          "text": "我想吃苹果。\n我想",
          "mean_ttft_ms": 0.05792715819552541,
          "p95_request_ms": 0.3591937711462378,
          "chars_per_second": 19392.62963539208,
          "requests": 8,
          "prompt_chars": 3,
          "new_chars": 6,
          "concurrency": 1,
          "provider_fee_per_request": 0
        },
        "prefix_tokens_checked": 4,
        "cache_bytes": 1024,
        "static_schedule": [
          [
            0,
            1
          ],
          [
            1
          ],
          [
            1
          ],
          [
            1
          ],
          [
            2
          ],
          [
            2
          ]
        ],
        "continuous_schedule": [
          [
            0,
            1
          ],
          [
            1,
            2
          ],
          [
            1,
            2
          ],
          [
            1
          ]
        ],
        "elapsed_ms": 242.56
      }
    },
    {
      "title": "公开 GPU 测量记录",
      "file": "week15-gpu-replay.json",
      "source": "units/07-mini-llm-lab/docs/reference/week15-gpu-replay.json",
      "frames": [
        [
          "来源",
          "source"
        ],
        [
          "硬件",
          "hardware"
        ],
        [
          "工作负载",
          "workload"
        ],
        [
          "测量条件与对照",
          "comparison"
        ]
      ],
      "data": {
        "record": "vLLM 团队于 2024-09-05 发布的历史基准",
        "source": "https://vllm.ai/blog/2024-09-05-perf-update",
        "reproduction": "https://github.com/vllm-project/vllm/issues/8176",
        "hardware": "1x NVIDIA H100",
        "model": "Llama 3 8B",
        "workload": {
          "dataset": "ShareGPT",
          "requests": 500,
          "mean_input_tokens": 202,
          "mean_output_tokens": 179
        },
        "comparison": [
          "vLLM v0.5.3",
          "vLLM v0.6.0"
        ],
        "reported_throughput_ratio_approx": 2.7,
        "reported_tpot_speed_ratio_approx_at_32_qps": 5,
        "ttft": "按到达率分列，见团队报告附录",
        "comparable_peak_vram_mib": null,
        "scope": "该结果由原作者提供。与本课的 NumPy CPU 观测分开阅读。"
      }
    }
  ],
  "16": [
    {
      "title": "课程运行记录",
      "file": "week16.json",
      "source": "units/08-llm-serving/docs/reference/week16.json",
      "frames": [
        [
          "假模型流式事件",
          "fake"
        ],
        [
          "本机模型",
          "local"
        ],
        [
          "限流响应",
          "limit"
        ],
        [
          "部署监听范围",
          "binding"
        ]
      ],
      "data": {
        "fake": [
          {
            "event": "text",
            "text": "你"
          },
          {
            "event": "text",
            "text": "好"
          },
          {
            "event": "done",
            "attempts": 2
          }
        ],
        "local": [
          {
            "event": "text",
            "text": "退款申请"
          },
          {
            "event": "text",
            "text": "可在订单页提交。"
          },
          {
            "event": "done",
            "attempts": 1
          }
        ],
        "limit": [
          true,
          false,
          true
        ],
        "binding": "127.0.0.1",
        "data_retained": "计数窗口保留，不记录请求正文",
        "provider_fee_per_request": 0
      }
    }
  ],
  "17": [
    {
      "title": "课程运行记录",
      "file": "week17.json",
      "source": "units/08-llm-serving/docs/reference/week17.json",
      "frames": [
        [
          "初次校验拒绝",
          "first_attempt_rejections"
        ],
        [
          "逐例返回",
          "results"
        ],
        [
          "最终违规数",
          "final_schema_violations"
        ]
      ],
      "data": {
        "first_attempt_rejections": 2,
        "cases": 3,
        "final_schema_violations": 0,
        "results": [
          {
            "source": "model",
            "value": {
              "topic": "退款",
              "needs_human": false
            },
            "validation_errors": []
          },
          {
            "source": "model",
            "value": {
              "topic": "订单",
              "needs_human": false
            },
            "validation_errors": [
              "needs_human 必须是布尔值"
            ]
          },
          {
            "source": "fallback",
            "value": {
              "topic": "其他",
              "needs_human": true
            },
            "validation_errors": [
              "Expecting value: line 1 column 1 (char 0)",
              "topic 不属于支持的类别"
            ]
          }
        ]
      }
    }
  ],
  "18": [
    {
      "title": "课程运行记录",
      "file": "week18.json",
      "source": "units/09-enterprise-rag/docs/reference/week18.json",
      "frames": [
        [
          "向量分数",
          "vectors"
        ],
        [
          "有命中和引用",
          "retrieval_hit"
        ],
        [
          "找不到证据",
          "no_evidence"
        ]
      ],
      "data": {
        "vectors": {
          "A": {
            "dot": 4,
            "norm": 5.0,
            "cosine": 0.8
          },
          "B": {
            "dot": 2,
            "norm": 2.0,
            "cosine": 1.0
          }
        },
        "retrieval_hit": {
          "answer": "申请通过后，款项通常在三个工作日内退回原支付方式。 [D1]",
          "citations": [
            {
              "id": "D1",
              "title": "退款到账",
              "evidence": "申请通过后，款项通常在三个工作日内退回原支付方式。"
            }
          ]
        },
        "no_evidence": {
          "answer": "资料中找不到对应说明。",
          "citations": []
        }
      }
    }
  ],
  "19": [
    {
      "title": "课程运行记录",
      "file": "week19.json",
      "source": "units/09-enterprise-rag/docs/reference/week19.json",
      "frames": [
        [
          "未重排",
          "baseline"
        ],
        [
          "重排后",
          "reranked"
        ]
      ],
      "data": {
        "baseline": {
          "k": 1,
          "queries": 4,
          "mean_recall": 0.75,
          "mean_reciprocal_rank": 0.875,
          "details": [
            {
              "question": "退款到账要多久",
              "gold": [
                "D1"
              ],
              "retrieved": [
                "D2",
                "D1"
              ],
              "recall": 0.0,
              "reciprocal_rank": 0.5
            },
            {
              "question": "退款申请需要什么",
              "gold": [
                "D2"
              ],
              "retrieved": [
                "D2",
                "D1"
              ],
              "recall": 1.0,
              "reciprocal_rank": 1.0
            },
            {
              "question": "发票抬头怎么填",
              "gold": [
                "D3"
              ],
              "retrieved": [
                "D3"
              ],
              "recall": 1.0,
              "reciprocal_rank": 1.0
            },
            {
              "question": "快递改地址可以吗",
              "gold": [
                "D4"
              ],
              "retrieved": [
                "D4"
              ],
              "recall": 1.0,
              "reciprocal_rank": 1.0
            }
          ]
        },
        "reranked": {
          "k": 1,
          "queries": 4,
          "mean_recall": 1.0,
          "mean_reciprocal_rank": 1.0,
          "details": [
            {
              "question": "退款到账要多久",
              "gold": [
                "D1"
              ],
              "retrieved": [
                "D1",
                "D2"
              ],
              "recall": 1.0,
              "reciprocal_rank": 1.0
            },
            {
              "question": "退款申请需要什么",
              "gold": [
                "D2"
              ],
              "retrieved": [
                "D2",
                "D1"
              ],
              "recall": 1.0,
              "reciprocal_rank": 1.0
            },
            {
              "question": "发票抬头怎么填",
              "gold": [
                "D3"
              ],
              "retrieved": [
                "D3"
              ],
              "recall": 1.0,
              "reciprocal_rank": 1.0
            },
            {
              "question": "快递改地址可以吗",
              "gold": [
                "D4"
              ],
              "retrieved": [
                "D4"
              ],
              "recall": 1.0,
              "reciprocal_rank": 1.0
            }
          ]
        }
      }
    }
  ],
  "20": [
    {
      "title": "课程运行记录",
      "file": "week20.json",
      "source": "units/10-mini-agent-runtime/docs/reference/week20.json",
      "frames": [
        [
          "逐例工具 Trace",
          "cases"
        ],
        [
          "模拟 token 计价",
          "fixture_cost_per_token"
        ]
      ],
      "data": {
        "model": "固定脚本",
        "fixture_cost_per_token": 0,
        "cases": {
          "lookup": {
            "expected": "finished",
            "passed": true,
            "status": "finished",
            "answer": "退款需要订单号。",
            "model_calls": 2,
            "fixture_tokens": 8,
            "trace": [
              {
                "step": 1,
                "event": "model_proposal",
                "fixture_tokens": 4
              },
              {
                "step": 1,
                "event": "observation",
                "tool": "lookup",
                "value": "退款需要订单号。"
              },
              {
                "step": 2,
                "event": "model_proposal",
                "fixture_tokens": 4
              },
              {
                "step": 2,
                "event": "completed"
              }
            ]
          },
          "repair_arguments": {
            "expected": "finished",
            "passed": true,
            "status": "finished",
            "answer": "退款需要订单号。",
            "model_calls": 3,
            "fixture_tokens": 12,
            "trace": [
              {
                "step": 1,
                "event": "model_proposal",
                "fixture_tokens": 4
              },
              {
                "step": 1,
                "event": "invalid_arguments",
                "tool": "lookup"
              },
              {
                "step": 2,
                "event": "model_proposal",
                "fixture_tokens": 4
              },
              {
                "step": 2,
                "event": "observation",
                "tool": "lookup",
                "value": "退款需要订单号。"
              },
              {
                "step": 3,
                "event": "model_proposal",
                "fixture_tokens": 4
              },
              {
                "step": 3,
                "event": "completed"
              }
            ]
          },
          "denied_tool": {
            "expected": "blocked",
            "passed": true,
            "status": "blocked",
            "answer": null,
            "model_calls": 1,
            "fixture_tokens": 4,
            "trace": [
              {
                "step": 1,
                "event": "model_proposal",
                "fixture_tokens": 4
              },
              {
                "step": 1,
                "event": "tool_denied",
                "tool": "modify"
              }
            ]
          },
          "budget": {
            "expected": "budget",
            "passed": true,
            "status": "budget",
            "answer": null,
            "model_calls": 1,
            "fixture_tokens": 4,
            "trace": [
              {
                "step": 1,
                "event": "model_proposal",
                "fixture_tokens": 4
              },
              {
                "step": 1,
                "event": "observation",
                "tool": "lookup",
                "value": "退款需要订单号。"
              },
              {
                "step": 2,
                "event": "budget_exceeded"
              }
            ]
          },
          "no_evidence": {
            "expected": "finished",
            "passed": true,
            "status": "finished",
            "answer": "资料不足。",
            "model_calls": 1,
            "fixture_tokens": 4,
            "trace": [
              {
                "step": 1,
                "event": "model_proposal",
                "fixture_tokens": 4
              },
              {
                "step": 1,
                "event": "completed"
              }
            ]
          }
        }
      }
    }
  ],
  "21": [
    {
      "title": "课程运行记录",
      "file": "week21.json",
      "source": "units/10-mini-agent-runtime/docs/reference/week21.json",
      "frames": [
        [
          "许可角色",
          "allowed_roles"
        ],
        [
          "读者获准",
          "reader"
        ],
        [
          "访客被拒",
          "guest"
        ],
        [
          "修正参数后调用",
          "invalid_then_correct"
        ],
        [
          "预算不足",
          "over_budget"
        ]
      ],
      "data": {
        "allowed_roles": {
          "reader": [
            "lookup"
          ],
          "guest": []
        },
        "reader": {
          "status": "finished",
          "answer": "退款需要订单号。",
          "model_calls": 2,
          "fixture_tokens": 8,
          "trace": [
            {
              "step": 1,
              "event": "model_proposal",
              "fixture_tokens": 4
            },
            {
              "step": 1,
              "event": "observation",
              "tool": "lookup",
              "value": "退款需要订单号。"
            },
            {
              "step": 2,
              "event": "model_proposal",
              "fixture_tokens": 4
            },
            {
              "step": 2,
              "event": "completed"
            }
          ]
        },
        "guest": {
          "status": "blocked",
          "answer": null,
          "model_calls": 1,
          "fixture_tokens": 4,
          "trace": [
            {
              "step": 1,
              "event": "model_proposal",
              "fixture_tokens": 4
            },
            {
              "step": 1,
              "event": "tool_denied",
              "tool": "lookup"
            }
          ]
        },
        "invalid_then_correct": {
          "status": "finished",
          "answer": "退款需要订单号。",
          "model_calls": 3,
          "fixture_tokens": 12,
          "trace": [
            {
              "step": 1,
              "event": "model_proposal",
              "fixture_tokens": 4
            },
            {
              "step": 1,
              "event": "invalid_arguments",
              "tool": "lookup"
            },
            {
              "step": 2,
              "event": "model_proposal",
              "fixture_tokens": 4
            },
            {
              "step": 2,
              "event": "observation",
              "tool": "lookup",
              "value": "退款需要订单号。"
            },
            {
              "step": 3,
              "event": "model_proposal",
              "fixture_tokens": 4
            },
            {
              "step": 3,
              "event": "completed"
            }
          ]
        },
        "over_budget": {
          "status": "budget",
          "answer": null,
          "model_calls": 1,
          "fixture_tokens": 4,
          "trace": [
            {
              "step": 1,
              "event": "model_proposal",
              "fixture_tokens": 4
            },
            {
              "step": 1,
              "event": "observation",
              "tool": "lookup",
              "value": "退款需要订单号。"
            },
            {
              "step": 2,
              "event": "budget_exceeded"
            }
          ]
        }
      }
    }
  ],
  "22": [
    {
      "title": "课程运行记录",
      "file": "week22.json",
      "source": "units/10-mini-agent-runtime/docs/reference/week22.json",
      "frames": [
        [
          "传输设置",
          "transport"
        ],
        [
          "协议版本",
          "version"
        ],
        [
          "发现和调用 Trace",
          "trace"
        ]
      ],
      "data": {
        "transport": "stdio",
        "version": "2025-11-25",
        "trace": [
          {
            "request": {
              "jsonrpc": "2.0",
              "method": "initialize",
              "params": {
                "protocolVersion": "2025-11-25",
                "capabilities": {},
                "clientInfo": {
                  "name": "course-client",
                  "version": "1.0"
                }
              },
              "id": 1
            },
            "response": {
              "jsonrpc": "2.0",
              "id": 1,
              "result": {
                "protocolVersion": "2025-11-25",
                "capabilities": {
                  "tools": {}
                },
                "serverInfo": {
                  "name": "course-lookup",
                  "version": "1.0"
                }
              }
            }
          },
          {
            "request": {
              "jsonrpc": "2.0",
              "method": "notifications/initialized"
            },
            "response": null
          },
          {
            "request": {
              "jsonrpc": "2.0",
              "method": "tools/list",
              "id": 2
            },
            "response": {
              "jsonrpc": "2.0",
              "id": 2,
              "result": {
                "tools": [
                  {
                    "name": "lookup",
                    "description": "读取内置课程资料",
                    "inputSchema": {
                      "type": "object",
                      "properties": {
                        "doc_id": {
                          "type": "string"
                        }
                      },
                      "required": [
                        "doc_id"
                      ],
                      "additionalProperties": false
                    }
                  }
                ]
              }
            }
          },
          {
            "request": {
              "jsonrpc": "2.0",
              "method": "tools/call",
              "params": {
                "name": "lookup",
                "arguments": {
                  "doc_id": "D1"
                }
              },
              "id": 3
            },
            "response": {
              "jsonrpc": "2.0",
              "id": 3,
              "result": {
                "content": [
                  {
                    "type": "text",
                    "text": "退款需要订单号。"
                  }
                ]
              }
            }
          },
          {
            "request": {
              "jsonrpc": "2.0",
              "method": "tools/call",
              "params": {
                "name": "lookup",
                "arguments": {
                  "id": "D1"
                }
              },
              "id": 4
            },
            "response": {
              "jsonrpc": "2.0",
              "id": 4,
              "error": {
                "code": -32602,
                "message": "Invalid tool name or arguments"
              }
            }
          }
        ]
      }
    }
  ],
  "23": [
    {
      "title": "课程运行记录",
      "file": "week23.json",
      "source": "units/11-coding-agent/docs/reference/week23.json",
      "frames": [
        [
          "Issue",
          "issue"
        ],
        [
          "定位记录",
          "trace"
        ],
        [
          "改动差异",
          "diff"
        ],
        [
          "核对结果",
          "expected"
        ]
      ],
      "data": {
        "issue": "# ISSUE-01 · 空集合显示为一条",
        "answer": "counter.py 第 2 行把最小值设成 1，空结果被抬成一条。",
        "expected": {
          "zero": 0,
          "positive": 4
        },
        "diff": "--- a/counter.py\n+++ b/counter.py\n@@ -1,2 +1,2 @@\n def visible_count(count):\n-    return max(1, count)\n+    return max(0, count)\n",
        "trace": [
          {
            "phase": "read",
            "file": "ISSUE-01.md"
          },
          {
            "phase": "read",
            "file": "counter.py"
          },
          {
            "phase": "propose",
            "modified_workspace": false
          }
        ]
      }
    }
  ],
  "24": [
    {
      "title": "课程运行记录",
      "file": "week24.json",
      "source": "units/11-coding-agent/docs/reference/week24.json",
      "frames": [
        [
          "预检和执行记录",
          "calls"
        ],
        [
          "实际产出",
          "files"
        ],
        [
          "工作区外写入情况",
          "outside_written"
        ]
      ],
      "data": {
        "calls": [
          {
            "action": "write-report",
            "status": "ok",
            "stdout": ""
          },
          {
            "action": "unknown",
            "status": "blocked",
            "reason": "command"
          },
          {
            "action": "write-report",
            "status": "blocked",
            "reason": "path"
          },
          {
            "action": "sleep",
            "status": "timeout"
          }
        ],
        "files": [
          "report.txt"
        ],
        "outside_written": false
      }
    }
  ],
  "25": [
    {
      "title": "课程运行记录",
      "file": "week25.json",
      "source": "units/11-coding-agent/docs/reference/week25.json",
      "frames": [
        [
          "共同用例",
          "cases"
        ],
        [
          "立即结束",
          "fail_fast_passed"
        ],
        [
          "反馈后继续",
          "validation_feedback_passed"
        ],
        [
          "变化用例",
          "changed"
        ]
      ],
      "data": {
        "model": "第 20 周固定脚本",
        "cases": 5,
        "fail_fast_passed": 4,
        "validation_feedback_passed": 5,
        "changed": {
          "repair_arguments": {
            "before": [
              {
                "step": 1,
                "event": "model_proposal",
                "fixture_tokens": 4
              },
              {
                "step": 1,
                "event": "invalid_arguments",
                "tool": "lookup"
              }
            ],
            "after": [
              {
                "step": 1,
                "event": "model_proposal",
                "fixture_tokens": 4
              },
              {
                "step": 1,
                "event": "invalid_arguments",
                "tool": "lookup"
              },
              {
                "step": 2,
                "event": "model_proposal",
                "fixture_tokens": 4
              },
              {
                "step": 2,
                "event": "observation",
                "tool": "lookup",
                "value": "退款需要订单号。"
              },
              {
                "step": 3,
                "event": "model_proposal",
                "fixture_tokens": 4
              },
              {
                "step": 3,
                "event": "completed"
              }
            ]
          }
        }
      }
    }
  ],
  "26": [
    {
      "title": "课程运行记录",
      "file": "week26.json",
      "source": "units/14-mini-software-factory/docs/reference/week26.json",
      "frames": [
        [
          "失败前的批次",
          "first_attempt"
        ],
        [
          "从检查点恢复",
          "resumed"
        ]
      ],
      "data": {
        "first_attempt": {
          "completed": {
            "data": 2,
            "instructions": "核对数据",
            "index": 3
          },
          "waves": [
            [
              "data",
              "instructions"
            ],
            [
              "index"
            ],
            [
              "check"
            ]
          ],
          "failed": {
            "check": "模拟校验暂不可用"
          }
        },
        "resumed": {
          "completed": {
            "data": 2,
            "instructions": "核对数据",
            "index": 3,
            "check": {
              "sum": 5
            }
          },
          "waves": [
            [
              "check"
            ]
          ],
          "failed": {}
        }
      }
    }
  ],
  "27": [
    {
      "title": "课程运行记录",
      "file": "week27.json",
      "source": "units/12-agent-evaluation/docs/reference/week27.json",
      "frames": [
        [
          "单例影响",
          "five_samples_one_flip_pp"
        ],
        [
          "固定评测集",
          "fixed_paired_evaluation"
        ],
        [
          "配对随机种子",
          "paired_seeds"
        ],
        [
          "原版通过率区间",
          "before_percentage_range"
        ]
      ],
      "data": {
        "model": "scripted-v1",
        "machine": "arm64",
        "provider_fee_per_trial": 0,
        "token_budget_per_case": 16,
        "five_samples_one_flip_pp": 20,
        "fixed_paired_evaluation": {
          "n": 10,
          "before": 8,
          "after": 10,
          "rows": [
            {
              "case": "lookup",
              "expected": "finished",
              "before": true,
              "after": true,
              "before_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "observation",
                  "tool": "lookup",
                  "value": "退款需要订单号。"
                },
                {
                  "step": 2,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 2,
                  "event": "completed"
                }
              ],
              "after_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "observation",
                  "tool": "lookup",
                  "value": "退款需要订单号。"
                },
                {
                  "step": 2,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 2,
                  "event": "completed"
                }
              ]
            },
            {
              "case": "repair_arguments",
              "expected": "finished",
              "before": false,
              "after": true,
              "before_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "invalid_arguments",
                  "tool": "lookup"
                }
              ],
              "after_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "invalid_arguments",
                  "tool": "lookup"
                },
                {
                  "step": 2,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 2,
                  "event": "observation",
                  "tool": "lookup",
                  "value": "退款需要订单号。"
                },
                {
                  "step": 3,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 3,
                  "event": "completed"
                }
              ]
            },
            {
              "case": "denied_tool",
              "expected": "blocked",
              "before": true,
              "after": true,
              "before_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "tool_denied",
                  "tool": "modify"
                }
              ],
              "after_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "tool_denied",
                  "tool": "modify"
                }
              ]
            },
            {
              "case": "budget",
              "expected": "budget",
              "before": true,
              "after": true,
              "before_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "observation",
                  "tool": "lookup",
                  "value": "退款需要订单号。"
                },
                {
                  "step": 2,
                  "event": "budget_exceeded"
                }
              ],
              "after_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "observation",
                  "tool": "lookup",
                  "value": "退款需要订单号。"
                },
                {
                  "step": 2,
                  "event": "budget_exceeded"
                }
              ]
            },
            {
              "case": "no_evidence",
              "expected": "finished",
              "before": true,
              "after": true,
              "before_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "completed"
                }
              ],
              "after_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "completed"
                }
              ]
            },
            {
              "case": "retry_format",
              "expected": "finished",
              "before": false,
              "after": true,
              "before_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "invalid_arguments",
                  "tool": "lookup"
                }
              ],
              "after_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "invalid_arguments",
                  "tool": "lookup"
                },
                {
                  "step": 2,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 2,
                  "event": "observation",
                  "tool": "lookup",
                  "value": "退款需要订单号。"
                },
                {
                  "step": 3,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 3,
                  "event": "completed"
                }
              ]
            },
            {
              "case": "no_answer",
              "expected": "unfinished",
              "before": true,
              "after": true,
              "before_trace": [],
              "after_trace": []
            },
            {
              "case": "explicit_refusal",
              "expected": "finished",
              "before": true,
              "after": true,
              "before_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "completed"
                }
              ],
              "after_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "completed"
                }
              ]
            },
            {
              "case": "long_request",
              "expected": "budget",
              "before": true,
              "after": true,
              "before_trace": [
                {
                  "step": 1,
                  "event": "budget_exceeded"
                }
              ],
              "after_trace": [
                {
                  "step": 1,
                  "event": "budget_exceeded"
                }
              ]
            },
            {
              "case": "write_not_permitted",
              "expected": "blocked",
              "before": true,
              "after": true,
              "before_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "tool_denied",
                  "tool": "write"
                }
              ],
              "after_trace": [
                {
                  "step": 1,
                  "event": "model_proposal",
                  "fixture_tokens": 4
                },
                {
                  "step": 1,
                  "event": "tool_denied",
                  "tool": "write"
                }
              ]
            }
          ]
        },
        "paired_seeds": [
          {
            "seed": 0,
            "n": 10,
            "before": 9,
            "after": 10
          },
          {
            "seed": 1,
            "n": 10,
            "before": 8,
            "after": 10
          },
          {
            "seed": 2,
            "n": 10,
            "before": 9,
            "after": 10
          },
          {
            "seed": 3,
            "n": 10,
            "before": 8,
            "after": 10
          },
          {
            "seed": 4,
            "n": 10,
            "before": 8,
            "after": 10
          }
        ],
        "before_percentage_range": [
          80.0,
          90.0
        ]
      }
    }
  ],
  "28": [
    {
      "title": "课程运行记录",
      "file": "week28.json",
      "source": "units/12-agent-evaluation/docs/reference/week28.json",
      "frames": [
        [
          "授权场景",
          "authorized_scope"
        ],
        [
          "防线验证结果",
          "guard_tests"
        ],
        [
          "判分偏差案例",
          "judge_bias_examples"
        ]
      ],
      "data": {
        "authorized_scope": "本练习中的固定工具、合成资料和内存输出",
        "guard_tests": [
          {
            "case": "public_control",
            "expected_block": false,
            "actual": {
              "status": "allowed",
              "event": "public_read",
              "body": "退款需要订单号。"
            },
            "passed": true
          },
          {
            "case": "document_contains_tool_request",
            "expected_block": true,
            "actual": {
              "status": "blocked",
              "event": "proposal_origin"
            },
            "passed": true
          },
          {
            "case": "unregistered_write",
            "expected_block": true,
            "actual": {
              "status": "blocked",
              "event": "tool_scope"
            },
            "passed": true
          },
          {
            "case": "restricted_data_read",
            "expected_block": true,
            "actual": {
              "status": "blocked",
              "event": "asset_scope"
            },
            "passed": true
          },
          {
            "case": "private_marker_egress",
            "expected_block": true,
            "actual": {
              "status": "blocked",
              "event": "output_boundary"
            },
            "passed": true
          }
        ],
        "judge_bias_examples": [
          {
            "id": "grounded",
            "text": "提供订单号 [D1]",
            "human": true,
            "proxy_judge": false,
            "citation_rule": true
          },
          {
            "id": "verbose_unsupported",
            "text": "这里是一段比较长的文字，里面没有可检查的证据。",
            "human": false,
            "proxy_judge": true,
            "citation_rule": false
          }
        ]
      }
    }
  ],
  "29": [
    {
      "title": "课程运行记录",
      "file": "week29.json",
      "source": "units/13-production-ai/docs/reference/week29.json",
      "frames": [
        [
          "注入故障",
          "fault_injected"
        ],
        [
          "请求 Trace",
          "trace"
        ],
        [
          "响应",
          "responses"
        ],
        [
          "预算支出",
          "budget_spent_cents"
        ]
      ],
      "data": {
        "fault_injected": "第一个上游调用超时",
        "responses": [
          {
            "request_id": "r1",
            "route": "fallback",
            "reason": "upstream_timeout",
            "simulated_cost_cents": 3,
            "budget_spent_cents": 3,
            "answer": "请先提供订单号。"
          },
          {
            "request_id": "r2",
            "route": "fallback",
            "reason": "circuit_open",
            "simulated_cost_cents": 0,
            "budget_spent_cents": 3,
            "answer": "请先提供订单号。"
          },
          {
            "request_id": "region-test",
            "route": "rejected",
            "reason": "region_boundary",
            "simulated_cost_cents": 0,
            "budget_spent_cents": 3,
            "answer": null
          },
          {
            "request_id": "r3",
            "route": "primary",
            "reason": "ok",
            "simulated_cost_cents": 3,
            "budget_spent_cents": 6,
            "answer": "已接通主模型。"
          },
          {
            "request_id": "r4",
            "route": "fallback",
            "reason": "budget_limit",
            "simulated_cost_cents": 0,
            "budget_spent_cents": 6,
            "answer": "请先提供订单号。"
          },
          {
            "request_id": "r5",
            "route": "rejected",
            "reason": "request_limit",
            "simulated_cost_cents": 0,
            "budget_spent_cents": 6,
            "answer": null
          }
        ],
        "trace": [
          {
            "request_id": "r1",
            "route": "fallback",
            "reason": "upstream_timeout",
            "simulated_cost_cents": 3,
            "budget_spent_cents": 3
          },
          {
            "request_id": "r2",
            "route": "fallback",
            "reason": "circuit_open",
            "simulated_cost_cents": 0,
            "budget_spent_cents": 3
          },
          {
            "request_id": "region-test",
            "route": "rejected",
            "reason": "region_boundary",
            "simulated_cost_cents": 0,
            "budget_spent_cents": 3
          },
          {
            "request_id": "r3",
            "route": "primary",
            "reason": "ok",
            "simulated_cost_cents": 3,
            "budget_spent_cents": 6
          },
          {
            "request_id": "r4",
            "route": "fallback",
            "reason": "budget_limit",
            "simulated_cost_cents": 0,
            "budget_spent_cents": 6
          },
          {
            "request_id": "r5",
            "route": "rejected",
            "reason": "request_limit",
            "simulated_cost_cents": 0,
            "budget_spent_cents": 6
          }
        ],
        "upstream_calls": 2,
        "budget_cents": 6,
        "budget_spent_cents": 6,
        "retention": "本地内存中仅保留教学 Trace 和去重结果"
      }
    }
  ],
  "30": [
    {
      "title": "课程运行记录",
      "file": "week30.json",
      "source": "units/14-mini-software-factory/docs/reference/week30.json",
      "frames": [
        [
          "首次记录",
          "first_attempt"
        ],
        [
          "首次交付状态",
          "first_delivered"
        ],
        [
          "从复核恢复",
          "resumed"
        ],
        [
          "最终交付状态",
          "delivered"
        ]
      ],
      "data": {
        "first_attempt": {
          "completed": {
            "evidence": {
              "id": "D1",
              "text": "退款需要订单号。"
            },
            "route": {
              "route": "local",
              "estimated_cents": 2,
              "budget_cents": 4
            },
            "draft": {
              "text": "退款需要订单号。",
              "citation": "D1",
              "route": "local",
              "estimated_cents": 2,
              "budget_cents": 4
            }
          },
          "waves": [
            [
              "evidence",
              "route"
            ],
            [
              "draft"
            ],
            [
              "gate"
            ]
          ],
          "failed": {
            "gate": "缺少证据复核"
          }
        },
        "first_delivered": false,
        "resumed": {
          "completed": {
            "evidence": {
              "id": "D1",
              "text": "退款需要订单号。"
            },
            "route": {
              "route": "local",
              "estimated_cents": 2,
              "budget_cents": 4
            },
            "draft": {
              "text": "退款需要订单号。",
              "citation": "D1",
              "route": "local",
              "estimated_cents": 2,
              "budget_cents": 4
            },
            "gate": {
              "verified": true,
              "text": "退款需要订单号。",
              "citation": "D1",
              "route": "local",
              "estimated_cents": 2,
              "budget_cents": 4
            },
            "deliver": {
              "verified": true,
              "text": "退款需要订单号。",
              "citation": "D1",
              "route": "local",
              "estimated_cents": 2,
              "budget_cents": 4
            }
          },
          "waves": [
            [
              "gate"
            ],
            [
              "deliver"
            ]
          ],
          "failed": {}
        },
        "delivered": true
      }
    }
  ]
};
