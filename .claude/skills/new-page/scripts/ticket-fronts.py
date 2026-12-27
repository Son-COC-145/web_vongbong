"""Dựng mặt trước từng vé (đứng thẳng, cùng khung với mặt sau 107-109.png) từ hình quạt vé 106.png.

VIP 1 nằm trọn trong quạt vé nên chỉ cần cắt ra. VB và VIP 2 bị tấm VIP 1 che một phần; phần bị che lấy từ chính
hình của khách: khung ảnh và dòng liên hệ giống hệt tấm VIP 1, nhân vật giống hệt mặt sau của vé.
Script in độ lệch giữa phần dựng và phần nhìn thấy được. Có file mặt trước gốc thì dùng file gốc thay cho script này.
"""
import sys

import numpy as np
from PIL import Image, ImageFilter

sys.stdout.reconfigure(encoding="utf-8")
FAN = Image.open("image/page5/106.png").convert("RGBA")
K = FAN.width / 1900
# Góc trên trái, trên phải, dưới trái hoặc dưới phải của phần màu, đo trên ảnh quạt vé rộng 1900
CARDS = {
    "pink": ("108", [(720, 76), (1227.5, 76), (720, 1189)]),
    "green": ("107", [(161, 262), (640, 96), (526, 1314)]),
    "yellow": ("109", [(1323, 85), (1811, 222), (1018, 1157)]),
}
W, H = 911, 1997
PAD = 30


def rectify(source, corners, pad=0, resample=Image.BICUBIC):
    """Xoay tấm vé về thẳng đứng; corners tính bằng điểm ảnh của file gốc."""
    a, b, c = (np.array(p, float) for p in corners)
    u, v = (b - a) / W, (c - a) / H
    o = a - pad * u - pad * v
    return source.transform((W + 2 * pad, H + 2 * pad), Image.AFFINE, (u[0], v[0], o[0], u[1], v[1], o[1]), resample)


def refine(corners, colour):
    """Dò lại mép màu của tấm vé trên ảnh đã xoay rồi chỉnh các góc, lặp đến khi hết lệch."""
    corners = [np.array(p, float) * K for p in corners]
    for _ in range(6):
        image = np.asarray(rectify(FAN, corners, PAD).convert("RGB")).astype(float)
        inside = np.abs(image - colour).sum(2) < 90

        def edge(line):
            hits = np.flatnonzero(line)
            return hits[0] - PAD if len(hits) else 0

        a, b, c = corners
        u, v = (b - a) / W, (c - a) / H
        top = [edge(inside[: PAD * 3, PAD + round(W * f)]) for f in (0.1, 0.9)]
        outer = colour_side
        side = [edge(row[: PAD * 3]) if outer == "left" else W - 1 - (len(row) - 1 - edge(row[::-1][: PAD * 3]) - 2 * PAD - 0) for row in (inside[PAD + round(H * 0.08)], inside[PAD + round(H * 0.9)])]
        side = [s if outer == "left" else -(edge(row[::-1][: PAD * 3])) for s, row in zip(side, (inside[PAD + round(H * 0.08)], inside[PAD + round(H * 0.9)]))]
        t0, t1 = top[0] - (top[1] - top[0]) / 8, top[1] + (top[1] - top[0]) / 8
        s0, s1 = side[0] - (side[1] - side[0]) * 0.08 / 0.82, side[1] + (side[1] - side[0]) * 0.1 / 0.82
        corners = [a + u * s0 + v * t0, b + u * s0 + v * t1, c + u * s1 + v * t0]
        if max(map(abs, (*top, *side))) < 1:
            break
    return corners, top, side


def median(image, box):
    return np.median(np.asarray(image.crop(box).convert("RGB")).reshape(-1, 3), 0)


def spans(mask):
    """Tô kín theo từng hàng: khung ảnh lồi theo hàng nên đủ để lấp phần nhân vật bên trong."""
    out = np.zeros_like(mask)
    for y in np.flatnonzero(mask.any(1)):
        x = np.flatnonzero(mask[y])
        out[y, x[0] : x[-1] + 1] = True
    return out


rect, colours = {}, {}
for name, (_, corners) in CARDS.items():
    colours[name] = median(rectify(FAN, [np.array(p) * K for p in corners]), (40, 560, 110, 700) if name != "yellow" else (W - 110, 560, W - 40, 700))
    colour_side = "right" if name == "yellow" else "left"
    corners, top, side = refine(corners, colours[name])
    print(name, "màu", colours[name].astype(int), "mép còn lệch", top, side)
    rect[name] = (rectify(FAN, corners), corners)

pink = np.asarray(rect["pink"][0].convert("RGB")).astype(float)
photo_box = (100, 690, 820, 1720)  # vùng chứa khung ảnh
x0, y0, x1, y1 = photo_box
mask = np.zeros((H, W), bool)
mask[y0:y1, x0:x1] = np.abs(pink[y0:y1, x0:x1] - colours["pink"]).sum(2) > 60
frame = spans(mask)
rows, cols = np.flatnonzero(frame.any(1)), np.flatnonzero(frame.any(0))
print("khung ảnh", cols[0], rows[0], cols[-1], rows[-1])
white = np.array([255, 245, 235.0])
ink = np.clip(((pink - colours["pink"]) @ (white - colours["pink"])) / np.sum((white - colours["pink"]) ** 2), 0, 1)
ink[:1730] = 0
ink[1950:] = 0

