"""第 26、30 周，冲突可见、失败可重试的交付流水线。"""

import json
import tempfile
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from pathlib import Path
from typing import Callable


@dataclass(frozen=True)
class Task:
    name: str
    dependencies: tuple[str, ...]
    writes: frozenset[str]
    work: Callable


def atomic_json(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=path.parent, delete=False) as file:
        temporary = Path(file.name)
    try:
        temporary.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        temporary.replace(path)
    finally:
        temporary.unlink(missing_ok=True)


def run_tasks(tasks, checkpoint, *, max_workers=2):
    names = {task.name for task in tasks}
    if len(names) != len(tasks) or max_workers < 1:
        raise ValueError("任务 ID 必须唯一，工作线程数必须大于零")
    reachable = set()
    while reachable != names:
        ready = {task.name for task in tasks if set(task.dependencies) <= reachable}
        if ready <= reachable:
            raise ValueError("存在循环依赖或找不到依赖任务")
        reachable.update(ready)
    done = json.loads(checkpoint.read_text(encoding="utf-8")) if checkpoint.exists() else {}
    if not isinstance(done, dict) or not done.keys() <= names or any(
        task.name in done and not set(task.dependencies) <= done.keys() for task in tasks
    ):
        raise ValueError("检查点与任务图不匹配")
    waves = []
    with ThreadPoolExecutor(max_workers=max_workers) as pool:
        while done.keys() != names:
            batch, reserved = [], set()
            for task in tasks:
                if task.name in done or not set(task.dependencies) <= done.keys() or task.writes & reserved:
                    continue
                batch.append(task)
                reserved.update(task.writes)
                if len(batch) == max_workers:
                    break
            waves.append([task.name for task in batch])
            jobs = [(task, pool.submit(task.work, {dep: done[dep] for dep in task.dependencies}))
                    for task in batch]
            errors = {}
            for task, job in jobs:
                try:
                    done[task.name] = job.result()
                except Exception as error:
                    errors[task.name] = str(error)
            atomic_json(checkpoint, done)
            if errors:
                return {"completed": done, "waves": waves, "failed": errors}
    return {"completed": done, "waves": waves, "failed": {}}


def orchestration():
    transient = [True]

    def check(values):
        if transient[0]:
            raise RuntimeError("模拟校验暂不可用")
        return {"sum": values["data"] + values["index"]}

    tasks = [
        Task("data", (), frozenset({"index.json"}), lambda _: 2),
        Task("index", (), frozenset({"index.json"}), lambda _: 3),
        Task("instructions", (), frozenset({"brief.json"}), lambda _: "核对数据"),
        Task("check", ("data", "index", "instructions"), frozenset(), check),
    ]
    with tempfile.TemporaryDirectory() as directory:
        checkpoint = Path(directory) / "jobs.json"
        first = run_tasks(tasks, checkpoint)
        transient[0] = False
        second = run_tasks(tasks, checkpoint)
    return {"first_attempt": first, "resumed": second}


def delivery(output):
    approved = [False]
    budget = 4

    def choose_route(_):
        quotes = [("accelerated", 7), ("local", 2)]
        name, price = next((item for item in quotes if item[1] <= budget), ("manual", 0))
        return {"route": name, "estimated_cents": price, "budget_cents": budget}

    def gate(values):
        if not approved[0]:
            raise RuntimeError("缺少证据复核")
        draft = values["draft"]
        if draft["citation"] != "D1" or draft["estimated_cents"] > budget:
            raise RuntimeError("证据或预算校验失败")
        return {"verified": True, **draft}

    tasks = [
        Task("evidence", (), frozenset({"source"}), lambda _: {"id": "D1", "text": "退款需要订单号。"}),
        Task("route", (), frozenset({"budget"}), choose_route),
        Task("draft", ("evidence", "route"), frozenset({"draft"}), lambda state: {
            "text": state["evidence"]["text"], "citation": state["evidence"]["id"], **state["route"],
        }),
        Task("gate", ("draft",), frozenset(), gate),
        Task("deliver", ("gate",), frozenset({"result"}), lambda state: state["gate"]),
    ]
    with tempfile.TemporaryDirectory() as directory:
        checkpoint = Path(directory) / "jobs.json"
        first = run_tasks(tasks, checkpoint)
        first_delivered = "deliver" in first["completed"]
        approved[0] = True
        second = run_tasks(tasks, checkpoint)
    if "deliver" in second["completed"]:
        atomic_json(output, second["completed"]["deliver"])
    return {"first_attempt": first, "first_delivered": first_delivered,
            "resumed": second, "delivered": "deliver" in second["completed"]}
