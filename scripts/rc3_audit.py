#!/usr/bin/env python3
"""RC-3 design-system audit: extract spacing/color/radius/type/motion/icon usage."""
import re, os, collections, json

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIRS = ["app", "components", "lib"]
EXT = (".tsx", ".ts", ".css")

files = []
for d in DIRS:
    for base, _, fns in os.walk(os.path.join(ROOT, d)):
        for fn in fns:
            if fn.endswith(EXT):
                files.append(os.path.join(base, fn))

data = collections.defaultdict(lambda: collections.Counter())
loc = collections.Counter()

# Tailwind spacing scale multiples (rem): 0.25 steps
def spacing_bucket(px):
    rem = px / 4.0  # tailwind unit
    return rem

for f in files:
    rel = os.path.relpath(f, ROOT)
    src = open(f, encoding="utf-8").read()
    loc[rel] = src.count("\n")

    # arbitrary pixel values  text-[13px], px-[34px], gap-[9px], w-[213px] ...
    for m in re.finditer(r'(?:p|m|gap|w|h|top|left|right|bottom|inset|space)[trblxy]?-\[(\d+)px\]', src):
        data["arbitrary_spacing"][f"{m.group(1)}px"] += 1
    # text sizes arbitrary
    for m in re.finditer(r'text-\[(\d+(?:\.\d+)?)px\]', src):
        data["font_sizes"][m.group(1)] += 1
    # text sizes standard
    for m in re.finditer(r'\btext-(?:xs|sm|base|lg|xl|2xl|3xl|4xl|5xl|6xl|7xl|8xl|9xl)\b', src):
        data["font_std"][m.group(1)] += 1
    # radii
    for m in re.finditer(r'\brounded(?:-(?:none|sm|md|lg|xl|2xl|3xl|full))?\b', src):
        data["radii"][m.group(0)] += 1
    for m in re.finditer(r'rounded-\[(\d+)px\]', src):
        data["radii_arbitrary"][m.group(1) + "px"] += 1
    # raw colors (hex)
    for m in re.finditer(r'#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3}\b', src):
        data["hex_colors"][m.group(0).lower()] += 1
    # rgba colors
    for m in re.finditer(r'rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+(?:\s*,\s*[\d.]+)?\s*\)', src):
        data["rgba_colors"][m.group(0)] += 1
    # durations
    for m in re.finditer(r'duration:\s*([\d.]+)', src):
        data["durations"][m.group(1)] += 1
    for m in re.finditer(r'\bduration-(\d+)\b', src):
        data["durations_tw"][m.group(1)] += 1
    # easings
    for m in re.finditer(r'ease:\s*"([^"]+)"', src):
        data["easings"][m.group(1)] += 1
    for m in re.finditer(r'\bease-(?:linear|in|out|in-out)\b', src):
        data["easings_tw"][m.group(0)] += 1
    # stroke widths
    for m in re.finditer(r'strokeWidth=\{?([\d.]+)', src):
        data["strokes"][m.group(1)] += 1
    # opacity modifiers on text colors (washed-out audit)
    for m in re.finditer(r'text-white/(\[?[\d.]+\]?)', src):
        data["text_white_opacity"][m.group(1)] += 1
    # z-index
    for m in re.finditer(r'\bz-\[(\d+)\]|\bz-(\d+)\b', src):
        data["z"][m.group(1) or m.group(2)] += 1

out = {}
for k in sorted(data):
    out[k] = dict(data[k].most_common(40))

print(json.dumps(out, indent=1))
print("\n=== file count:", len(files), "total LOC:", sum(loc.values()))
