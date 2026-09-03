#!/usr/bin/env python3
"""
CRAP score calculator (Change Risk Analyzer and Predictor).

CRAP(m) = complexity(m)^2 * (1 - coverage(m)/100)^3 + complexity(m)

A function with zero coverage gets a score that grows with the square of its
complexity. A fully-covered function's score collapses down to just its raw
complexity. This is deliberately unforgiving of untested branchy code, which
is exactly the kind of code an agent leaves behind when it's moving fast.

Usage:
    # Complexity only (no coverage data yet)
    python crap_score.py path/to/src

    # Complexity + coverage (recommended — generate coverage.json first:
    #   coverage run -m pytest && coverage json -o coverage.json)
    python crap_score.py path/to/src --coverage coverage.json

    # Fail (nonzero exit) if anything exceeds the threshold — wire this into
    # an agent loop: "keep working until this command exits 0"
    python crap_score.py path/to/src --coverage coverage.json --threshold 6

Requires: pip install radon --break-system-packages
"""
import argparse
import json
import sys
from pathlib import Path

try:
    from radon.complexity import cc_visit
except ImportError:
    print("Missing dependency. Run: pip install radon --break-system-packages", file=sys.stderr)
    sys.exit(2)


def load_coverage(coverage_json_path):
    """Return {filename: set(covered_line_numbers)} from a `coverage json` report."""
    if not coverage_json_path:
        return {}
    data = json.loads(Path(coverage_json_path).read_text())
    result = {}
    for filename, filedata in data.get("files", {}).items():
        result[filename] = set(filedata.get("executed_lines", []))
    return result


def function_coverage_pct(covered_lines, start, end):
    """% of lines in [start, end] that were executed, per the coverage report."""
    total = end - start + 1
    if total <= 0:
        return 100.0
    hit = sum(1 for ln in range(start, end + 1) if ln in covered_lines)
    return 100.0 * hit / total


def crap(complexity, coverage_pct):
    return (complexity ** 2) * ((1 - coverage_pct / 100) ** 3) + complexity


def is_test_file(f):
    return f.name.startswith("test_") or f.name.endswith("_test.py") or f.name == "conftest.py"


def analyze(src_path, coverage_map, include_tests=False):
    results = []
    src = Path(src_path)
    files = [src] if src.is_file() else sorted(src.rglob("*.py"))
    if not include_tests:
        files = [f for f in files if not is_test_file(f)]
    for f in files:
        try:
            code = f.read_text()
        except (UnicodeDecodeError, OSError):
            continue
        try:
            blocks = cc_visit(code)
        except SyntaxError:
            continue
        covered_lines = coverage_map.get(str(f), coverage_map.get(f.name, set()))
        for block in blocks:
            cov_pct = function_coverage_pct(covered_lines, block.lineno, block.endline) if covered_lines else 0.0
            score = crap(block.complexity, cov_pct)
            results.append({
                "file": str(f),
                "function": block.name,
                "line": block.lineno,
                "complexity": block.complexity,
                "coverage_pct": round(cov_pct, 1),
                "crap": round(score, 1),
            })
    return sorted(results, key=lambda r: -r["crap"])


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("path", help="File or directory to analyze")
    p.add_argument("--coverage", help="Path to a `coverage json` report (optional but recommended)")
    p.add_argument("--threshold", type=float, default=6.0,
                    help="CRAP score above this is flagged. Uncle Bob's rule of thumb: "
                         "~4 for human-written code, ~6-8 for agent-generated code you trust "
                         "to have a real test loop behind it. Default: 6")
    p.add_argument("--top", type=int, default=20, help="Show at most N worst offenders")
    p.add_argument("--include-tests", action="store_true", help="Also score test_*.py files")
    args = p.parse_args()

    coverage_map = load_coverage(args.coverage)
    if not coverage_map:
        print("(no coverage data supplied — every function scored as 0% covered; "
              "pass --coverage for a real signal)\n", file=sys.stderr)

    results = analyze(args.path, coverage_map, args.include_tests)
    offenders = [r for r in results if r["crap"] > args.threshold]

    print(f"{'CRAP':>7}  {'CC':>3}  {'COV%':>5}  FUNCTION (file:line)")
    print("-" * 70)
    for r in results[:args.top]:
        flag = "!!" if r["crap"] > args.threshold else "  "
        print(f"{flag}{r['crap']:>5.1f}  {r['complexity']:>3}  {r['coverage_pct']:>5.1f}  "
              f"{r['function']} ({r['file']}:{r['line']})")

    print(f"\n{len(offenders)} of {len(results)} functions exceed threshold {args.threshold}")

    if offenders:
        print("\nTo bring these down: split the function, invert a conditional into an "
              "early return, or extract branches into named helpers — then add tests until "
              "coverage_pct rises and the score falls out of the red.")
        sys.exit(1)
    sys.exit(0)


if __name__ == "__main__":
    main()
