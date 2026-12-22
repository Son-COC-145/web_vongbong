# Đọc bản thiết kế gốc image/web.pdf (chỉ đọc, không sửa file).
# Dùng:
#   python read-pdf.py 3 5              xuất trang 3 và 5: ảnh đối chiếu + số đo
#   python read-pdf.py --image 86       tách ảnh nhúng số 86 (kèm nền trong suốt)
# Kết quả nằm trong .visual/pdf/:
#   trang-N.png   ảnh trang rộng 1920, dùng cho visual-check --design
#   trang-N.txt   chữ (x, đường chân chữ, cỡ, font, màu), ảnh nhúng, hình vector; đơn vị trùng --x --y --size
#   img/<số>.png  ảnh nhúng đã tách
# Cần PyMuPDF: python -m pip install pymupdf
import argparse
import pathlib
import sys

import pymupdf

sys.stdout.reconfigure(encoding="utf-8")
parser = argparse.ArgumentParser()
parser.add_argument("pages", nargs="*", type=int, help="số trang, bắt đầu từ 1; bỏ trống là mọi trang")
parser.add_argument("--image", nargs="+", type=int, default=[], help="số của ảnh nhúng cần tách")
parser.add_argument("--pdf", default="image/web.pdf")
args = parser.parse_args()

out = pathlib.Path(".visual/pdf")
(out / "img").mkdir(parents=True, exist_ok=True)
doc = pymupdf.open(args.pdf)


def box(rect):
    return f"x={rect[0]:.1f} y={rect[1]:.1f} rộng={rect[2] - rect[0]:.1f} cao={rect[3] - rect[1]:.1f}"


def color(value):
    return "#%02x%02x%02x" % tuple(round(part * 255) for part in value) if value else "không"


def describe(page):
    yield f"Trang {page.number + 1}: {page.rect.width:.1f} x {page.rect.height:.1f}"
    yield "\n# Chữ (Illustrator ghi mọi độ đậm là Montserrat-Thin: độ đậm phải suy từ bề rộng dòng)"
    for block in page.get_text("dict")["blocks"]:
        for line in block.get("lines", []):
            spans = line["spans"]
            first = spans[0]
            text = "".join(span["text"] for span in spans)
            turned = "" if abs(line["dir"][0] - 1) < 0.001 else " (xoay)"
            yield (
                f"x={first['origin'][0]:.1f} chân={first['origin'][1]:.1f} rộng={line['bbox'][2] - line['bbox'][0]:.1f} "
                f"cỡ={first['size']:.2f} {first['font']} #{first['color']:06x}{turned} | {text}"
            )
    yield "\n# Ảnh nhúng (số dùng cho --image)"
    for image in page.get_image_info(xrefs=True):
        yield f"số={image['xref']} {box(image['bbox'])} ({image['width']}x{image['height']}px)"
    yield "\n# Hình vector lớn hơn 20 đơn vị"
    for shape in page.get_drawings():
        rect = shape["rect"]
        if max(rect.width, rect.height) > 20:
            yield f"{box(rect)} nền={color(shape.get('fill'))} độ đục={shape.get('fill_opacity')} viền={color(shape.get('color'))} dày={shape.get('width')}"


for xref in args.image:
    mask = doc.extract_image(xref).get("smask", 0)
    pixmap = pymupdf.Pixmap(doc, xref)
    if pixmap.colorspace and pixmap.colorspace.n > 3:
        pixmap = pymupdf.Pixmap(pymupdf.csRGB, pixmap)
    if mask:
        alpha = pymupdf.Pixmap(doc, mask)
        if (alpha.width, alpha.height) == (pixmap.width, pixmap.height):
            pixmap = pymupdf.Pixmap(pymupdf.Pixmap(pixmap, 0) if pixmap.alpha else pixmap, alpha)
        else:
            print(f"Ảnh {xref}: mặt nạ khác cỡ ({alpha.width}x{alpha.height}), nền chưa được tách")
    file = out / "img" / f"{xref}.png"
    pixmap.save(file)
    print(file, f"{pixmap.width}x{pixmap.height}")

if not args.image or args.pages:
    for number in args.pages or range(1, len(doc) + 1):
        page = doc[number - 1]
        zoom = 1920 / page.rect.width
        page.get_pixmap(matrix=pymupdf.Matrix(zoom, zoom), alpha=False).save(out / f"trang-{number}.png")
        (out / f"trang-{number}.txt").write_text("\n".join(describe(page)), encoding="utf-8")
        print(out / f"trang-{number}.png", out / f"trang-{number}.txt")
