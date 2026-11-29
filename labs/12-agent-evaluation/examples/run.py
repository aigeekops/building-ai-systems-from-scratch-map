import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from agent_evaluation import evaluation_report, redteam_report

if len(sys.argv) != 2 or sys.argv[1] not in {"27", "28"}:
    raise SystemExit("用法: python examples/run.py 27|28")
report = evaluation_report() if sys.argv[1] == "27" else redteam_report()
out = ROOT / "results"
out.mkdir(exist_ok=True)
content = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
(out / f"week{sys.argv[1]}.json").write_text(content, encoding="utf-8")
print(content, end="")
