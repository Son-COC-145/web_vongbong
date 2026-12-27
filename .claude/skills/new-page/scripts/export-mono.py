"""Xuất các hình đen trắng khách đưa (27/12/2026) cho màn "Lên đèn"; cô múa quạt dùng cả ở Trailer.

Mỗi hình image/1-N.png là bản đen trắng của một lớp màu home/intro/*-large.webp nhưng cắt khung khác.
Script tìm tỉ lệ và độ lệch để hai bản trùng khít, rồi xuất đúng khung của lớp màu: lên đèn thì đổi màu tại chỗ.
"""
import sys

import numpy as np
from PIL import Image

INTRO = {"fan": "1-1", "lute": "1-3", "drum": "1-4"}


def solid(image, size=None):
    """Phần thân đặc của hình; bóng lệch mờ phía sau ở hai bản không giống nhau nên bỏ qua."""
    alpha = image.getchannel("A")
    if size:
        alpha = alpha.resize(size, Image.BOX)
    return np.clip((np.asarray(alpha, np.float32) - 200) / 40, 0, 1)


def place(mono, scale, dx, dy, size, resample):
    return mono.transform(size, Image.AFFINE, (1 / scale, 0, -dx / scale, 0, 1 / scale, -dy / scale), resample)


def align(colour, mono):
    """Leo dốc từ thô tới mịn; trả về tỉ lệ, độ lệch (điểm ảnh của lớp màu) và độ trùng khít (IoU)."""
    boxes = [Image.fromarray((solid(im) * 255).astype(np.uint8)).getbbox() for im in (colour, mono)]
    scale = (boxes[0][3] - boxes[0][1]) / (boxes[1][3] - boxes[1][1])
    best = [scale, boxes[0][0] - boxes[1][0] * scale, boxes[0][1] - boxes[1][1] * scale]

    def score(p, k, target, small):
        got = solid(place(small, p[0] * 1.0, p[1] / k, p[2] / k, (target.shape[1], target.shape[0]), Image.BILINEAR))
        return np.minimum(got, target).sum() / np.maximum(got, target).sum()

    value = 0
    for k, steps in ((4, (0.02, 8)), (2, (0.004, 2)), (1, (0.0008, 0.5))):
        size = (round(colour.width / k), round(colour.height / k))
        target = solid(colour, size)
        small = mono.resize((round(mono.width / k), round(mono.height / k)), Image.BOX)
        ds, dt = steps
        value = score(best, k, target, small)
        for _ in range(4):
            improved = True
            while improved:
                improved = False
                for step in ((ds, 0, 0), (-ds, 0, 0), (0, dt, 0), (0, -dt, 0), (0, 0, dt), (0, 0, -dt)):
                    # Đổi tỉ lệ quanh tâm hình để ba tham số ít kéo theo nhau
                    trial = [best[0] + step[0], best[1] + step[1] - step[0] * mono.width / 2, best[2] + step[2] - step[0] * mono.height / 2]
                    v = score(trial, k, target, small)
                    if v > value + 1e-6:
                        best, value, improved = trial, v, True
            ds, dt = ds / 2, dt / 2
    return best, value


def intro(name):
    colour = Image.open(f"src/assets/home/intro/{name}-large.webp").convert("RGBA")
    mono = Image.open(f"image/{INTRO[name]}.png").convert("RGBA")
    (scale, dx, dy), fit = align(colour, mono)
    print(f"{name}: tỉ lệ {scale:.4f}, lệch {dx:.1f}, {dy:.1f}, trùng {fit:.1%}")
    # Nhân độ đục trước khi thu phóng để viền không bị quầng tối
    small = Image.open(f"src/assets/home/intro/{name}-small.webp").size
    big = place(mono.convert("RGBa"), scale, dx, dy, colour.size, Image.BICUBIC)
    big.convert("RGBA").save(f"src/assets/home/intro/{name}-mono-large.webp", quality=80, method=6)
    big.resize(small, Image.LANCZOS).convert("RGBA").save(f"src/assets/home/intro/{name}-mono-small.webp", quality=80, method=6)


for name in sys.argv[1:] or INTRO:
    intro(name)
