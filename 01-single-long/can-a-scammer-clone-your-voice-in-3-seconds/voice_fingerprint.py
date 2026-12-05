import math

def build_wave(pitch_hz, cadence_hz, duration_s=1.0, sample_rate=8000):
    """Synthesize a simple acoustic tone with distinct pitch and speaking cadence."""
    samples = []
    for i in range(int(duration_s * sample_rate)):
        t = i / sample_rate
        envelope = 0.55 + 0.45 * math.sin(2 * math.pi * cadence_hz * t)
        wave = envelope * (math.sin(2 * math.pi * pitch_hz * t) + 0.35 * math.sin(4 * math.pi * pitch_hz * t))
        samples.append(wave)
    return samples

def voice_fingerprint(samples, sample_rate=8000):
    """Extract basic acoustic features: RMS energy and zero-crossing pitch estimate."""
    rms = math.sqrt(sum(s * s for s in samples) / len(samples))
    crossings = sum(1 for a, b in zip(samples, samples[1:]) if (a >= 0) != (b >= 0))
    est_pitch_hz = (crossings / 2) / (len(samples) / sample_rate)
    return round(est_pitch_hz, 1), round(rms, 3)

voices = [
    ("Speaker A (deeper, calm cadence)", 125, 3.0),
    ("Speaker B (brighter, brisk cadence)", 220, 5.5),
]
for label, pitch, cadence in voices:
    est_hz, energy = voice_fingerprint(build_wave(pitch, cadence))
    print(f"{label}: est_pitch={est_hz} Hz | loudness_rms={energy}")
print("Sound becomes measurable numbers -> pitch, rhythm, and resonance form a voice fingerprint.")
