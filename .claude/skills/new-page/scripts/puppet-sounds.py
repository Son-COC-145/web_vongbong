"""Làm tiếng trống, đàn tranh (bộ mẫu VCSL) và đàn nhị (bộ aliexpress-erhu) cho trang /mua-roi vào src/assets/puppet/sound/.
Cả hai bộ đều có giấy phép CC0.

Dùng: python puppet-sounds.py <đường dẫn ffmpeg>

Mẫu gốc tải về .visual/vcsl/, có rồi thì dùng lại. Chỗ lặp của từng nốt đàn nhị ghi vào erhu.json.
Nốt đàn tranh được chỉnh về đúng cao độ (440 Hz); tên file là số nốt MIDI, sound.ts đọc theo tên này.
"""
import json
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path

import numpy as np
from scipy import signal

sys.stdout.reconfigure(encoding="utf-8")
FFMPEG = sys.argv[1]
VCSL = "https://raw.githubusercontent.com/sgossner/VCSL/master/"
ERHU = "https://raw.githubusercontent.com/sfzinstruments/aliexpress-erhu/HEAD/Samples/sus/"
CACHE = Path(".visual/vcsl")
TARGET = Path("src/assets/puppet/sound")
RATE = 44100
DRUMS = "Membranophones/Struck Membranophones/"


def load(path, base=VCSL):
    local = CACHE / path.replace("/", "_")
    if not local.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(base + urllib.parse.quote(path), timeout=60) as response:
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


def endless(sound):
    """Nốt kéo dài mãi được: san độ to, rồi chọn hai chỗ có sóng khớp nhau nhất làm đầu và cuối vòng lặp, hoà vào nhau 0,2 giây."""
    window = round(0.12 * RATE)
    power = np.convolve(sound**2, np.hanning(window) / np.hanning(window).sum(), "same") ** 0.5
    steady = np.median(power[round(0.4 * RATE) : round(1.4 * RATE)])
    # Hết đoạn kéo vĩ thì độ to tụt hẳn
    stop = round(0.4 * RATE) + np.argmax(power[round(0.4 * RATE) :] < steady * 0.4) - round(0.12 * RATE)
    flat = sound * (steady / np.maximum(power, steady * 0.3)) ** 0.8
    rise = np.clip(np.arange(len(sound)) / (0.35 * RATE), 0, 1)  # giữ nguyên lúc vĩ mới bắt dây
    sound = sound * (1 - rise) + flat * rise

    fade = round(0.2 * RATE)
    energy = np.concatenate([[0], np.cumsum(sound**2)])
    best = (0, 0, 0)
    for end in range(round(1.35 * RATE), stop, round(0.01 * RATE)):
        # Đoạn 0,2 giây trước `end` giống nhất với đoạn trước `start` nào
        first, last = round(0.45 * RATE), end - round(0.8 * RATE)
        tail = sound[end - fade : end]
        match = signal.correlate(sound[first - fade : last], tail, "valid", "fft")
        starts = np.arange(first, first + len(match))
        match = match / np.sqrt((energy[starts] - energy[starts - fade]) * (tail @ tail))
        best = max(best, (match.max(), int(starts[match.argmax()]), end))
    quality, start, end = best
    tail = sound[end - fade : end]
    blend = np.sin(np.linspace(0, np.pi / 2, fade)) ** 2
    looped = np.concatenate([sound[:end], sound[start : start + round(0.12 * RATE)]])
    looped[end - fade : end] = tail * (1 - blend) + sound[start - fade : start] * blend
    return looped / np.sqrt(np.mean(looped[start:end] ** 2)), start / RATE, end / RATE, quality


def biquad(sound, kind, frequency, q, gain=0):
    """Bộ lọc theo công thức của trình duyệt (Audio EQ Cookbook)."""
    w = 2 * np.pi * frequency / RATE
    alpha, cos, amp = np.sin(w) / (2 * q), np.cos(w), 10 ** (gain / 40)
    b, a = {
        "peaking": ([1 + alpha * amp, -2 * cos, 1 - alpha * amp], [1 + alpha / amp, -2 * cos, 1 - alpha / amp]),
        "lowpass": ([(1 - cos) / 2, 1 - cos, (1 - cos) / 2], [1 + alpha, -2 * cos, 1 - alpha]),
        "highpass": ([(1 + cos) / 2, -1 - cos, (1 + cos) / 2], [1 + alpha, -2 * cos, 1 - alpha]),
    }[kind]
    return signal.lfilter(np.array(b) / a[0], np.array(a) / a[0], sound)


def mellow(sound):
    """Cây nhị này thu sát nên gắt: bớt quãng mũi và quãng chói, thêm phần ấm (khách chọn mẫu tiếng này 29/12/2026)."""
    for band in (("peaking", 1400, 0.8, -7), ("peaking", 3000, 0.9, -6), ("peaking", 420, 0.7, 5), ("lowpass", 4200, 0.707), ("highpass", 180, 0.707)):
        sound = biquad(sound, *band)
    return sound


# Đàn nhị: đúng các nốt của giai điệu trong sound.ts, mỗi nốt lấy bản thu có vòng lặp khớp hơn. Bộ này ghi tên cao hơn thật một quãng tám.
loops = {}
for old in TARGET.glob("erhu-*.mp3"):
    old.unlink()
for name, midi in {"d5": 62, "e5": 64, "g5": 67, "a5": 69, "b5": 71, "d6": 74}.items():
    takes = []
    for take in (1, 2):
        note = load(f"erhu_{name}_sus_rr{take}.wav", ERHU)
        ratio = 440 * 2 ** ((midi - 69) / 12) / pitch(note)
        assert 0.96 < ratio < 1.04, (name, ratio)
        takes.append((*endless(np.interp(np.arange(0, len(note) - 1, ratio), np.arange(len(note)), note)), ratio))
    sound, start, end, quality, ratio = max(takes, key=lambda take: take[3])
    sound = mellow(sound) * 0.3
    loops[midi] = [round(start, 4), round(end, 4)]
    target = TARGET / f"erhu-{midi}.mp3"
    subprocess.run(
        [FFMPEG, "-v", "error", "-y", "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-i", "-", "-map_metadata", "-1", "-b:a", "96k", target],
        input=sound.astype(np.float32).tobytes(),
        check=True,
    )
    level = np.sqrt(np.mean(sound[round(start * RATE) : round(end * RATE)] ** 2))
    print(f"{target}: lặp {start:.2f}–{end:.2f} giây, khớp {quality:.2f}, chỉnh {-1200 * np.log2(ratio):+.0f} cent, độ to {level:.3f}, đỉnh {np.abs(sound).max():.2f}, {target.stat().st_size / 1024:.0f} KB")
(TARGET / "erhu.json").write_text(json.dumps(loops) + "\n", "utf8", newline="\n")
