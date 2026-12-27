# Tách cảnh múa rối ở trang 1 của image/web.pdf thành các ảnh nền trong suốt, xuất vào src/assets/home/.
# Dùng: python .claude/skills/new-page/scripts/hero-scene.py
#
# Cảnh gồm ba lớp chồng nhau: scene-back-*, rối kéo nhị (intro/fiddle-*, luôn lắc nhẹ), scene-front-*.
#
# Không ghép từ các ảnh nhúng: PDF trộn màu theo CMYK và có khung cắt riêng, ghép lại bên ngoài sẽ sai màu
# vòng vàng và lộ phần ngựa bị che. Vì vậy để chính PDF vẽ cảnh, chỉ tắt nền, chữ và logo.
# File gốc chỉ được đọc, mọi thay đổi nằm trong bộ nhớ.
# Cần: python -m pip install pymupdf pillow
import re

import pymupdf
from PIL import Image, ImageChops, ImageDraw

ZOOM = 2
TOP = 146  # đỉnh của cảnh trong PDF
# Mảng hồng vẽ thêm về bên trái, ngoài khung thiết kế, cho cửa sổ dẹt hơn 16:9
EXTRA = 700
PINK = (237, 26, 113, 255)

# Các lớp cho hiệu ứng mở trang, từ sau ra trước: tên -> bề rộng xuất ra so với đơn vị PDF.
# Bố cục cuối là scene-back-*, scene-front-* và lớp fiddle; các lớp còn lại chỉ hiện trong lúc hình đang bay vào.
LAYERS = ("horse", "ring", "hill", "lute", "fan", "fiddle", "arch", "drum")
LAYER_SCALES = {"small": 0.6, "large": 1.25}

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


def curve(p0, p1, p2, p3, steps=80):
    for step in range(steps + 1):
        t = step / steps
        yield tuple((1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t**3 * d for a, b, c, d in zip(p0, p1, p2, p3))


# Đường viền nối tiếp mảng hồng tại mép trái (x = 0, y = 221) rồi thoải dần
hill = [(2, 1080), (2, 221), *curve((0, 221), (-90, 205), (-230, 330), (-420, 360)), *curve((-420, 360), (-520, 375), (-620, 380), (-700, 380)), (-700, 1080)]


def extend(scene):
    """Thêm khoảng trống bên trái khung thiết kế và vẽ mảng hồng nối dài vào đó."""
    size = (scene.width + EXTRA * ZOOM, scene.height)
    big = Image.new("L", (size[0] * 2, size[1] * 2), 0)
    ImageDraw.Draw(big).polygon([((x + EXTRA) * ZOOM * 2, (y - TOP) * ZOOM * 2) for x, y in hill], fill=255)
    canvas = Image.new("RGBA", size, (*PINK[:3], 0))
    canvas.paste(PINK, (0, 0), big.resize(size, Image.LANCZOS))
    patch = Image.new("RGBA", size, (*PINK[:3], 0))
    patch.paste(scene, (EXTRA * ZOOM, 0))
    canvas.alpha_composite(patch)
    return canvas


def finish_arc(layer):
    """Trong PDF, cung hồng trong lòng vòng vàng trái bị cắt răng cưa ngay sau lưng cô múa quạt.
    Vẽ nốt cho thành vành khuyết, để lúc hình đang bay vào không lộ vết cắt; ở vị trí cuối phần này bị che."""
    fine = ZOOM * 2
    to_px = lambda x, y, radius: [(x - radius) * fine, (y - TOP - radius) * fine, (x + radius) * fine, (y - TOP + radius) * fine]
    mask = Image.new("L", (layer.width * 2, layer.height * 2), 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse(to_px(362, 772, 150), fill=255)
    draw.ellipse(to_px(409, 756, 88), fill=0)
    draw.rectangle((0, 0, 380 * fine, mask.height), fill=0)
    draw.rectangle((0, 0, mask.width, (780 - TOP) * fine), fill=0)
    base = Image.new("RGBA", layer.size, (*PINK[:3], 0))
    base.paste(PINK, (0, 0), mask.resize(layer.size, Image.LANCZOS))
    base.alpha_composite(layer)
    return base


def export(image, file, width, height, quality):
    image.convert("RGBa").resize((width, height), Image.LANCZOS).convert("RGBA").save(file, quality=quality, alpha_quality=92, method=5)
    print(file, f"{width}x{height}")


def merge(*names):
    return render(set().union(*(groups[name] for name in names)))


back = extend(merge("horse", "ring", "hill", "lute", "fan"))
for width in (1310, 2620, 3930):
    export(back, f"src/assets/home/scene-back-{width}.webp", width, round(back.height * width / back.width), 84)

# Phần che trước rối kéo nhị
front = merge("arch", "drum")
box = front.getchannel("A").point(lambda alpha: 255 if alpha > 2 else 0).getbbox()
front_crop = front.crop(box)
for scale in (0.5, 1, 1.5):
    width, height = (round(value / ZOOM * scale) for value in front_crop.size)
    export(front_crop, f"src/assets/home/scene-front-{width}.webp", width, height, 84)
x0, y0, x1, y1 = (value / ZOOM for value in box)
print(f"  .front: --right: {1920 - x1:g}; --bottom: {1080 - TOP - y1:g}; --width: {x1 - x0:g}; --height: {y1 - y0:g}")

# Ba lớp chồng lại phải giống hệt cảnh PDF vẽ một lần
stacked = Image.new("RGBA", back.size, (255, 249, 239, 255))
whole = stacked.copy()
stacked.alpha_composite(back)
stacked.alpha_composite(merge("fiddle"), (EXTRA * ZOOM, 0))
stacked.alpha_composite(front, (EXTRA * ZOOM, 0))
whole.alpha_composite(extend(merge(*LAYERS)))
gap = ImageChops.difference(stacked.convert("RGB"), whole.convert("RGB")).convert("L")
print("  lệch so với cảnh liền: lớn nhất", gap.getextrema()[1], "| điểm lệch quá 8:", sum(gap.histogram()[9:]), "trên", gap.width * gap.height)

for name in LAYERS:
    layer = render(groups[name])
    left_edge = 0
    if name == "hill":
        layer, left_edge = extend(finish_arc(layer)), -EXTRA
    box = layer.getchannel("A").point(lambda alpha: 255 if alpha > 2 else 0).getbbox()
    layer = layer.crop(box)
    x0, y0, x1, y1 = (value / ZOOM for value in box)
    for size, scale in LAYER_SCALES.items():
        width, height = (round(value / ZOOM * scale) for value in layer.size)
        export(layer, f"src/assets/home/intro/{name}-{size}.webp", width, height, 78)
    # Chép vào HeroSection.module.css: khoảng cách tới mép phải và đáy của khung thiết kế
    print(f"  .{name}: --right: {1920 - x1 - left_edge:g}; --bottom: {1080 - TOP - y1:g}; --width: {x1 - x0:g}; --height: {y1 - y0:g}")
