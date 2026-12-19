"""Render the three non-boss loops with Python 3 and NumPy."""
from pathlib import Path
import wave

import numpy as np


RATE = 44100
OUT = Path(__file__).resolve().parents[1] / "assets" / "music"
CHORDS = {
    "d": (38, 3), "B": (34, 4), "F": (41, 4), "C": (36, 4),
    "g": (31, 3), "A": (33, 4), "a": (33, 3), "G": (31, 4), "e": (40, 3),
}

# Each phrase is one bar. Durations are in eighth notes; zero is a rest.
SCORES = {
    "map": (80, "dBFCdgBadBFCgBdA", [
        "69:3 65:1 62:4", "65:4 62:2 0:2", "69:3 72:1 69:2 65:2", "67:6 0:2",
        "69:3 65:1 62:4", "67:2 70:2 74:4", "77:4 74:2 70:2", "69:6 0:2",
        "74:3 69:1 65:4", "70:4 74:2 0:2", "72:3 69:1 65:2 69:2", "67:6 0:2",
        "70:2 74:2 79:4", "77:4 74:2 70:2", "69:3 65:1 62:4", "64:4 61:2 0:2",
    ]),
    "town": (90, "CGaFFCGGCeaFFCGG", [
        "64:2 67:2 72:4", "71:4 67:2 0:2", "69:2 72:2 76:4", "72:6 0:2",
        "69:2 65:2 60:4", "64:4 67:4", "71:2 67:2 62:4", "67:6 0:2",
        "72:2 76:2 79:4", "76:4 71:2 0:2", "72:2 69:2 64:4", "65:6 0:2",
        "69:2 72:2 77:4", "76:4 72:4", "71:2 67:2 62:2 67:2", "71:6 0:2",
    ]),
    "battle": (140, "dBCAdgBAdBFCgBdA", [
        "62:2 69:1 69:1 65:2 62:2", "65:4 70:2 74:2", "72:2 67:1 67:1 64:2 67:2", "69:6 0:2",
        "62:2 69:1 69:1 65:2 69:2", "70:4 67:2 74:2", "77:2 74:2 70:2 65:2", "64:4 61:2 0:2",
        "74:2 69:1 69:1 74:2 77:2", "74:4 70:2 65:2", "69:2 72:1 72:1 77:2 72:2", "76:6 0:2",
        "74:2 70:2 67:2 70:2", "74:4 77:2 74:2", "69:2 65:1 65:1 62:2 65:2", "64:4 61:2 0:2",
    ]),
}


def render(name, bpm, progression, phrases):
    beat = 60 / bpm
    frames = round(64 * beat * RATE)
    mix = np.zeros((frames, 2))
    rng = np.random.default_rng(417)
    combat = name == "battle"

    def play(kind, key, at, length, gain, pan=0):
        duration = length * beat
        t = np.arange(round((duration + .35) * RATE)) / RATE
        phase = 2 * np.pi * 440 * 2 ** ((key - 69) / 12) * t
        attack, release = .008, .045
        if kind == "drum":
            x = np.sin(phase + 8 * (1 - np.exp(-46*t))) * np.exp(-13*t)
            attack = .002
        elif kind == "brush":
            x = np.diff(rng.standard_normal(len(t)+1)) * np.exp(-32*t)
            attack = .002
        elif kind == "harp":
            x = sum(np.sin(h*phase) * np.exp(-h*3*t) / h for h in (1, 2, 3, 5))
            attack = .004
        elif kind == "strings":
            x = sum(np.sin(h*phase) / h**1.5 for h in range(1, 7))
            x += .55 * np.sin(phase * 1.002)
            attack, release = (.018, .024) if combat else (.21, .065)
        elif kind == "bass":
            x = (np.sin(phase) + .38*np.sin(2*phase)) * np.exp(-1.7*t)
        else:
            phase += .0016 * phase / (t+.1) * np.sin(2*np.pi*4.7*t) * .06
            x = np.sin(phase) + .19*np.sin(2*phase) + .08*np.sin(3*phase)
            attack = .045
        x *= gain * np.minimum(t/attack, 1) * np.exp(-np.maximum(t-duration, 0)/release)
        x[-300:] *= np.linspace(1, 0, 300)
        stereo = x[:, None] * np.array([1-pan, 1+pan])
        start = round(at * beat * RATE)
        # Carry releases across the loop rather than fading out the last beat.
        count = min(len(t), frames-start)
        mix[start:start+count] += stereo[:count]
        mix[:len(t)-count] += stereo[count:]

    for i, (chord, phrase) in enumerate(zip(progression, phrases)):
        root, third = CHORDS[chord]
        bar = i*4
        for j in (0, 2):
            play("bass", root, bar+j, 1.6, .13 if j == 0 else .094)
        if combat:
            for j in range(4):
                play("drum", root, bar+j, .8, [.19, .08, .15, .08][j])
                play("brush", 0, bar+j, .45, .022 if j%2 else .009, .24)
            for j, interval in enumerate((0, 7, 12, 7, 0, 7, third, 7)):
                play("strings", root+interval+12, bar+j/2, .28, .058 if j%2 == 0 else .033, -.3)
        else:
            for interval in (12, 19, 24+third):
                play("strings", root+interval, bar, 3.8, .018, .26)
            pattern = (12, 19, 24+third, 19) if name == "map" else (12, 24+third, 19, 24)
            for j, interval in enumerate(pattern):
                play("harp", root+interval, bar+j, .94, (.095, .056, .076, .054)[j], -.28)
                if name == "town" and j%2:
                    play("harp", root+19, bar+j, .8, .036, .21)
        pos = 0
        for token in phrase.split():
            key, ticks = map(int, token.split(":"))
            if key:
                assert (key-root) % 12 in (0, third, 7)
                play("strings" if combat else "flute", key, bar+pos/2, ticks*.44, .07, .07)
                if name == "town":
                    play("harp", key-12, bar+pos/2, ticks*.44, .048, .18)
            pos += ticks
        assert pos == 8

    dry = mix.copy()
    for delay, level in ((.037, .12), (.071, .08), (.119, .05), (.173, .03)):
        mix += level * np.roll(dry[:, ::-1], round(delay*RATE), axis=0)
    mix *= (.054 if combat else .048) / np.sqrt(np.mean(mix**2))
    assert np.max(abs(mix)) < .95
    with wave.open(str(OUT / f"{name}.wav"), "wb") as out:
        out.setparams((2, 2, RATE, 0, "NONE", "not compressed"))
        out.writeframes(np.rint(mix * 32767).astype("<i2").tobytes())


if __name__ == "__main__":
    for track, score in SCORES.items():
        render(track, *score)
