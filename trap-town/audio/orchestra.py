"""Writes parts as MIDI and plays them with FluidSynth and the free FluidR3 orchestra (MIT licence).

    apt-get install fluidsynth fluid-soundfont-gm
Times are seconds. `Part.note("D4", start, length, loudness)`; `Part.swell(a, b, from, to)` shapes long notes.
"""
import pathlib
import struct
import subprocess
import tempfile

import numpy as np
import soundfile as sf

SR = 48000
FONT = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
GM = dict(sitar=104, bansuri=73, shanai=111, kalimba=108, koto=107, trumpet=56, vibes=11, santur=15, ney=77, sorna=111, marimba=12, taiko=116, timpani=47, strings=48, slow_strings=49, tremolo=44, cello=42, bass=43, pizz=45, horns=60, trombones=57, tuba=58, choir=52, oohs=53, flute=77, reed=69, harp=46, oud=104, bells=14, glock=9, celesta=8, melodic_tom=117, violins=40)
STEP = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def key(name):
    n = STEP[name[0]]; i = 1
    while name[i] in "#b":
        n += 1 if name[i] == "#" else -1; i += 1
    return n + 12 * (int(name[i:]) + 1)


class Part:
    ch = 0                                                   # the channel: 9 is the drum kit

    def __init__(self, instrument, cents=0):
        self.program, self.events = GM[instrument], []
        if cents:                                            # a little off the piano's keys: Persian scales have notes between them
            v = int(8192 + cents / 200 * 8192); self.events.append((0, 0, bytes([0xE0, v & 127, v >> 7])))

    def note(self, name, at, length, loud=90):
        k = key(name) if isinstance(name, str) else name
        self.events += [(at, 1, bytes([0x90 | self.ch, k, int(max(1, min(127, loud)))])), (at + length, 0, bytes([0x80 | self.ch, k, 0]))]
        return self

    def chord(self, names, at, length, loud=90):
        for n in names.split():
            self.note(n, at, length, loud)
        return self

    def line(self, tune, loud=90, legato=1.0):
        """[(name, start), ..., (None, end)]: each note lasts until the next one."""
        for (n, a), (_, b) in zip(tune, tune[1:]):
            if n:
                self.note(n, a, (b - a) * legato, loud)
        return self

    def swell(self, a, b, lo, hi):
        for i in range(int((b - a) / 0.03) + 1):
            x = i * 0.03 / (b - a); self.events.append((a + i * 0.03, 0.5, bytes([0xB0 | self.ch, 11, int(max(1, min(127, lo + (hi - lo) * x)))])))
        return self

    def play(self, seconds):
        def var(n):
            o = [n & 127]; n >>= 7
            while n:
                o.insert(0, (n & 127) | 128); n >>= 7
            return bytes(o)
        track, last = b"\x00" + bytes([0xC0 | self.ch, self.program]), 0
        for t, _, m in sorted(self.events, key=lambda e: (e[0], e[1])):
            tick = round(max(0, t) * 960); track += var(tick - last) + m; last = tick
        track += b"\x83\x60\xff\x2f\x00"
        with tempfile.TemporaryDirectory() as d:
            mid, wav = pathlib.Path(d, "p.mid"), pathlib.Path(d, "p.wav")
            mid.write_bytes(b"MThd" + struct.pack(">IHHH", 6, 0, 1, 480) + b"MTrk" + struct.pack(">I", len(track)) + track)
            subprocess.run(["fluidsynth", "-ni", "-g", "0.8", "-R", "0", "-C", "0", "-r", str(SR), "-F", str(wav), FONT, str(mid)], check=True, capture_output=True)
            x, _ = sf.read(wav, always_2d=True)
        out = np.zeros((int(seconds * SR), 2)); n = min(len(x), len(out)); out[:n] = x[:n]; return out


class Kit(Part):
    """A drum kit, played with brushes. Keys: 36 bass drum, 37 stick on the rim, 38 tap, 40 swirl, 42 closed hi-hat, 44 foot, 51 ride, 49 crash."""
    ch = 9

    def __init__(self, program=40):
        self.program, self.events = program, []
