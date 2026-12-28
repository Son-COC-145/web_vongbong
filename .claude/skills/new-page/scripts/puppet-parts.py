"""Cắt con rối thành từng khớp cho trang múa rối (/mua-roi), xuất vào src/assets/puppet/<tên>/.

Dùng: python .claude/skills/new-page/scripts/puppet-parts.py [fan] [drum] [fiddle]
Cần: python -m pip install pillow numpy scipy pymupdf

Cô múa quạt lấy từ home/intro/fan-large.webp; rối đánh trống và rối kéo nhị để web.pdf vẽ lại ở cỡ gấp đôi cho nét.
Với mỗi con rối, script:
  1. bỏ bóng lệch màu in liền trong hình, để trang tự vẽ lại bóng theo từng khớp
  2. vá chỗ thủng bằng màu kem (cô múa quạt), vẽ bù phần thân nằm sau tay, dùi, đàn và trống (hai con rối kia)
  3. cắt theo đường khớp, mỗi khớp chừa thêm phần nằm khuất dưới khớp trên để lúc xoay không hở
Khung (x, y, rộng, cao) của từng khớp được ghi vào src/puppet/parts.json.
"""
import json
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

    # Hai tấm khăn là khớp riêng để luôn rủ xuống khi tay xoay
    veil_left = polygon(size, [(0, 215), (36, 222), (46, 256), (92, 263), (108, 290), (128, 340), (160, 385), (192, 425), (212, 470), (228, 502), (241, 521), (230, 540), (213, 560), (0, 570)])
    veil_right = polygon(size, [(832, 440), (846, 420), (880, 400), (969, 395), (969, 695), (886, 695), (879, 645), (868, 600), (850, 545), (836, 500)])
    add("veil-left", veil_left)
    add("veil-right", veil_right)
    add("fore-left", (1 - veil_left) * polygon(size, [(0, 30), (240, 30), *fan_left_edge, (296, 395), (280, 440), (264, 475), (250, 500), (241, 518), (230, 536), (213, 556), (0, 565)]))
    # Cổ tay phải nằm dưới khăn, giữ lại một mẩu để khăn đung đưa không hở
    add("fore-right", np.maximum(1 - veil_right, polygon(size, [], [(856, 442, 22)])) * polygon(size, [*fan_right_edge, (650, 612), (700, 670), (800, 690), (969, 670), (969, 395), (840, 395), (765, 390)]))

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
    arm = np.maximum(visible * alpha / 255, np.where(hidden, sleeve, 0)) * np.where((xs > 350) & (ys < 300), polygon(size, [], [(358, 285, 52)]), 1)
    add("cap-left", patch(size, 358, 285, 54))
    add("upper-left", arm, mirrored, np.full(alpha.shape, 255, np.float32))

    round_off = np.where(xs < 580, polygon(size, [], [(578, 272, 45)]), 1)
    round_off = np.where(ys > 288, 1, round_off)  # chỉ bo góc trên, góc dưới luôn khuất sau thân
    # Vạt tay áo rủ dưới khuỷu: vẽ thêm vài nếp xoay ở góc giữa bắp tay và quạt, để giơ quạt lên không hở.
    # Cắt tròn theo tâm khuỷu thì các nếp chồng nhau mới thành một mép cong liền.
    add("cuff-right", polygon(size, [], [(680, 408, 108)]) * polygon(size, [(690, 400), (668, 436), (640, 450), (631, 500), (622, 520), (600, 470), (580, 425), (572, 395), (620, 380)], [(680, 408, 22)]))
    add("upper-right", round_off * polygon(size, [(556, 215), (604, 240), (625, 280), (662, 326), (706, 366), (708, 408), (692, 432), (668, 436), (648, 428), *fan_right_edge[3:], (622, 520), (600, 470), (580, 425), (560, 386), (545, 330), (545, 250)], [(680, 408, 26)]))
    add("cap-right", patch(size, 578, 272, 46))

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


