"""Cắt chuyển động của ba hình "Ba lớp Bóng" từ TVC khách đưa thành src/assets/about/motion/*.mp4 (khách yêu cầu 28/12/2026).

Dùng: python tvc-figures.py <đường dẫn ffmpeg>

Mỗi đoạn bắt đầu ngay sau khi vệt chuyển cảnh trước rời khung và dừng ngay trước khi vệt sau ló ra ở góc phải.

Mỗi hình có hai bản: <tên>.mp4 đủ khung 16:9, và <tên>-tall.mp4 cho điện thoại, cắt sát hai bên hình và che các dòng chữ ở
góc (chữ bị cắt ngang và quá nhỏ để đọc; trên trang đã có tên từng lớp bóng).
"""
import os
import subprocess
import sys

sys.stdout.reconfigure(encoding="utf-8")
FFMPEG = sys.argv[1]
TVC = "image/00_MASTER_TVC_VongBong_30s (1).mp4"
TARGET = "src/assets/about/motion"
FPS = 60
# Khung đầu và số khung của từng đoạn
CLIPS = {"nghe": (212, 109), "sac": (351, 109), "thieng": (489, 109)}
# Bản điện thoại: mép trái, mép phải, rồi các ô chữ phải che (trái, trên, phải, dưới), tất cả tính theo tỉ lệ khung hình.
# Hai ô cuối của "thieng" ôm sát chữ “CÔ”, vì mép đèn lồng nằm ngay cạnh.
TALL = {
    "nghe": (0.245, 0.72, [(0.2, 0.04, 0.318, 0.345), (0.622, 0.79, 0.75, 0.88)]),
    "sac": (0.19, 0.73, [(0.1, 0.04, 0.297, 0.325), (0.1, 0.845, 0.3, 0.92), (0.59, 0.845, 0.75, 0.92), (0.64, 0.06, 0.75, 0.165)]),
    "thieng": (0.255, 0.68, [(0.2, 0.04, 0.318, 0.345), (0.2, 0.81, 0.268, 0.88), (0.6, 0.815, 0.75, 0.885), (0.662, 0.165, 0.75, 0.196), (0.6725, 0.16, 0.75, 0.214)]),
}
# Chữ bắt đầu hiện từ giây này, sau khi vòng loang đã ra khỏi khung
TEXT_FROM = 0.68
# File TVC không ghi hệ màu; không chỉ rõ bt709 thì ffmpeg đọc nhầm sang bt601, màu hồng và xanh bị lệch
READ = "scale=in_color_matrix=bt709:in_range=tv,format=gbrp"
# Đưa nền TVC (254, 244, 235) về đúng nền trang --cream-warm (255, 245, 235) để không lộ mép khung
CREAM = "lutrgb=r='clip(val+1,0,255)':g='clip(val+1,0,255)'"

os.makedirs(TARGET, exist_ok=True)
for name, (first, count) in CLIPS.items():
    file = f"{TARGET}/{name}.mp4"
    side_left, side_right, texts = TALL[name]
    tall_width = round(1920 * (side_right - side_left) / 2) * 2
    covers = ",".join(
        f"drawbox=x={round(x0 * 1920)}:y={round(y0 * 1080)}:w={round((x1 - x0) * 1920)}:h={round((y1 - y0) * 1080)}"
        f":color=0xfff5eb:t=fill:enable='gte(t,{TEXT_FROM})'"
        for x0, y0, x1, y1 in texts
    )
    tall = f"{covers},crop={tall_width}:1080:{round(1920 * side_left / 2) * 2}:0,"
    for output, extra in ((file, ""), (file.replace(".mp4", "-tall.mp4"), tall)):
        subprocess.run(
            [FFMPEG, "-v", "error", "-y", "-ss", f"{first / FPS:.4f}", "-i", TVC, "-frames:v", str(count), "-an", "-map_metadata", "-1",
             "-vf", f"{READ},{CREAM},{extra}scale=out_color_matrix=bt709:out_range=tv,format=yuv420p",
             "-c:v", "libx264", "-preset", "veryslow", "-crf", "20", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
             "-movflags", "+faststart", output],
            check=True,
        )
        print(f"{output}: {os.path.getsize(output) // 1024} KB, khung {tall_width if extra else 1920}/1080")
