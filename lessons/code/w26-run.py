import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from software_factory import atomic_json, delivery, orchestration

if len(sys.argv) != 2 or sys.argv[1] not in {"26", "30"}:
    raise SystemExit("用法: python examples/run.py 26|30")
out = ROOT / "results"
report = orchestration() if sys.argv[1] == "26" else delivery(out / "week30-deliverable.json")
report_file = out / f"week{sys.argv[1]}.json"
atomic_json(report_file, report)
print(report_file.read_text(encoding="utf-8"), end="")