def paint_behind(rgb, alpha, hole, smooth):
    """Vẽ bù phần hình nằm sau `hole` từ màu xung quanh. smooth: loang êm cho mảng rộng, không thì kéo màu gần nhất."""
    hole = ndimage.binary_dilation(hole > 0.05, iterations=4) | (alpha < 60)
    known = ~hole & (alpha > 230)
    filled = nearest_fill(rgb, known)
    if smooth:
        soft = filled
        for sigma in (24, 12, 6, 3):
            blurred = ndimage.gaussian_filter(soft, (sigma, sigma, 0))
            soft = np.where(hole[..., None], blurred, rgb)
        filled = soft * 0.8 + filled * 0.2
    return np.where(hole[..., None], filled, rgb)


def patch(size, x, y, radius):
    """Miếng tròn quanh khớp vai, mép mờ dần (cap-*): lấy nguyên hình của thân, xoay theo bắp tay, che đường nối vai.
    Trang chỉ vẽ miếng này đè lên hình đã có, nên mép mờ không lòi ra ngoài thân."""
    ys, xs = np.mgrid[0 : size[1], 0 : size[0]]
    return np.clip((radius - np.hypot(xs - x, ys - y)) / 14, 0, 1).astype(np.float32)


def past(size, shoulder, elbow, radius):
    """Phần nhô qua khỏi khớp vai, phía không có cánh tay. Bắp tay bỏ phần này để đầu vai tròn, không lòi góc khi xoay."""
    ys, xs = np.mgrid[0 : size[1], 0 : size[0]]
    dx, dy = xs - shoulder[0], ys - shoulder[1]
    beyond = dx * (shoulder[0] - elbow[0]) + dy * (shoulder[1] - elbow[1]) > 0
    return (beyond & (np.hypot(dx, dy) > radius)).astype(np.float32)


def cut(parts, name, mask, rgb, alpha, hidden=None):
    """Cắt một khớp. hidden: phần nằm khuất dưới khớp khác, tô bằng màu gần nhất của chính khớp này."""
    opacity = alpha * mask
    if hidden is not None:
        rgb = np.where((opacity > 200)[..., None], rgb, nearest_fill(rgb, opacity > 235))
        opacity = np.maximum(opacity, hidden * 255)
    parts[name] = np.dstack([rgb, opacity])


