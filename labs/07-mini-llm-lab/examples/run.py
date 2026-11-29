import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from mini_llm_lab import write_report

if len(sys.argv) != 2 or sys.argv[1] not in {"12", "13", "14", "15"}:
    raise SystemExit("用法: python examples/run.py 12|13|14|15")
write_report(int(sys.argv[1]), ROOT / "results")
