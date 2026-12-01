import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from enterprise_rag import run

if len(sys.argv) != 2 or sys.argv[1] not in {"18", "19"}:
    raise SystemExit("用法: python examples/run.py 18|19")
out = ROOT / "results"
out.mkdir(exist_ok=True)
content = json.dumps(run(int(sys.argv[1])), ensure_ascii=False, indent=2) + "\n"
(out / f"week{sys.argv[1]}.json").write_text(content, encoding="utf-8")
print(content, end="")