def drum():
    """Rối đánh trống: đầu, dải khăn, thân, chân, trống, hai cánh tay trên, hai cẳng tay kèm dùi."""
    image = layer("drum")
    size = image.size
    data = np.asarray(image, np.float32)
    rgb, alpha = data[..., :3], data[..., 3]
    skin = polygon(size, [(205, 770), (500, 770), (486, 930), (480, 1065), (201, 1065)]) + polygon(size, [(60, 440), (200, 500), (160, 600), (60, 560)]) + polygon(size, [(690, 380), (752, 380), (752, 470), (700, 500)])
    alpha = drop_shadow(rgb, alpha, SHADOW, 1500, skin)
    alpha = np.clip((alpha - 150) / 90, 0, 1) * 255  # bỏ nốt vệt viền mờ quanh dùi

    head = polygon(size, [(518, -2), (566, -2), (566, 40), (620, 88), (638, 148), (658, 104), (712, 108), (712, 132), (652, 168), (636, 180), (645, 215), (628, 269), (590, 266), (562, 295), (532, 305), (480, 301), (420, 291), (383, 275), (354, 245), (345, 206), (326, 197), (334, 150), (364, 118), (386, 112), (388, 90), (440, 38), (508, 26)])
    tail = polygon(size, [(620, 160), (636, 172), (652, 190), (668, 232), (702, 290), (744, 370), (756, 420), (754, 470), (704, 508), (698, 455), (691, 412), (677, 371), (650, 351), (627, 346), (610, 300), (606, 268), (630, 268), (646, 215), (634, 180)])
    fore_left = polygon(size, [(0, 280), (30, 280), (112, 432), (182, 478), (212, 498), (206, 540), (226, 577), (250, 601), (244, 648), (241, 682), (272, 694), (262, 722), (190, 730), (125, 716), (90, 684), (88, 600), (70, 560), (68, 500), (45, 440)])
    stick = polygon(size, [(214, 564), (434, 660), (420, 678), (206, 579)])
    fore_right = np.maximum(stick, polygon(size, [(410, 685), (424, 660), (450, 645), (480, 632), (530, 630), (572, 647), (600, 636), (655, 613), (700, 593), (750, 573), (800, 558), (836, 551), (860, 600), (858, 660), (822, 735), (765, 792), (715, 830), (700, 845), (650, 822), (606, 775), (585, 738), (560, 741), (520, 733), (488, 738), (470, 722), (458, 700), (440, 702), (418, 710)]))
    barrel = polygon(size, [(222, 780), (260, 767), (350, 769), (430, 776), (486, 789), (502, 815), (500, 840), (490, 848), (492, 930), (486, 1000), (480, 1066), (199, 1066), (204, 1000), (206, 900), (211, 842), (207, 818), (222, 795)])
    behind = paint_behind(rgb, alpha, np.max([head, fore_left, fore_right, barrel, tail], axis=0), smooth=True)
    solid = np.full(alpha.shape, 255, np.float32)

    parts = {}
    cut(parts, "tail", tail * (1 - head), rgb, alpha, polygon(size, [(612, 165), (640, 165), (650, 215), (640, 270), (690, 400), (706, 480), (680, 470), (640, 400), (604, 330), (600, 260)]))
    upper = [(345, 340), (300, 351), (258, 392), (231, 440), (214, 500), (205, 545), (222, 600), (240, 690), (285, 680), (310, 610), (320, 562), (306, 500), (293, 440), (300, 385)]
    upper_left = polygon(size, upper)
    past_left = past(size, (312, 402), (232, 645), 50)
    cut(parts, "upper-left", upper_left * (1 - past_left), behind, solid * np.maximum(alpha / 255, fore_left), polygon(size, [], [(312, 402, 46), (232, 645, 38)]))
    upper_right = polygon(size, [(600, 338), (645, 345), (675, 368), (692, 412), (700, 470), (708, 528), (760, 524), (800, 534), (832, 550), (850, 590), (800, 640), (720, 625), (652, 612), (626, 560), (604, 505), (606, 440), (590, 380)])
    past_right = past(size, (642, 402), (796, 590), 52)
    cut(parts, "upper-right", upper_right * (1 - past_right), behind, solid * np.maximum(alpha / 255, fore_right), polygon(size, [], [(642, 402, 48), (796, 590, 42)]))
    cut(parts, "legs", polygon(size, [(262, 690), (262, 727), (185, 727), (160, 760), (156, 830), (168, 880), (195, 903), (128, 925), (126, 990), (200, 1012), (200, 1050), (486, 1050), (490, 1000), (560, 1058), (600, 1042), (640, 980), (692, 880), (703, 838), (660, 700)]), behind, np.maximum(alpha, barrel * 255), np.maximum(polygon(size, [(163, 775), (178, 735), (215, 706), (275, 690), (275, 780)]), polygon(size, [(630, 680), (668, 700), (694, 750), (703, 838), (630, 850)])))
    torso = polygon(size, [(352, 338), (356, 300), (384, 262), (560, 285), (545, 318), (592, 335), (645, 346), (668, 400), (652, 480), (640, 540), (650, 600), (645, 700), (612, 780), (560, 830), (500, 852), (330, 850), (262, 745), (266, 560), (285, 420), (305, 352)])
    torso = np.max([torso, upper_left * past_left, upper_right * past_right], axis=0)
    cut(parts, "cap-left", patch(size, 312, 402, 62) * torso, behind, np.maximum(alpha, fore_left * 255))
    cut(parts, "cap-right", patch(size, 642, 402, 62) * torso, behind, np.maximum(alpha, fore_right * 255))
    cut(parts, "body", torso, behind, np.maximum(alpha, np.maximum(head * polygon(size, [(384, 262), (560, 285), (560, 330), (384, 330)]), np.max([fore_left, fore_right, barrel], axis=0)) * 255))
    cut(parts, "barrel", barrel, rgb, alpha)
    cut(parts, "head", head, rgb, alpha)
    cut(parts, "fore-left", fore_left, paint_behind(rgb, alpha, stick, smooth=False), alpha)
    cut(parts, "fore-right", fore_right, rgb, alpha)
    return parts


