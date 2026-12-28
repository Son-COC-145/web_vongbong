"""Đọc cảnh múa rối ở trang 1 của image/web.pdf và để PDF tự vẽ từng lớp. Dùng chung cho hero-scene.py và puppet-parts.py.

File gốc chỉ được đọc, mọi thay đổi nằm trong bộ nhớ.
Cần: python -m pip install pymupdf pillow
"""
import re

import pymupdf
from PIL import Image

ZOOM = 2
TOP = 146  # đỉnh của cảnh trong PDF

source = pymupdf.open("image/web.pdf")
source.select([0])
data = source.tobytes(garbage=3)


def read(page):
    content = re.sub(r"(?s)\bBT\b.*?\bET\b", "", page.read_contents().decode("latin1"))
    return content, list(re.finditer(r"/(?:Im|Fm)\d+ Do|/Sh\d+ sh|(?<=\s)(?:f\*?|S|s)(?=\s)", content))


names = [paint.group(0) for paint in read(source[0])[1]]
at = {name[1:4]: index for index, name in enumerate(names) if name.startswith("/Im")}
# Mảng màu trong PDF không có tên, nhận ra theo vị trí so với ảnh đứng cạnh trong thứ tự vẽ
groups = {
    "horse": {at["Im0"]},
    "ring": {at["Im1"], len(names) - 1},
    "hill": {at["Im0"] - 2, at["Im1"] + 1, at["Im1"] + 2, at["Im2"], at["Im3"] + 1},
    "lute": {at["Im3"]},
    "fan": {at["Im4"] - 1, at["Im4"]},
    "fiddle": {at["Im5"]},
    "arch": {at["Im0"] - 1, at["Im6"]},
    "drum": {at["Im7"]},
}


def render(keep):
    """Để PDF tự vẽ, chỉ giữ các thao tác trong keep."""
    doc = pymupdf.open("pdf", data)
    page = doc[0]
    content, paints = read(page)
    result, last = [], 0
    for index, paint in enumerate(paints):
        result.append(content[last : paint.start()])
        last = paint.end()
        if index in keep:
            result.append(paint.group(0))
        elif not paint.group(0).startswith("/"):
            result.append("n")
    result.append(content[last:])
    first, *rest = page.get_contents()
    doc.update_stream(first, "".join(result).encode("latin1"))
    for xref in rest:
        doc.update_stream(xref, b" ")
    pixmap = page.get_pixmap(matrix=pymupdf.Matrix(ZOOM, ZOOM), alpha=True, clip=pymupdf.Rect(0, TOP, 1920, 1080))
    return Image.frombytes("RGBa", (pixmap.width, pixmap.height), pixmap.samples).convert("RGBA")


def merge(*names):
    return render(set().union(*(groups[name] for name in names)))
