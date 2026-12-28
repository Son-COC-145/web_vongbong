"""Làm tiếng trống và đàn tranh cho trang /mua-roi từ bộ mẫu VCSL (giấy phép CC0) vào src/assets/puppet/sound/.

Dùng: python puppet-sounds.py <đường dẫn ffmpeg>

Mẫu gốc tải về .visual/vcsl/, có rồi thì dùng lại. Tiếng nhị không có file: tổng hợp trong src/puppet/sound.ts.
Nốt đàn tranh được chỉnh về đúng cao độ (440 Hz); tên file là số nốt MIDI, sound.ts đọc theo tên này.
"""
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np

sys.stdout.reconfigure(encoding="utf-8")
FFMPEG = sys.argv[1]
VCSL = "https://raw.githubusercontent.com/sgossner/VCSL/master/"
CACHE = Path(".visual/vcsl")
TARGET = Path("src/assets/puppet/sound")
RATE = 44100
DRUMS = "Membranophones/Struck Membranophones/"


def load(path):
    local = CACHE / path.replace("/", "_")
    if not local.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(VCSL + urllib.parse.quote(path), timeout=60) as response:
            local.write_bytes(response.read())
    raw = subprocess.run(
        [FFMPEG, "-v", "error", "-i", local, "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-"], capture_output=True, check=True
    )
    sound = np.frombuffer(raw.stdout, np.float32).astype(float)
    # Bỏ khoảng lặng ở đầu, nếu không tiếng sẽ trễ hơn hình
    start = np.argmax(np.abs(sound) > np.abs(sound).max() * 0.03)
    return sound[max(0, start - 40) :]


def pitch(sound):
    part = sound[8000:40000] * np.hanning(32000)
    spectrum = np.abs(np.fft.rfft(part, 1 << 18)) ** 2
    same = np.fft.irfft(spectrum)[: RATE // 60]
    low = RATE // 1200
    peaks = [i for i in range(low, len(same) - 1) if same[i - 1] < same[i] >= same[i + 1]]
    best = max(same[i] for i in peaks)
    k = next(i for i in peaks if same[i] > best * 0.93)
    a, b, c = same[k - 1 : k + 2]
    return RATE / (k + (a - c) / (2 * (a - 2 * b + c)))


def save(name, sound, seconds):
    sound = sound[: round(seconds * RATE)].copy()
    tail = round(min(0.6, seconds / 2) * RATE)
    sound[-tail:] *= np.cos(np.linspace(0, np.pi / 2, tail)) ** 2
    sound[:20] *= np.linspace(0, 1, 20)
    sound *= 0.8 / np.abs(sound).max()
    target = TARGET / f"{name}.mp3"
    subprocess.run(
        [FFMPEG, "-v", "error", "-y", "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-i", "-", "-map_metadata", "-1", "-b:a", "80k", target],
        input=sound.astype(np.float32).tobytes(),
        check=True,
    )
    print(f"{target}: {len(sound) / RATE:.2f} giây, {target.stat().st_size / 1024:.0f} KB")


TARGET.mkdir(parents=True, exist_ok=True)

# Mặt trống: "tùng"
for index in (1, 2):
    save(f"drum-{index}", load(f"{DRUMS}Tom 2/Mallet/TomL_HitM_v4_rr{index}_Mid.wav"), 2)

# Tang trống: "cắc", tiếng gõ vành pha tiếng mõ gỗ
wood = load("Idiophones/Struck Idiophones/Woodblock/wood_click_f_rr1.wav")[: RATE // 2]
for index in (1, 2):
    rim = load(f"{DRUMS}Tom 1/TomH_rimS_v4_rr{index}_Mid.wav")[: RATE // 2]
    save(f"rim-{index}", rim / np.abs(rim).max() + 0.45 * wood / np.abs(wood).max(), 0.5)

# Đàn tranh: cách nhau 3–5 nửa cung, các nốt ở giữa thì sound.ts đổi tốc độ phát. VCSL ghi tên thấp hơn thật một quãng tám.
for name, midi in {"F#2": 54, "b2": 59, "D#3": 63, "G#3": 68, "C#4": 73, "F#4": 78}.items():
    note = load(f"Chordophones/Zithers/Dan Tranh/Normal/{name}_mf_1.wav")
    ratio = 440 * 2 ** ((midi - 69) / 12) / pitch(note)
    assert 0.96 < ratio < 1.04, (name, ratio)
    note = np.interp(np.arange(0, len(note) - 1, ratio), np.arange(len(note)), note)
    save(f"zither-{midi}", note, 2.6)