def fiddle():
    """Rối kéo nhị: đầu, thân, hai chân, cây vĩ, hai cánh tay trên, cẳng tay trái cầm đàn, cẳng tay phải."""
    image = layer("fiddle")
    size = image.size
    data = np.asarray(image, np.float32)
    rgb = data[..., :3]
    # Bóng của con này trong mờ, còn hình thì đặc
    alpha = np.clip((data[..., 3] - 120) / 125, 0, 1) * 255

    head = polygon(size, [(470, 100), (532, 100), (628, 172), (640, 235), (656, 262), (648, 326), (616, 332), (620, 366), (600, 384), (565, 396), (500, 409), (450, 403), (412, 388), (394, 400), (379, 416), (364, 416), (352, 272), (392, 226), (338, 215), (334, 170), (400, 170)])
    bow = polygon(size, [(58, 694), (82, 688), (750, 566), (778, 562), (784, 582), (750, 586), (86, 708), (60, 712)])
    neck = polygon(size, [(110, -2), (175, -2), (222, 60), (234, 100), (258, 110), (258, 186), (242, 192), (276, 324), (300, 440), (358, 646), (328, 650), (278, 440), (243, 325), (203, 197), (86, 197), (86, 98), (188, 95), (163, 42), (157, 82), (116, 70)])
    sleeve = polygon(size, [(222, 337), (240, 326), (262, 321), (282, 326), (302, 345), (326, 368), (330, 400), (312, 412), (316, 436), (302, 446), (270, 452), (268, 520), (250, 590), (226, 642), (190, 672), (150, 670), (108, 652), (82, 616), (82, 594), (101, 580), (108, 520), (128, 450), (163, 395), (203, 370)])
    fore_left = np.maximum(neck, sleeve)
    fore_right = polygon(size, [(726, 574), (750, 566), (790, 555), (850, 548), (907, 565), (907, 700), (870, 800), (760, 796), (742, 768), (700, 724), (708, 640)])
    front = np.max([fore_left, bow, fore_right], axis=0)
    behind = paint_behind(rgb, alpha, np.maximum(front, head), smooth=True)
    # Hình in chỉ có hai màu hồng và kem: ép phần vẽ bù về hai màu đó, không thì thành mảng nhoè
    covered = ndimage.gaussian_filter((np.maximum(front, head) > 0.05).astype(np.float32), 2)[..., None]
    tone = np.clip((behind[..., 1:2] - 118) / 60, 0, 1)
    behind = behind * (1 - covered) + (np.array(SHADOWS["fiddle"], np.float32) * (1 - tone) + np.array((255, 245, 235), np.float32) * tone) * covered
    whole = np.maximum(alpha, front * 255)

    parts = {}
    hip = polygon(size, [(233, 745), (234, 700), (330, 730), (350, 768)], [(292, 762, 40)])
    cut(parts, "leg-left", polygon(size, [(236, 742), (300, 748), (346, 768), (368, 800), (396, 925), (330, 968), (278, 992), (245, 1035), (256, 1060), (238, 1184), (150, 1184), (102, 1120), (106, 1085), (170, 1050), (172, 980), (194, 880), (222, 790)]), rgb, alpha, hip)
    cut(parts, "leg-right", polygon(size, [(482, 790), (530, 790), (536, 806), (608, 880), (592, 910), (608, 960), (603, 1085), (748, 1150), (738, 1176), (690, 1200), (540, 1200), (518, 1170), (524, 1070), (500, 950), (484, 940), (492, 830)]), rgb, alpha, polygon(size, [(478, 740), (530, 740), (532, 800), (492, 805)]))
    upper_left = polygon(size, [(368, 416), (330, 437), (300, 446), (270, 452), (250, 500), (222, 530), (190, 620), (215, 640), (250, 620), (272, 590), (290, 560), (322, 520), (352, 470)])
    past_left = past(size, (338, 480), (215, 600), 46)
    cut(parts, "upper-left", upper_left * (1 - past_left), behind, whole, polygon(size, [], [(338, 480, 42), (215, 600, 28)]))
    upper_right = polygon(size, [(586, 440), (640, 467), (690, 514), (736, 572), (752, 640), (728, 690), (704, 726), (680, 702), (640, 652), (614, 648), (625, 590), (622, 545), (604, 490)])
    past_right = past(size, (612, 500), (742, 640), 46)
    cut(parts, "upper-right", upper_right * (1 - past_right), behind, whole, polygon(size, [], [(612, 500, 42), (742, 640, 40)]))
    under_chin = polygon(size, [(400, 380), (600, 370), (596, 420), (385, 420)]) * 255
    torso = np.max([polygon(size, [(368, 424), (385, 400), (400, 378), (602, 366), (600, 440), (634, 474), (634, 560), (630, 610), (606, 655), (618, 697), (562, 727), (553, 747), (532, 752), (532, 792), (480, 792), (410, 799), (330, 768), (270, 745), (232, 738), (230, 700), (260, 640), (318, 603), (287, 585), (290, 545), (318, 500), (330, 445)]), upper_left * past_left, upper_right * past_right], axis=0)
    cut(parts, "cap-left", patch(size, 338, 480, 58) * torso, behind, whole)
    cut(parts, "cap-right", patch(size, 612, 500, 58) * torso, behind, whole)
    cut(parts, "body", torso, behind, np.maximum(whole, under_chin))
    cut(parts, "head", head, rgb, alpha)
    cut(parts, "bow", bow, rgb, alpha)
    # Đàn là khớp riêng, nằm sau bàn tay, để luôn dựng đứng dù cẳng tay xoay
    cut(parts, "strings", neck * (1 - sleeve) * (1 - bow), rgb, alpha, polygon(size, [(243, 322), (275, 322), (302, 446), (278, 446)]))
    cut(parts, "fore-left", sleeve, rgb, alpha)
    cut(parts, "fore-right", fore_right * (1 - polygon(size, [(700, 560), (750, 566), (764, 566), (766, 580), (750, 584), (700, 590)]) * (np.mgrid[0 : size[1], 0 : size[0]][1] < 735)), rgb, alpha)
    return parts


