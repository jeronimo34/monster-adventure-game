"""Render the game's original one-shot effects (Python 3 + NumPy)."""

from pathlib import Path
import wave

import numpy as np

RATE = 44100
OUT = Path(__file__).resolve().parents[1] / "assets" / "sfx"
OUT.mkdir(parents=True, exist_ok=True)
rng = np.random.default_rng(702)


def layer(start, length, signal, gain, attack, decay):
    t = np.arange(round(length * RATE)) / RATE
    envelope = np.minimum(1, t / attack) * np.exp(-decay * np.maximum(0, t - attack) / length)
    envelope *= np.minimum(1, (length - t) / .008)
    return round(start * RATE), gain * signal(t) * envelope


def sweep(start, length, high, low, gain, attack=.002, decay=4):
    def oscillator(t):
        hz = low + (high - low) * np.exp(-5 * t / length)
        return np.sin(2 * np.pi / RATE * np.cumsum(hz))
    return layer(start, length, oscillator, gain, attack, decay)


def air(start, length, low, high, gain, attack=.002, decay=4):
    def filtered(t):
        f = np.fft.rfftfreq(len(t), 1 / RATE)
        spectrum = np.fft.rfft(rng.normal(size=len(t)))
        band = np.minimum(1, f / low) ** 3 / np.maximum(1, f / high) ** 3
        x = np.fft.irfft(spectrum * band, len(t))
        return x / x.std()
    return layer(start, length, filtered, gain, attack, decay)


def ring(start, length, hz, gain):
    return [sweep(start, length, hz * ratio, hz * ratio, gain / (i + 1))
            for i, ratio in enumerate((1, 1.49, 2.13, 2.71))]


def render(name, *layers):
    x = np.zeros(max(offset + len(y) for offset, y in layers))
    for offset, y in layers:
        x[offset:offset + len(y)] += y
    x = np.tanh(x)
    # Match the loudest 60 ms rather than boosting long, quiet tails.
    energy = np.cumsum(x * x)
    n = round(.06 * RATE)
    rms = np.sqrt(np.max(energy[n:] - energy[:-n]) / n)
    x *= min(.73 / np.max(np.abs(x)), .18 / rms)
    x[-1] = 0
    with wave.open(str(OUT / (name + ".wav")), "wb") as wav:
        wav.setparams((1, 2, RATE, 0, "NONE", "not compressed"))
        wav.writeframes(np.rint(x * 32767).astype("<i2").tobytes())


render("select", air(0, .024, 1400, 5500, .32), *ring(.004, .085, 1240, .25))
render("dodge", air(0, .235, 340, 1250, .55, .066), air(.028, .14, 1700, 4300, .14, .038))
render("attack", air(0, .17, 950, 6200, .36, .026), sweep(.01, .14, 1200, 155, .35),
       air(.046, .16, 160, 640, .52), sweep(.045, .21, 225, 64, .77))
render("hit", air(0, .072, 670, 3200, .6), sweep(0, .31, 182, 46, .92),
       air(.014, .32, 88, 370, .47), sweep(.028, .17, 330, 91, .35))
render("guard", air(0, .11, 610, 4000, .48), *ring(0, .28, 391, .62),
       sweep(.005, .19, 176, 89, .64))
render("parry", air(0, .065, 2000, 7400, .51), *ring(.002, .65, 1120, .52),
       *ring(.029, .46, 1683, .27), sweep(0, .18, 360, 108, .45))

render("fang", air(0, .09, 180, 630, .48, .016), air(.019, .065, 900, 4300, .65),
       air(.065, .085, 450, 2250, .55), sweep(.023, .22, 265, 65, .87))
render("flame", air(0, .58, 90, 570, .63, .035), air(.03, .55, 740, 3000, .19, .06),
       *[air(rng.uniform(.05, .46), .036, 1900, 5800, .23) for _ in range(17)])
render("frost", air(0, .22, 2700, 8000, .31), *ring(0, .38, 925, .46),
       *[sweep(rng.uniform(.01, .21), .24, f, f * .95, .17)
         for f in rng.uniform(1450, 4700, 11)])
render("drain", air(0, .48, 320, 1300, .28, .29), sweep(0, .48, 77, 490, .46, .3),
       sweep(.29, .28, 280, 63, .75))
render("mark", sweep(0, .34, 620, 108, .54), *ring(.035, .36, 302, .41),
       air(0, .22, 400, 1750, .25))
render("ward", *ring(0, .65, 535, .45), sweep(0, .39, 120, 545, .24, .13),
       air(0, .42, 650, 2150, .29, .047))
render("rage", air(0, .51, 105, 590, .64), sweep(0, .49, 210, 43, .9),
       air(.08, .25, 620, 2450, .42), sweep(.09, .32, 160, 54, .77))
render("burst", air(0, .14, 1500, 7400, .38), sweep(0, .28, 590, 60, .76),
       *ring(.018, .32, 856, .43))
render("prayer", air(0, .69, 750, 2800, .15, .14),
       *[sweep(i * .07, .54, f * .96, f, .23, .052) for i, f in enumerate((524, 786, 1048, 1572))])

render("caught", sweep(0, .21, 880, 175, .48), air(0, .2, 490, 2600, .23, .08),
       *ring(.15, .72, 990, .41), *ring(.24, .67, 1485, .24))
render("fusion", air(0, .62, 160, 1800, .28, .47), sweep(0, .56, 62, 460, .4, .44),
       sweep(.48, .64, 215, 48, .86), air(.48, .42, 240, 4100, .4), *ring(.52, .97, 710, .35))
render("success", air(0, .47, 660, 2600, .21, .065), *ring(.015, .88, 660, .45),
       *ring(.115, .87, 1320, .24))
render("phase", sweep(0, .91, 147, 38, .8), air(0, .93, 89, 440, .52, .08),
       air(.12, .7, 730, 2900, .21, .21))
render("defeat", sweep(0, 1.83, 138, 35, .32, .045, 2), air(0, 1.75, 62, 210, .18, .09),
       *[sweep(t, .26, 148, 52, v) for t, v in [(0, .9), (.18, .6), (.84, .62), (1.04, .38)]])
