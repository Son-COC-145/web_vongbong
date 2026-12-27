# Xuất bản lớn của các ảnh bấm vào phóng to (ZoomImage) vào src/assets/<phần>/full/, rồi so với ảnh nhỏ đang dùng.
# Dùng: python .claude/skills/new-page/scripts/export-full.py
# Ảnh lớn phải cùng khung cắt với ảnh nhỏ, nếu không lúc phóng to hình sẽ giật. Riêng ba vé được xoay đứng để đọc được chữ.
# Cần: python -m pip install pymupdf pillow numpy
import pathlib
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import pymupdf
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
ASSETS = pathlib.Path("src/assets")
# file gốc, ảnh nhỏ đang dùng, bề rộng tối đa
SOURCES = [
    ("image/page2/w22.png", "about/poster-nghe-800", 1440),
    ("image/page2/web 23.png", "about/poster-sac-800", 1440),
    ("image/page2/w24.png", "about/poster-thieng-800", 1440),
    ("image/page2/w25.png", "about/figure-nghe-800", 1440),
    ("image/page2/w26.png", "about/figure-sac-800", 1560),
    ("image/page2/w27.png", "about/figure-thieng-800", 1300),
    ("image/page3/W32.png", "program/performance-1440", 2400),
    ("image/page3/w33.png", "program/workshop-1200", 2000),
    ("pdf:86", "program/lute-player-1200", 1500),
    ("image/page5/106.png", "tickets/ticket-fan-1600", 2400),
    ("image/page5/107.png", "tickets/ticket-green-900", 1600),
    ("image/page5/108.png", "tickets/ticket-pink-900", 1600),
    ("image/page5/109.png", "tickets/ticket-yellow-900", 1600),
]
# Những ảnh nhỏ được xuất nguyên khung, không cắt viền trong suốt
UNTRIMMED = {"image/page3/W32.png", "image/page3/w33.png", "pdf:86", "image/page5/106.png"}
# Ba vé: file gốc đứng, ảnh nhỏ trên trang nằm ngang (xoay 90 độ theo chiều kim đồng hồ)
UPRIGHT = {"image/page5/107.png", "image/page5/108.png", "image/page5/109.png"}
# Vệt tối ở mép dưới của ảnh gốc, số px cần bỏ: ảnh nhỏ không thấy, phóng to thì lộ
DARK_EDGE = {"lanterns": 11, "concert": 7}


def load(source):
    if source.startswith("pdf:"):
        doc = pymupdf.open("image/web.pdf")
        xref = int(source[4:])
        pixmap = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.Pixmap(doc, xref))
        mask = pymupdf.Pixmap(doc, doc.extract_image(xref)["smask"])
        image = Image.frombytes("RGB", (pixmap.width, pixmap.height), pymupdf.Pixmap(pixmap, 0).samples if pixmap.alpha else pixmap.samples)
        image.putalpha(Image.frombytes("L", (mask.width, mask.height), mask.samples))
    else:
        image = Image.open(source).convert("RGBA")
        if source in UPRIGHT:
            image = image.transpose(Image.ROTATE_270)
    return image if source in UNTRIMMED else image.crop(image.getchannel("A").getbbox())


def flat(image, size):
    base = Image.new("RGBA", size, (128, 128, 128, 255))
    base.alpha_composite(image.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA"))
    return np.asarray(base.convert("RGB")).astype(int)


def export(image, name, limit):
    small = Image.open(ASSETS / f"{name}.webp").convert("RGBA")
    size = (300, round(300 * small.height / small.width))
    difference = np.abs(flat(image, size) - flat(small, size)).mean()
    ratio = (image.width / image.height) / (small.width / small.height) - 1
    if name.startswith("tickets/ticket-") and "fan" not in name:
        image = image.transpose(Image.ROTATE_90)
        limit = round(limit * image.width / image.height)
    width = min(limit, image.width)
    height = round(image.height * width / image.width)
    folder, base = name.split("/")
    file = ASSETS / folder / "full" / (base.rsplit("-", 1)[0] + ".webp")
    file.parent.mkdir(exist_ok=True)
    image.convert("RGBa").resize((width, height), Image.LANCZOS).convert("RGBA").save(file, quality=80, alpha_quality=90, method=5)
    return f"{file.as_posix()} {width}x{height} {file.stat().st_size // 1024} kB | lệch ảnh nhỏ {difference:.1f}/255, lệch tỉ lệ {ratio:+.2%}"


def photos():
    """Năm ảnh Không gian văn hóa nằm chung trong w34.png, tách theo khoảng trong suốt giữa các ảnh."""
    sheet = load("image/page3/w34.png")
    solid = np.asarray(sheet.getchannel("A")) > 200

    def spans(line, least=100):
        edges = np.flatnonzero(np.diff(np.r_[0, line.astype(int), 0]))
        return [(a, b) for a, b in zip(edges[::2], edges[1::2]) if b - a > least]

    names = iter(("lanterns", "gallery", "puppets", "concert", "painting"))
    for x0, x1 in spans(solid.mean(0) > 0.2):
        for y0, y1 in spans(solid[:, x0:x1].mean(1) > 0.5):
            left, right = spans(solid[y0:y1, x0:x1].mean(0) > 0.5)[0]
            name = next(names)
            yield sheet.crop((x0 + left, y0, x0 + right, y1 - DARK_EDGE.get(name, 0))), f"program/space-{name}-600", 1200


if __name__ == "__main__":
    import sys

    sys.stdout.reconfigure(encoding="utf-8")
    jobs = [(load(source), name, limit) for source, name, limit in SOURCES] + list(photos())
    with ThreadPoolExecutor(6) as pool:
        for line in pool.map(lambda job: export(*job), jobs):
            print(line)
