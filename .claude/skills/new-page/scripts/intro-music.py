"""Cắt nhạc mở màn từ bài khách đưa thành src/assets/home/intro/music.mp3 (khách chọn 8–9 giây đầu, 28/12/2026).

Dùng: python intro-music.py <đường dẫn ffmpeg>

Dừng ở tiếng gõ 8,84 giây: ngay sau đó tiếng trầm tắt hẳn (8,90 → 9,03) nên là chỗ nghỉ tự nhiên của bài.
Từ đó chỉ giữ nốt đàn đang ngân cho nhỏ dần, lọc bỏ tiếng trầm của câu nhạc kế tiếp.
Các mốc trống phải khớp HeroIntro.tsx, HeroIntro.module.css, HeroSection.module.css, Header.module.css và --lights-on.
"""
import subprocess
import sys

import numpy as np
from scipy.signal import butter, sosfiltfilt

sys.stdout.reconfigure(encoding="utf-8")
FFMPEG = sys.argv[1]
SOURCE = "image/v14044g50000d5vbhevog65obpe2h88g.mp3"
TARGET = "src/assets/home/intro/music.mp3"
RATE = 44100
STOP, END = 8.92, 9.75

raw = subprocess.run([FFMPEG, "-v", "error", "-i", SOURCE, "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-"], capture_output=True, check=True)
song = np.frombuffer(raw.stdout, np.float32).reshape(-1, 2).astype(float)[: round((END + 0.5) * RATE)]
second = np.arange(len(song)) / RATE

ringing = sosfiltfilt(butter(4, 480, "high", fs=RATE, output="sos"), song, axis=0)
full = np.clip((STOP + 0.08 - second) / 0.08, 0, 1)[:, None]
fade = np.clip((END - second) / (END - STOP), 0, 1)[:, None] ** 1.6
music = (song * full + ringing * (1 - full)) * fade
music = music[: round(END * RATE)]
music *= 10 ** (-1.5 / 20) / np.abs(music).max()

subprocess.run(
    [FFMPEG, "-v", "error", "-y", "-f", "f32le", "-ac", "2", "-ar", str(RATE), "-i", "-", "-map_metadata", "-1", "-b:a", "160k", TARGET],
    input=music.astype(np.float32).tobytes(),
    check=True,
)
print(f"{TARGET}: {len(music) / RATE:.2f} giây")
