"""Tách ba ảnh tròn trong image/page3/W32.png thành từng ảnh riêng, mỗi ảnh một viền hồng nguyên vẹn (dùng khi bấm tiếp ở ảnh phóng to).

Ảnh gốc là một hình ghép sẵn: vòng trước đè lên ảnh sau. Chỗ viền hồng trong suốt đè lên ảnh thì tính ngược lại màu cũ;
chỗ bị ảnh khác che hẳn thì không có dữ liệu, nên ảnh 2 và 3 lấy hình tròn lớn nhất nằm gọn trong phần nhìn thấy.
Có ba ảnh gốc của khách thì đặt vào giữa viền này.
"""
import sys

import numpy as np
from PIL import Image, ImageDraw

sys.stdout.reconfigure(encoding="utf-8")
image = np.asarray(Image.open("image/page3/W32.png").convert("RGB")).astype(float)
H, W = image.shape[:2]
# Tâm và bán kính phần ảnh bên trong mỗi vòng, đo từ mép ảnh/viền
CIRCLES = [(749.15, 706.48, 488.2), (1642.08, 701.87, 488.2), (2435.34, 728.44, 488.2)]
PINK = np.array([237, 26, 113.0])
yy, xx = np.mgrid[0:H, 0:W].astype(float)


def sample(x, y):
    return image[np.clip(np.round(y).astype(int), 0, H - 1), np.clip(np.round(x).astype(int), 0, W - 1)]


def outer_edge(cx, cy):
    """Mép ngoài của viền, chỉ đo ở đoạn viền đè lên ảnh kế bên."""
    angles = np.linspace(-0.38, 0.38, 400)
    radii = np.arange(505, 565, 0.5)
    x = cx + radii[:, None] * np.cos(angles)
    y = cy + radii[:, None] * np.sin(angles)
    ring = sample(x, y)
    jump = np.abs(np.median(ring[8:], 1) - np.median(ring[:-8], 1)).sum(1)
    start = radii[jump.argmax() + 4]
    points = []
    for angle in angles:
        near = np.arange(start - 14, start + 14, 0.5)
        values = sample(cx + near * np.cos(angle), cy + near * np.sin(angle))
        k = np.abs(values[6:] - values[:-6]).sum(1).argmax() + 3
        points.append((cx + near[k] * np.cos(angle), cy + near[k] * np.sin(angle)))
    points = np.array(points)
    rng, best = np.random.default_rng(0), None
    for _ in range(3000):
        p = points[rng.choice(len(points), 3, replace=False)]
        try:
            c = np.linalg.solve(np.c_[2 * p, np.ones(3)], (p**2).sum(1))
        except np.linalg.LinAlgError:
            continue
        r = np.sqrt(max(0, c[2] + c[0] ** 2 + c[1] ** 2))
        if not 480 < r < 600:
            continue
        ok = np.abs(np.hypot(*(points - c[:2]).T) - r) < 1.5
        if best is None or ok.sum() > best[0].sum():
            best = ok, c[0], c[1], r
    return best[1], best[2], best[3], best[0].mean()


def untint(index):
    """Gỡ phần viền trong suốt của vòng `index` khỏi ảnh kế bên."""
    cx, cy, inner = CIRCLES[index]
    ox, oy, outer, fit = outer_edge(cx, cy)
    nx, ny, nr = CIRCLES[index + 1]
    angles = np.linspace(-0.6, 0.6, 1200)
    inside, outside, height = [], [], []
    for d in (4, 5, 6, 7):
        px, py = ox + np.cos(angles) * (outer - d), oy + np.sin(angles) * (outer - d)
        qx, qy = ox + np.cos(angles) * (outer + d), oy + np.sin(angles) * (outer + d)
        ok = np.hypot(px - nx, py - ny) < nr - 12
        inside.append(sample(px, py)[ok]), outside.append(sample(qx, qy)[ok]), height.append(py[ok])
    inside, outside, height = map(np.concatenate, (inside, outside, height))
    bins = np.linspace(height.min(), height.max(), 15)
    centre, alpha = [], []
    for a, b in zip(bins[:-1], bins[1:]):
        m = (height >= a) & (height < b)
        p, q = inside[m] - PINK, outside[m] - PINK
        keep = np.ones(len(p), bool)
        for _ in range(4):  # bỏ các điểm mà ảnh đổi đột ngột ngay tại mép
            k = (p[keep] * q[keep]).sum() / (q[keep] ** 2).sum()
            error = np.abs(p - k * q).sum(1)
            keep = error < np.percentile(error, 60)
        centre.append((a + b) / 2), alpha.append(1 - k)
    curve = np.polyfit(centre, alpha, 2)
    print(f"viền {index + 1}: mép ngoài ({ox:.1f}, {oy:.1f}) r={outer:.1f} khớp {fit:.0%}, độ đục", np.round(alpha, 2))
    distance = np.hypot(xx - ox, yy - oy)
    zone = (distance < outer) & (np.hypot(xx - cx, yy - cy) > inner) & (np.hypot(xx - nx, yy - ny) < nr + 4)
    a = np.clip(np.polyval(curve, yy), 0, 0.9)[..., None]
    fixed = np.clip((image - a * PINK) / (1 - a), 0, 255)
    image[zone] = fixed[zone]
    # Mép viền rộng khoảng 4 điểm ảnh đã bị pha màu: nối lại từ hai bên
    band = (np.abs(distance - outer) < 3) & (np.hypot(xx - nx, yy - ny) < nr + 4)
    ux, uy = (xx - ox) / distance, (yy - oy) / distance
    t = ((distance - outer + 4) / 8)[..., None]
    low = sample(ox + ux * (outer - 4), oy + uy * (outer - 4))
    high = sample(ox + ux * (outer + 4), oy + uy * (outer + 4))
    image[band] = (low * (1 - t) + high * t)[band]


