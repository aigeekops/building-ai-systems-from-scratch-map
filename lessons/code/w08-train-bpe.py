"""在「我想」小语料上训练 BPE，再复跑编码和解码。"""

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from bpe import BOS_ID, EOS_ID, FIRST_LEARNED_ID, BPETokenizer, count_pairs, merge_pair


def make_report():
    corpus = (ROOT / "docs/corpus.txt").read_text(encoding="utf-8").splitlines()
    tokenizer = BPETokenizer.train(corpus)
    sequences = [list(text) for text in corpus]
    rounds = []
    for rule in tokenizer.merges:
        counts = count_pairs(sequences)
        ranked = sorted(counts.items(), key=lambda item: (-item[1], item[0]))
        sequences = [merge_pair(symbols, rule.pair) for symbols in sequences]
        rounds.append({
            "pair_counts": [{"pair": pair, "count": count} for pair, count in ranked],
            "merged_pair": rule.pair,
            "new_token": rule.token,
            "count": rule.count,
            "sequences_after_merge": sequences,
        })

    examples = []
    for text, add_special in (("我想吃饭", False), ("我想学\n我想🥟", False), ("我想吃饭", True)):
        ids = tokenizer.encode(text, add_special_tokens=add_special)
        decoded = tokenizer.decode(ids)
        assert decoded == text
        examples.append({
            "text": text,
            "tokens": tokenizer.tokenize(text),
            "add_special_tokens": add_special,
            "ids": ids,
            "decoded": decoded,
        })

    return {
        "corpus": corpus,
        "rounds": rounds,
        "byte_ids": [0, 255],
        "special_ids": {"BOS": BOS_ID, "EOS": EOS_ID},
        "learned_vocabulary": [
            {"id": token_id, "token": token}
            for token_id, token in enumerate(tokenizer.learned_tokens, FIRST_LEARNED_ID)
        ],
        "examples": examples,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output", type=Path, default=Path("results/bpe.json"))
    output = parser.parse_args().output

    report = make_report()
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    for index, step in enumerate(report["rounds"], start=1):
        print(f"第 {index} 轮 {step['merged_pair']} → {step['new_token']}（出现 {step['count']} 次）")
    for example in report["examples"]:
        print(f"{example['text']!r} → {example['ids']} → {example['decoded']!r}")
    print(f"完整记录写入 {output}")


if __name__ == "__main__":
    main()
