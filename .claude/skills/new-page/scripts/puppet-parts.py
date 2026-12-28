"""Cắt con rối thành từng khớp cho trang múa rối (/mua-roi), xuất vào src/assets/puppet/<tên>/.

Dùng: python .claude/skills/new-page/scripts/puppet-parts.py [fan]
Cần: python -m pip install pillow numpy scipy

Nguồn là lớp màu home/intro/*-large.webp (đã tách từ web.pdf). Với mỗi con rối, script:
  1. bỏ bóng lệch màu in liền trong hình, để trang tự vẽ lại bóng theo từng khớp
  2. vá chỗ thủng bằng màu kem, đúng màu nhìn thấy trong thiết kế
  3. cắt theo đường khớp, mỗi khớp chừa thêm phần nằm khuất dưới khớp trên để lúc xoay không hở
Kết quả in ra (khung x, y, rộng, cao) chép vào src/puppet/<tên>.ts.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

CREAM = (255, 249, 239)
SHADOW = (254, 204, 74)  # màu bóng lệch trong thiết kế
SMOOTH = 4  # vẽ đường cắt to gấp 4 rồi thu lại cho mịn


def polygon(size, points, discs=()):
    mask = Image.new("L", (size[0] * SMOOTH, size[1] * SMOOTH), 0)
    draw = ImageDraw.Draw(mask)
    if points:
        draw.polygon([(x * SMOOTH, y * SMOOTH) for x, y in points], fill=255)
    for x, y, r in discs:
        draw.ellipse([(v) * SMOOTH for v in (x - r, y - r, x + r, y + r)], fill=255)
    return np.asarray(mask.resize(size, Image.LANCZOS), np.float32) / 255


def nearest_fill(rgb, keep):
    """Mỗi điểm ngoài `keep` lấy màu của điểm gần nhất trong `keep`."""
    index = ndimage.distance_transform_edt(~keep, return_distances=False, return_indices=True)
    return rgb[tuple(index)]


def drop_shadow(rgb, alpha, colour, smallest, keep):
    """Bóng là mảng một màu phẳng; chỉ bỏ các mảng lớn, và chừa vùng `keep` vì vải ở đó cùng tông."""
    flat = (np.abs(rgb - np.array(colour, np.float32)).max(-1) < 30) & (alpha > 6) & (keep < 0.5)
    flat = ndimage.binary_opening(flat)
    labels, count = ndimage.label(flat)
    sizes = ndimage.sum(flat, labels, range(1, count + 1))
    shadow = np.isin(labels, [i + 1 for i, s in enumerate(sizes) if s > smallest])
    # Nới thêm 2 điểm để lấy luôn viền pha màu giữa bóng và hình
    alpha = alpha * (1 - ndimage.gaussian_filter(ndimage.binary_dilation(shadow, iterations=2).astype(np.float32), 0.7))
    # Vụn còn sót ngoài hình
    solid, count = ndimage.label(alpha > 20)
    sizes = ndimage.sum(alpha > 20, solid, range(1, count + 1))
    return alpha * (solid == int(np.argmax(sizes)) + 1)


def fan():
    """Cô múa quạt: đầu, thân, váy, hai cánh tay trên, hai cẳng tay kèm quạt."""
    image = Image.open("src/assets/home/intro/fan-large.webp").convert("RGBA")
    size = image.size
    data = np.asarray(image, np.float32)
    rgb, alpha = data[..., :3].copy(), data[..., 3]
    ys, xs = np.mgrid[0 : size[1], 0 : size[0]]

    # Dải lưng và tua áo bị thủng: lót kem. Hai tấm khăn ở tay vốn trong mờ thì giữ nguyên.
    gown = [(440, 260), (605, 275), (590, 340), (540, 400), (500, 450), (482, 820), (350, 830), (345, 700), (400, 560), (470, 440)]
    under = polygon(size, gown) * 255
    alpha = drop_shadow(rgb, alpha, SHADOW, 1000, polygon(size, [(470, 440), (560, 700), (500, 850), (330, 850), (330, 690)]))
    paper = np.maximum(alpha, under)
    mix = np.where(paper > 0, alpha / np.maximum(paper, 1), 1)[..., None]
    filled = rgb * mix + np.array(CREAM, np.float32) * (1 - mix)

    fan_left_edge = [(300, 145), (321, 185), (331, 215), (335, 260), (332, 300), (322, 335), (310, 362)]
    fan_right_edge = [(700, 370), (668, 384), (655, 408), (643, 440), (635, 470), (631, 500), (632, 560)]
    right_seam = [(576, 226), (592, 262), (597, 292), (588, 322), (572, 352), (563, 390)]

    parts = {}

    def add(name, mask, colour=filled, opacity=paper):
        parts[name] = np.dstack([colour, opacity * mask])

    add("fore-left", polygon(size, [(0, 30), (240, 30), *fan_left_edge, (296, 395), (280, 440), (264, 475), (250, 500), (241, 518), (230, 536), (213, 556), (0, 565)]))
    add("fore-right", polygon(size, [*fan_right_edge, (650, 612), (700, 670), (800, 690), (969, 670), (969, 395), (840, 395), (765, 390)]))

    # Cánh tay trái: phần sau quạt không có trong hình, kéo dài bằng cách soi gương phần vải còn thấy
    visible = polygon(size, [(334, 200), (383, 200), (383, 334), (372, 339), (350, 350), (308, 366), (322, 335), (332, 300), (335, 260)])
    mirrored = filled.copy()
    hidden = xs < 338
    span = 338 + 28 - np.abs((338 - xs) % 56 - 28)
    rows = np.clip(ys - (338 - xs) * 0.35, 256, 336).astype(int)  # vải chạy xuôi theo cánh tay
    soft = ndimage.gaussian_filter(filled, (4, 14, 0))
    fade = np.clip((338 - xs) / 24, 0, 1)[..., None] * 0.75
    copied = filled[rows, span] * (1 - fade) + soft[rows, np.full_like(span, 352)] * fade
    mirrored[hidden] = copied[hidden]
    sleeve = polygon(size, [(338, 247), (338, 353), (285, 366), (240, 350), (232, 318), (252, 288)], [(268, 326, 40)])
    # Phần nằm dưới thân bo tròn quanh khớp vai, nếu không hạ tay xuống sẽ lòi góc
    arm = np.maximum(visible * alpha / 255, np.where(hidden, sleeve, 0)) * np.where(xs > 350, polygon(size, [], [(358, 285, 52)]), 1)
    add("upper-left", arm, mirrored, np.full(alpha.shape, 255, np.float32))

    round_off = np.where(xs < 580, polygon(size, [], [(578, 272, 45)]), 1)
    round_off = np.where(ys > 288, 1, round_off)  # chỉ bo góc trên, góc dưới luôn khuất sau thân
    add("upper-right", round_off * polygon(size, [(556, 215), (604, 240), (625, 280), (662, 326), (706, 366), (708, 408), (692, 432), (668, 436), (648, 428), *fan_right_edge[3:], (622, 520), (600, 470), (580, 425), (560, 386), (545, 330), (545, 250)], [(680, 408, 26)]))

    # Hoa tai trái phủ lên vai: hoa tai đi theo đầu, chỗ trống trên vai lấy màu vải bên cạnh
    earring = polygon(size, [(384, 200), (424, 200), (426, 236), (412, 242), (384, 238)]) > 0.1
    shoulder = nearest_fill(filled, (xs > 427) & (xs < 445) & (ys > 224))
    clothed = np.where(earring[..., None], shoulder, filled)
    top = 236 - (xs - 360) * 0.27  # đường vai
    covered = np.where(earring, np.clip(ys - top, 0, 1) * 255, paper)
    add("body", polygon(size, [(360, 228), (384, 224), (440, 214), (459, 214), (459, 200), (488, 200), (488, 214), (560, 214), *right_seam, (553, 401), (538, 408), (533, 420), (533, 458), (400, 458), (400, 440), (404, 432), (404, 405), (394, 387), (380, 366), (371, 343), (366, 300)]), clothed, covered)

    # Đường thắt lưng bên trái có vệt bóng màu rêu dính vào váy, nên cắt sát mép vải
    add("skirt", polygon(size, [(402, 428), (531, 428), (533, 448), (560, 490), (590, 560), (640, 640), (720, 720), (969, 760), (969, 916), (0, 916), (0, 640), (205, 575), (222, 549), (243, 522), (300, 487), (345, 463), (385, 449)]))
    add("head", polygon(size, [(330, -2), (585, -2), (585, 214), (540, 214), (505, 186), (488, 190), (488, 217), (459, 217), (457, 190), (410, 186), (412, 210), (422, 217), (421, 228), (408, 236), (393, 228), (393, 214), (386, 190), (378, 188), (330, 165)]))
    return parts


PUPPETS = {"fan": fan}

for name in sys.argv[1:] or PUPPETS:
    folder = Path("src/assets/puppet") / name
    folder.mkdir(parents=True, exist_ok=True)
    for part, pixels in PUPPETS[name]().items():
        picture = Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8), "RGBA")
        box = picture.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
        picture = picture.crop(box)
        picture.save(folder / f"{part}.webp", quality=86, alpha_quality=92, method=6)
        # Bóng: đúng dáng khớp, tô phẳng một màu; mịn vừa đủ nên xuất nhỏ một nửa
        alpha = picture.getchannel("A").point(lambda v: min(255, v * 2))
        flat = Image.new("RGBA", picture.size, (*SHADOW, 0))
        flat.putalpha(alpha)
        flat.resize((picture.width // 2, picture.height // 2), Image.LANCZOS).save(folder / f"{part}-shadow.webp", quality=60, method=6)
        print(f"{part}: x: {box[0]}, y: {box[1]}, width: {picture.width}, height: {picture.height}")
