import asyncio
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from mcp_lesson import demo
from mini_agent_runtime import run

if len(sys.argv) != 2 or sys.argv[1] not in {"20", "21", "22"}:
    raise SystemExit("用法: python examples/run.py 20|21|22")
week = int(sys.argv[1])
report = asyncio.run(demo()) if week == 22 else run(week)
out = ROOT / "results"
out.mkdir(exist_ok=True)
content = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
(out / f"week{week}.json").write_text(content, encoding="utf-8")
print(content, end="")
