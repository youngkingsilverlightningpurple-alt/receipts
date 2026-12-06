# -*- coding: utf-8 -*-
"""Merge cover + body into the final audit report PDF."""
from pypdf import PdfReader, PdfWriter

A4_W, A4_H = 595.28, 841.89

def normalize_page_to_a4(page):
    box = page.mediabox
    w, h = float(box.width), float(box.height)
    if abs(w - A4_W) > 0.3 or abs(h - A4_H) > 0.3:
        page.scale_to(A4_W, A4_H)
    return page

writer = PdfWriter()
cover_page = PdfReader("/tmp/lockdown-cover.pdf").pages[0]
writer.add_page(normalize_page_to_a4(cover_page))
for page in PdfReader("/tmp/lockdown-body.pdf").pages:
    writer.add_page(normalize_page_to_a4(page))
writer.add_metadata({
    "/Title": "Receipts · OPERATION LOCKDOWN 完成度审计与证据报告",
    "/Author": "Z.ai",
    "/Creator": "Z.ai",
    "/Subject": "冠军锁定冲刺完成度审计：路由、引擎、适配器、运动智能、性能与故障模拟的实测证据",
})
out = "/home/z/my-project/download/Receipts-Operation-Lockdown-审计与证据报告.pdf"
with open(out, "wb") as f:
    writer.write(f)
print("merged ->", out)
