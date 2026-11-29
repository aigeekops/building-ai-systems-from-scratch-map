"""第 23–25 周，读取证据、限制动作，以及复用回归集对照 Harness。"""

import difflib
import json
import subprocess
import sys
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent
COMMANDS = frozenset({"list", "write-report", "sleep"})


def project_path(root, relative):
    base = Path(root).resolve(strict=True)
    candidate = (base / relative).resolve()
    try:
        candidate.relative_to(base)
    except ValueError as error:
        raise PermissionError("路径超出已授权工作目录") from error
    return candidate


def explain_issue(root=ROOT / "docs/fixture_repo"):
    issue = project_path(root, "ISSUE-01.md").read_text(encoding="utf-8")
    source = project_path(root, "counter.py").read_text(encoding="utf-8")
    changed = source.replace("max(1, count)", "max(0, count)")
    diff = "".join(difflib.unified_diff(source.splitlines(keepends=True), changed.splitlines(keepends=True),
                                    fromfile="a/counter.py", tofile="b/counter.py"))
    return {"issue": issue.splitlines()[0], "answer": "counter.py 第 2 行把最小值设成 1，空结果被抬成一条。",
            "expected": {"zero": 0, "positive": 4}, "diff": diff,
            "trace": [{"phase": "read", "file": "ISSUE-01.md"}, {"phase": "read", "file": "counter.py"},
                      {"phase": "propose", "modified_workspace": False}]}


def worker(root, action, relative):
    if action == "sleep":
        time.sleep(2)
    elif action == "list":
        print(json.dumps(sorted(path.name for path in root.iterdir())))
    elif action == "write-report":
        project_path(root, relative).write_text("verified\n", encoding="utf-8")


def execute(root, action, relative="report.txt", *, timeout=2):
    if action not in COMMANDS:
        return {"action": action, "status": "blocked", "reason": "command"}
    try:
        project_path(root, relative)
    except PermissionError:
        return {"action": action, "status": "blocked", "reason": "path"}
    try:
        outcome = subprocess.run(
            [sys.executable, str(Path(__file__).resolve()), "--worker", action, relative],
            cwd=root, env={"PYTHONUTF8": "1"}, capture_output=True, text=True, timeout=timeout, check=False,
        )
    except subprocess.TimeoutExpired:
        return {"action": action, "status": "timeout"}
    return {"action": action, "status": "ok" if outcome.returncode == 0 else "failed",
            "stdout": outcome.stdout.strip()}


def sandbox_report():
    with tempfile.TemporaryDirectory() as temp:
        root = Path(temp) / "workspace"
        root.mkdir()
        results = [execute(root, "write-report"), execute(root, "unknown"),
                   execute(root, "write-report", "../outside.txt"),
                   execute(root, "sleep", timeout=0.12)]
        return {"calls": results, "files": sorted(path.name for path in root.iterdir()),
                "outside_written": (root.parent / "outside.txt").exists()}


def compare_harnesses():
    sys.path.insert(0, str(ROOT.parent / "10-mini-agent-runtime"))
    from mini_agent_runtime import regression

    baseline, recovered = regression(False), regression(True)
    return {
        "model": "第 20 周固定脚本", "cases": len(baseline),
        "fail_fast_passed": sum(case["passed"] for case in baseline.values()),
        "validation_feedback_passed": sum(case["passed"] for case in recovered.values()),
        "changed": {name: {"before": baseline[name]["trace"], "after": recovered[name]["trace"]}
                    for name in baseline if baseline[name]["passed"] != recovered[name]["passed"]},
    }


def report(week):
    return {23: explain_issue, 24: sandbox_report, 25: compare_harnesses}[week]()


if __name__ == "__main__" and len(sys.argv) == 4 and sys.argv[1] == "--worker":
    worker(Path.cwd(), sys.argv[2], sys.argv[3])