untint(0)
untint(1)
Image.fromarray(image.astype(np.uint8)).crop((1080, 0, 2400, H)).save(".visual/untint.png")

NAMES = ("puppets", "musicians", "dancers")

# Viền hồng nguyên vẹn: ba khung cùng một kiểu viền, nửa trái khung 1 và nửa phải khung 3 không bị che nên ghép lại.
LEFT, RIGHT, HALF = 690, 572, 576  # phạm vi của khung tính từ tâm ảnh
layers = np.asarray(Image.open("image/page3/W32.png").convert("RGBA")).astype(float)
layers[..., :3] *= layers[..., 3:] / 255
layers = np.pad(layers, ((100, 100), (100, 100), (0, 0)))


def blend_sample(x, y):
    x, y = x + 100, y + 100
    x0, y0 = np.floor(x).astype(int), np.floor(y).astype(int)
    fx, fy = (x - x0)[..., None], (y - y0)[..., None]
    top = layers[y0, x0] * (1 - fx) + layers[y0, x0 + 1] * fx
    return top * (1 - fy) + (layers[y0 + 1, x0] * (1 - fx) + layers[y0 + 1, x0 + 1] * fx) * fy


v, u = np.mgrid[-HALF:HALF, -LEFT:RIGHT].astype(float) + 0.5
radius = np.maximum(np.hypot(u, v), 1)
# Trong lòng khung lấy màu viền sát mép kéo vào, để ảnh đặt lên không hở
reach = np.maximum(radius, 499) / radius
u, v = u * reach, v * reach
# Viền khung 3 lệch vài điểm so với khung 1: tìm độ lệch ở chỗ nối rồi giảm dần về mép phải
seam = (np.abs(u) < 150) & (radius > 499)
first = blend_sample(CIRCLES[0][0] + u[seam], CIRCLES[0][1] + v[seam])
error, sx, sy = min(
    (np.abs(first - blend_sample(CIRCLES[2][0] + u[seam] + dx, CIRCLES[2][1] + v[seam] + dy)).mean(), dx, dy)
    for dx in range(-8, 9, 2) for dy in range(-10, 11, 2)
)
print("viền khung 3 lệch", sx, sy, "sai số chỗ nối", round(error, 2))
ease = np.abs(v) / np.hypot(u, v)
weight = np.clip((u + 140) / 280, 0, 1)[..., None]
near = blend_sample(CIRCLES[0][0] + np.minimum(u, 160), CIRCLES[0][1] + v)
far = blend_sample(CIRCLES[2][0] + np.maximum(u, -160) + sx * ease, CIRCLES[2][1] + v + sy * ease)
ring = near * (1 - weight) + far * weight
ring[..., :3] = np.where(ring[..., 3:] > 0, ring[..., :3] * 255 / np.maximum(ring[..., 3:], 1e-6), 0)
frame = Image.fromarray(np.clip(np.round(ring), 0, 255).astype(np.uint8), "RGBA")

for index, name in enumerate(NAMES):
    cx, cy, inner = CIRCLES[index]
    r = inner - 3  # chừa mép răng cưa
    if index:
        # Hình tròn lớn nhất nằm trong ảnh này và nằm ngoài ảnh trước
        px, py, pr = CIRCLES[index - 1]
        gap = np.hypot(cx - px, cy - py)
        ux, uy = (cx - px) / gap, (cy - py) / gap
        start, end = pr + 4, gap + r
        r = (end - start) / 2
        cx, cy = px + ux * (start + end) / 2, py + uy * (start + end) / 2
    size = 2 * round(inner)
    photo = Image.fromarray(image.astype(np.uint8)).resize((size, size), Image.LANCZOS, box=(cx - r, cy - r, cx + r, cy + r))
    mask = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).ellipse((2, 2, size * 4 - 3, size * 4 - 3), fill=255)
    photo.putalpha(mask.resize((size, size), Image.LANCZOS))
    picture = frame.copy()
    picture.alpha_composite(photo, (LEFT - size // 2, HALF - size // 2))
    file = f"src/assets/program/full/performance-{name}.webp"
    picture.save(file, quality=86, alpha_quality=95, method=6)
    print(file, picture.size, "đường kính trong ảnh gốc", round(2 * r))
sheet = Image.new("RGB", (1860, 580), (255, 245, 235))
for i, name in enumerate(NAMES):
    p = Image.open(f"src/assets/program/full/performance-{name}.webp").convert("RGBA").resize((610, 557), Image.LANCZOS)
    sheet.paste(p, (5 + i * 620, 10), p)
sheet.save(".visual/photos.png")
