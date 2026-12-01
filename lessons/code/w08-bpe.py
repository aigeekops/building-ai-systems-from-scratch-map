"""用字符训练 BPE，用 UTF-8 字节保留词表外字符。"""

from collections import Counter
from dataclasses import dataclass

BOS_ID = 256
EOS_ID = 257
FIRST_LEARNED_ID = 258


def count_pairs(sequences):
    """逐条文本统计相邻符号对，文本边界不参与配对。"""
    counts = Counter()
    for symbols in sequences:
        counts.update(zip(symbols, symbols[1:]))
    return counts


def merge_pair(symbols, pair):
    """在一条序列中从左到右合并一对符号，每个符号只用一次。"""
    joined = pair[0] + pair[1]
    result = []
    index = 0
    while index < len(symbols):
        if index + 1 < len(symbols) and (symbols[index], symbols[index + 1]) == pair:
            result.append(joined)
            index += 2
        else:
            result.append(symbols[index])
            index += 1
    return result


@dataclass(frozen=True)
class MergeRule:
    pair: tuple[str, str]
    count: int

    @property
    def token(self):
        return self.pair[0] + self.pair[1]


class BPETokenizer:
    def __init__(self, characters, merges):
        self.merges = tuple(merges)
        tokens = sorted(characters)
        tokens.extend(rule.token for rule in self.merges)
        self.learned_tokens = tuple(dict.fromkeys(tokens))
        self._ids = {
            token: FIRST_LEARNED_ID + index for index, token in enumerate(self.learned_tokens)
        }

    @classmethod
    def train(cls, corpus, *, max_merges=6, min_frequency=2):
        if isinstance(corpus, str):
            raise TypeError("语料应是多条文本，例如 [text]")
        if max_merges < 0 or min_frequency < 1:
            raise ValueError("max_merges 不能小于 0，min_frequency 至少为 1")

        sequences = []
        characters = set()
        for text in corpus:
            if not isinstance(text, str):
                raise TypeError("每条训练文本都必须是字符串")
            symbols = list(text)
            sequences.append(symbols)
            characters.update(symbols)

        merges = []
        for _ in range(max_merges):
            counts = count_pairs(sequences)
            if not counts:
                break
            # 次数降序，同频时按符号对的 Unicode 字典序取第一名。
            pair, frequency = min(counts.items(), key=lambda item: (-item[1], item[0]))
            if frequency < min_frequency:
                break
            merges.append(MergeRule(pair, frequency))
            sequences = [merge_pair(symbols, pair) for symbols in sequences]

        return cls(characters, merges)

    def tokenize(self, text):
        """按训练得到的顺序应用合并规则，返回文本符号。"""
        if not isinstance(text, str):
            raise TypeError("待编码文本必须是字符串")
        symbols = list(text)
        for rule in self.merges:
            symbols = merge_pair(symbols, rule.pair)
        return symbols

    def encode(self, text, *, add_special_tokens=False):
        ids = []
        for symbol in self.tokenize(text):
            token_id = self._ids.get(symbol)
            if token_id is None:
                ids.extend(symbol.encode("utf-8"))
            else:
                ids.append(token_id)
        return [BOS_ID, *ids, EOS_ID] if add_special_tokens else ids

    def decode(self, ids):
        data = bytearray()
        for token_id in ids:
            if not isinstance(token_id, int):
                raise TypeError("token ID 必须是整数")
            if 0 <= token_id < 256:
                data.append(token_id)
            elif token_id in (BOS_ID, EOS_ID):
                continue
            elif FIRST_LEARNED_ID <= token_id < FIRST_LEARNED_ID + len(self.learned_tokens):
                symbol = self.learned_tokens[token_id - FIRST_LEARNED_ID]
                data.extend(symbol.encode("utf-8"))
            else:
                raise ValueError(f"未知 token ID {token_id}")
        return data.decode("utf-8")
