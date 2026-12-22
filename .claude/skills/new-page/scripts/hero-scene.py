# Tách cảnh múa rối ở trang 1 của image/web.pdf thành một ảnh nền trong suốt, xuất vào src/assets/home/.
# Dùng: python .claude/skills/new-page/scripts/hero-scene.py
#
# Không ghép từ các ảnh nhúng: PDF trộn màu theo CMYK và có khung cắt riêng, ghép lại bên ngoài sẽ sai màu
# vòng vàng và lộ phần ngựa bị che. Vì vậy để chính PDF vẽ cảnh, chỉ tắt nền, chữ và logo.
# File gốc chỉ được đọc, mọi thay đổi nằm trong bộ nhớ.
# Cần: python -m pip install pymupdf pillow
import re

import pymupdf
from PIL import Image, ImageDraw

ZOOM = 2
TOP = 146  # đỉnh của cảnh trong PDF
# Mảng hồng vẽ thêm về bên trái, ngoài khung thiết kế, cho cửa sổ dẹt hơn 16:9
EXTRA = 700
PINK = (237, 26, 113, 255)

doc = pymupdf.open("image/web.pdf")
page = doc[0]
content = re.sub(r"(?s)\bBT\b.*?\bET\b", "", page.read_contents().decode("latin1"))
paints = list(re.finditer(r"/(?:Im|Fm)\d+ Do|/Sh\d+ sh|(?<=\s)(?:f\*?|S|s)(?=\s)", content))
names = [paint.group(0) for paint in paints]
at = {name[1:4]: index for index, name in enumerate(names) if name.startswith("/Im")}
# Mảng màu trong PDF không có tên, nhận ra theo vị trí so với ảnh đứng cạnh trong thứ tự vẽ
shapes = {at["Im0"] - 2, at["Im0"] - 1, at["Im1"] + 1, at["Im1"] + 2, at["Im3"] + 1, at["Im4"] - 1, len(names) - 1}
keep = shapes | set(at.values())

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
scene = Image.frombytes("RGBa", (pixmap.width, pixmap.height), pixmap.samples).convert("RGBA")
canvas = Image.new("RGBA", (scene.width + EXTRA * ZOOM, scene.height), (*PINK[:3], 0))


def curve(p0, p1, p2, p3, steps=80):
    for step in range(steps + 1):
        t = step / steps
        yield tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t**3 * d for a, b, c, d in zip(p0, p1, p2, p3))


# Đường viền nối tiếp mảng hồng tại mép trái (x = 0, y = 221) rồi thoải dần
hill = [(2, 1080), (2, 221), *curve((0, 221), (-90, 205), (-230, 330), (-420, 360)), *curve((-420, 360), (-520, 375), (-620, 380), (-700, 380)), (-700, 1080)]
big = Image.new("L", (canvas.width * 2, canvas.height * 2), 0)
ImageDraw.Draw(big).polygon([((x + EXTRA) * ZOOM * 2, (y - TOP) * ZOOM * 2) for x, y in hill], fill=255)
canvas.paste(PINK, (0, 0), big.resize(canvas.size, Image.LANCZOS).crop((0, 0, *canvas.size)))
patch = Image.new("RGBA", canvas.size, (*PINK[:3], 0))
patch.paste(scene, (EXTRA * ZOOM, 0))
canvas.alpha_composite(patch)

canvas = canvas.convert("RGBa")
for width in (1310, 2620, 3930):
    height = round(canvas.height * width / canvas.width)
    file = f"src/assets/home/scene-{width}.webp"
    canvas.resize((width, height), Image.LANCZOS).convert("RGBA").save(file, quality=84, alpha_quality=92, method=5)
    print(file, f"{width}x{height}")