FULL = "src/assets/tickets/full"
for name, (back_file, _) in CARDS.items():
    back = Image.open(f"image/page5/{back_file}.png").convert("RGBA").resize((W, H), Image.LANCZOS)
    card = np.asarray(rect[name][0].convert("RGB")).astype(float)
    if name != "pink":
        # Vùng bị tấm VIP 1 che, nới thêm vài điểm ảnh cho hết viền lẫn màu
        cover = Image.new("L", FAN.size, 0)
        a, b, c = rect["pink"][1]
        cover.paste(255, (round(a[0]) - 5, round(a[1]) - 5, round(b[0]) + 5, round(c[1]) + 5))
        hidden = np.asarray(rectify(cover, rect[name][1], 0, Image.BILINEAR)) > 0
        built = np.tile(colours[name], (H, W, 1))
        back_rgb = np.asarray(back.convert("RGB")).astype(float)
        tint = median(back, (200, 740, 300, 780))
        seen = frame & ~hidden
        best = None
        ys, xs = np.nonzero(seen)
        pick = np.random.default_rng(1).choice(len(ys), 40000, replace=False)
        ys, xs = ys[pick], xs[pick]

        def cost(dx, dy):
            return np.abs(back_rgb[np.clip(ys - dy, 0, H - 1), np.clip(xs - dx, 0, W - 1)] - card[ys, xs]).mean()

        dx = dy = 0
        best = cost(0, 0)
        grid = [(i, j) for i in range(-120, 121, 8) for j in range(-120, 121, 8)]
        best, dx, dy = min((cost(i, j), i, j) for i, j in grid)
        for r in (6, 1):
            best, dx, dy = min((cost(dx + i * (r // 3 or 1), dy + j * (r // 3 or 1)), dx + i * (r // 3 or 1), dy + j * (r // 3 or 1)) for i in range(-3, 4) for j in range(-3, 4))
        shifted = np.tile(tint, (H, W, 1))
        sy, sx = np.mgrid[0:H, 0:W]
        by, bx = sy - dy, sx - dx
        inner = (by > 706) & (by < 1680) & (bx > 134) & (bx < 778)
        shifted[inner] = back_rgb[by[inner], bx[inner]]
        # Ngoài khung của mặt sau (góc khoét) là nền kem: thay bằng màu nền khung
        # (kể cả viền pha giữa hai màu)
        ramp = np.array([255, 245, 235.0]) - tint
        along = np.clip((shifted - tint) @ ramp / (ramp @ ramp), 0, 1)
        cream = np.abs(shifted - tint - along[..., None] * ramp).sum(2) < 24
        corner = cream & (((bx < 215) & (by < 860)) | ((bx > 690) & (by > 1520)))
        shifted[corner] = tint
        built[frame] = shifted[frame]
        text = np.array([255, 245, 235.0]) if name == "green" else np.array([37, 35, 36.0])
        # Ba dòng liên hệ của từng vé cách nhau hơi khác nhau: dò độ lệch riêng cho mỗi dòng
        own = np.clip(((card - colours[name]) @ (text - colours[name])) / np.sum((text - colours[name]) ** 2), 0, 1)
        lines = np.zeros((H, W))
        for top in (1772, 1822, 1872):
            row = np.s_[top : top + 48, 120:700]
            clear = ~hidden[row]

            def miss(i, j):
                return np.abs(np.roll(ink[row], (j, i), (0, 1)) - own[row])[clear].mean()

            _, i, j = min((miss(i, j), i, j) for i in range(-8, 9) for j in range(-14, 15))
            print("  dòng", top, "lệch", i, j)
            moved = np.roll(ink[row], (j, i), (0, 1))
            moved[j:] = moved[j:] * (j >= 0)  # j âm: bỏ phần bị cuộn từ trên xuống dưới
            lines[row] = np.maximum(lines[row], moved)
        built = built * (1 - lines[..., None]) + text * lines[..., None]
        low = np.zeros((H, W), bool)
        low[1730:1950, 100:820] = True
        print(f"{name}: nhân vật lệch mặt sau {dx},{dy}; phần nhìn thấy khác phần dựng: ảnh {np.abs(built - card)[seen].mean():.1f}/255, chữ {np.abs(built - card)[low & ~hidden].mean():.1f}/255; bị che {hidden.mean():.0%}")
        blend = np.asarray(Image.fromarray((hidden * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1)), float)[..., None] / 255
        card = card * (1 - blend) + built * blend
    out = Image.fromarray(np.clip(card, 0, 255).astype(np.uint8)).convert("RGBA")
    out.putalpha(back.getchannel("A"))
    size = Image.open(f"{FULL}/ticket-{name}.webp").size
    out.convert("RGBa").resize(size, Image.LANCZOS).convert("RGBA").save(f"{FULL}/ticket-{name}-front.webp", quality=82, alpha_quality=90, method=5)
    out.save(f".visual/front-{name}.png")
sheet = Image.new("RGB", (W * 3 + 80, H), (120, 150, 200))
for i, name in enumerate(("green", "pink", "yellow")):
    im = Image.open(f".visual/front-{name}.png")
    sheet.paste(im, (i * (W + 40), 0), im)
sheet.resize((sheet.width // 2, sheet.height // 2), Image.LANCZOS).save(".visual/fronts.png")
