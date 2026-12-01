import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from production_ai import outage_report

out = ROOT / "results"
out.mkdir(exist_ok=True)
content = json.dumps(outage_report(), ensure_ascii=False, indent=2) + "\n"
(out / "week29.json").write_text(content, encoding="utf-8")
print(content, end="")
