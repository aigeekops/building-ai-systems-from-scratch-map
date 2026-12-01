"""第 18–19 周，可离线核对的检索、引用和排序评估。"""

import json
import math
import unicodedata
from collections import Counter
from pathlib import Path


def vector_demo():
    query = (1, 0)
    vectors = {"A": (4, 3), "B": (2, 0)}
    return {
        name: {"dot": sum(x * y for x, y in zip(query, value)),
               "norm": math.hypot(*value), "cosine": value[0] / math.hypot(*value)}
        for name, value in vectors.items()
    }


def normalize(text):
    return "".join(char for char in unicodedata.normalize("NFKC", text).casefold() if char.isalnum())


def bigrams(text):
    terms = normalize(text)
    return Counter(a + b for a, b in zip(terms, terms[1:]))


def rank(question, corpus, *, rerank=False):
    query = normalize(question)
    query_terms = bigrams(query)
    ranked = []
    for doc in corpus:
        document_terms = bigrams(doc["title"]) + bigrams(doc["text"])
        score = sum(document_terms[term] * occurrence for term, occurrence in query_terms.items())
        if score:
            title = normalize(doc["title"])
            phrase = max((size for size in range(2, min(len(query), len(title)) + 1)
                          if query[:size] in title), default=0)
            ranked.append({"id": doc["id"], "title": doc["title"], "score": score,
                           "prefix_match": phrase, "text": doc["text"]})
    ranked.sort(key=lambda item: (-item["prefix_match"] if rerank else 0, -item["score"], item["id"]))
    return ranked


def answer(question, corpus):
    found = rank(question, corpus, rerank=True)
    if not found:
        return {"answer": "资料中找不到对应说明。", "citations": []}
    evidence = found[0]
    return {"answer": f'{evidence["text"]} [{evidence["id"]}]',
            "citations": [{"id": evidence["id"], "title": evidence["title"], "evidence": evidence["text"]}]}


def evaluate(queries, corpus, *, rerank=False, k=1):
    details = []
    for item in queries:
        ordered = [doc["id"] for doc in rank(item["question"], corpus, rerank=rerank)]
        expected = set(item["relevant"])
        if not expected:
            raise ValueError("Recall 的分母需要至少一个相关文档")
        recall = len(expected.intersection(ordered[:k])) / len(expected)
        rr = next((1 / (i + 1) for i, doc in enumerate(ordered) if doc in expected), 0)
        details.append({"question": item["question"], "gold": sorted(expected), "retrieved": ordered,
                        "recall": recall, "reciprocal_rank": rr})
    return {"k": k, "queries": len(details), "mean_recall": sum(d["recall"] for d in details) / len(details),
            "mean_reciprocal_rank": sum(d["reciprocal_rank"] for d in details) / len(details), "details": details}


def get_fixture():
    return json.loads((Path(__file__).resolve().parent / "docs/fixtures.json").read_text(encoding="utf-8"))


def run(week):
    fixture = get_fixture()
    corpus = fixture["corpus"]
    if week == 18:
        return {"vectors": vector_demo(), "retrieval_hit": answer("退款到账要多久", corpus),
                "no_evidence": answer("如何连接蓝牙耳机", corpus)}
    return {"baseline": evaluate(fixture["queries"], corpus),
            "reranked": evaluate(fixture["queries"], corpus, rerank=True)}