def layer(name):
    from scene_layers import merge  # đọc web.pdf mất vài giây, chỉ làm khi cần

    picture = merge(name)
    return picture.crop(picture.getchannel("A").getbbox())


PUPPETS = {"fan": fan, "drum": drum, "fiddle": fiddle}
SHADOWS = {"fan": SHADOW, "drum": SHADOW, "fiddle": (237, 26, 113)}

BOXES = Path("src/puppet/parts.json")
boxes = json.loads(BOXES.read_text("utf8")) if BOXES.exists() else {}
for name in sys.argv[1:] or PUPPETS:
    boxes[name] = {}
    folder = Path("src/assets/puppet") / name
    folder.mkdir(parents=True, exist_ok=True)
    for part, pixels in PUPPETS[name]().items():
        picture = Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8), "RGBA")
        box = picture.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
        picture = picture.crop(box)
        picture.save(folder / f"{part}.webp", quality=86, alpha_quality=92, method=6)
        # Bóng: đúng dáng khớp, tô phẳng một màu; mịn vừa đủ nên xuất nhỏ một nửa
        alpha = picture.getchannel("A").point(lambda v: min(255, v * 2))
        flat = Image.new("RGBA", picture.size, (*SHADOWS[name], 0))
        flat.putalpha(alpha)
        flat.resize((picture.width // 2, picture.height // 2), Image.LANCZOS).save(folder / f"{part}-shadow.webp", quality=60, method=6)
        boxes[name][part] = {"x": box[0], "y": box[1], "width": picture.width, "height": picture.height}
    print(name, *boxes[name])
# Mỗi khớp một dòng cho dễ đọc
rows = lambda parts: ",\n".join(f'    "{part}": {json.dumps(at)}' for part, at in parts.items())
BOXES.write_text("{\n" + ",\n".join(f'  "{name}": {{\n{rows(parts)}\n  }}' for name, parts in boxes.items()) + "\n}\n", "utf8", newline="\n")
