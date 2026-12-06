#!/usr/bin/env python3
"""OBSIDIAN doc verification: markdown links + mermaid block sanity."""
import re, sys, os

ROOT = "/home/z/my-project"
docs_files = ["README.md", "CONTRIBUTING.md", "CODE_OF_CONDUCT.md", "CHANGELOG.md"] + [
    os.path.join("docs", f) for f in sorted(os.listdir(os.path.join(ROOT, "docs")))
]

link_re = re.compile(r"\[[^\]]+\]\(([^)#\s]+)(?:#[^)]*)?\)")
fail = 0

# 1. Link check
for f in docs_files:
    path = os.path.join(ROOT, f)
    text = open(path, encoding="utf-8").read()
    for m in link_re.finditer(text):
        target = m.group(1)
        if target.startswith(("http://", "https://", "mailto:")):
            continue
        resolved = os.path.normpath(os.path.join(os.path.dirname(path), target))
        if not os.path.exists(resolved):
            print(f"  BROKEN LINK in {f}: {target}")
            fail += 1

# 2. Mermaid block sanity
def mermaid_sanity(block: str, where: str):
    issues = []
    depth = 0
    in_quote = False
    for ch in block:
        if ch == '"':
            in_quote = not in_quote
        elif not in_quote and ch == "{":
            depth += 1
        elif not in_quote and ch == "}":
            depth -= 1
    if depth != 0:
        issues.append(f"unbalanced braces (depth {depth})")
    if in_quote:
        issues.append("unbalanced quotes")
    # every node label with parentheses must be inside quotes
    for line in block.splitlines():
        s = line.strip()
        if not s or s.startswith("%%"):
            continue
        # quote-count parity per line (labels can span lines rarely; flag odd counts)
        if s.count('"') % 2 != 0:
            issues.append(f"odd quote count on line: {s[:60]}")
        # unquoted parens inside [ ] labels are a classic renderer break
        if re.search(r'\[[^\]"]*\([^)"]*\)[^\]"]*\]', s):
            issues.append(f"possible unquoted parens in label: {s[:60]}")
    return issues

total_diagrams = 0
for f in docs_files:
    path = os.path.join(ROOT, f)
    text = open(path, encoding="utf-8").read()
    for i, block in enumerate(re.findall(r"```mermaid\n(.*?)```", text, re.S)):
        total_diagrams += 1
        issues = mermaid_sanity(block, f"{f}#{i+1}")
        for issue in issues:
            print(f"  MERMAID ISSUE in {f} (diagram {i+1}): {issue}")
            fail += 1

print(f"docs files checked: {len(docs_files)}")
print(f"mermaid diagrams:   {total_diagrams}")
print("ALL DOC CHECKS PASSED" if fail == 0 else f"{fail} ISSUES FOUND")
sys.exit(1 if fail else 0)
