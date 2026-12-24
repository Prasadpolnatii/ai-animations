"""EVERGREEN - the full film's sound. Every cue is tied to a shot and a moment inside it (24 fps, 22 shots, 178 s).
Usage: python3 mix_film.py out.wav [music.wav]        STEMS=file.npy also saves [music, effects] for checking the balance.

The score moves from F major / D minor into D major exactly when the star ignites (128.145 s), so pitched effects follow it:
the whistle is E-A-D throughout, glass tinks use the local pentatonic, the church bell is D under the pond and B under the title."""
import os, sys
import numpy as np
from kit import SR, Mixer, conv, curve, hall, hp, level, load, loop, lp, master, onset, pan, rate, semis, sfx, tame

CUT = np.array([0, 270, 448, 630, 815, 1005, 1125, 1306, 1558, 1740, 1933, 2278, 2381, 2499, 2639, 2764, 2916, 3195, 3358, 3573, 3758, 4152, 4272]) / 24
DUR = 178.0; IGNITE = 128.145; TITLE = 165.570
def at(shot, t=0.0): return float(CUT[shot - 1]) + t
rng = np.random.default_rng(12); M = Mixer(DUR); put, hit, bed = M.put, M.hit, M.bed

# ---- one clean glass tink, re-pitched along each wave of light (ratios to A)
tink = sfx("bulbs_on", 1.13, 2.10)
D_MIN, A_MAJ, D_MAJ = [2 / 3, 4 / 5, 8 / 9, 1, 6 / 5, 4 / 3, 8 / 5], [5 / 8, 3 / 4, 5 / 6, 1, 9 / 8, 5 / 4, 3 / 2], [2 / 3, 3 / 4, 5 / 6, 1, 9 / 8, 4 / 3, 3 / 2, 5 / 3]
def tinks(t0, t1, n, g, p0, p1, scale, climb=0.0, send=.30):
    """n tinks between t0 and t1, panned p0 -> p1. climb: -1 falls down the scale, 0 wanders, +1 rises."""
    for k in range(n):
        u = (k + rng.random()) / n; i = rng.integers(len(scale)) if climb == 0 else int(np.clip((u if climb > 0 else 1 - u) * len(scale) + rng.normal(0, .7), 0, len(scale) - 1))
        put(pan(rate(tink, .964 * scale[i]), np.clip(p0 + (p1 - p0) * u + rng.uniform(-.25, .25), -1, 1)), t0 + (t1 - t0) * u, g + rng.uniform(-7, 0), send, .001, .3)

wind, train, crackle = sfx("wind"), sfx("train_close"), tame(sfx("ember_crackle"), .30)
whistle = rate(sfx("whistle_far"), semis(-2, 43)); bell = sfx("church_bell"); cascade = sfx("light_cascade"); chime = sfx("tree_chime"); steam = sfx("station_arrive_2", 4.5, 9.4)

# ---- the air: open wind outside, the same wind behind glass in the attic
bed(wind, [(0, 0), (1.5, .9), (9.8, .9), (11.2, .5), (11.3, 0), (18.6, 0), (18.7, .85), (25.5, .75), (26.4, .28), (34, .2), (41.8, .2), (47, .32), (54.3, .3), (54.7, .14), (64.8, .14), (65.1, .22), (80.4, .2), (81.2, .6), (91, .8),
           (99.2, .9), (104.0, .75), (104.3, .5), (115, .42), (121.4, .34), (124, .5), (127.8, .3), (128.1, 0), (131, .25), (133.2, .15), (139.8, .15), (140.2, .5), (148.7, .42), (149, .3), (156.4, .32), (157, .55), (172.8, .5), (173.2, .85), (176.6, .6), (177.9, 0)], -7)
bed(lp(wind, 380), [(10.9, 0), (11.3, .8), (18.5, .8), (18.7, 0)], -9)

# ---- 01 the viaduct: the engine passes the lens on the right at ~3.0 s; its pitch drops as it recedes and the highs go with distance
n = int(11.4 * SR); t = np.arange(n) / SR; k = np.clip((t - 2.5) / 1.3, 0, 1); k = k * k * (3 - 2 * k); pos = np.cumsum(1.07 - .13 * k); src = loop(train, 13); i = pos.astype(int); f = (pos - i)[:, None]; ride = src[i] * (1 - f) + src[i + 1] * f
def shape(x, pts, t0=0.0): return x * np.interp(t0 + np.arange(len(x)) / SR, *zip(*pts))[:, None]
put(pan(shape(ride, [(0, .02), (1.2, .10), (2.2, .55), (2.8, 1), (3.9, 1), (4.8, .42), (6.1, .16), (8.1, .06), (11, .02)]), .42), 0, -1, .10, .01, .05)
put(pan(shape(lp(ride, 700), [(0, 0), (1.2, .35), (2.8, .6), (5.1, .7), (7.6, .5), (10.4, .3), (11.3, 0)]), .12), 0, -8, .5, .01, .05)
put(pan(whistle, .15), 6.7, -9, .6)
# ---- 02 the attic: a breath on the glass, a mitten rubbing a hole in the frost, and far away the train
bed(lp(train, 320), [(11.3, 0), (13, .5), (18.4, .8), (18.7, 0)], -17, .3)
hit(sfx("breath_wipe_4", 1.60, 2.40), at(2, .75), -4, .06, .05, .2)
for a, b, name, when, g in ((1.42, 2.20, "breath_wipe_1", 1.72, -6), (1.16, 2.10, "breath_wipe_3", 2.45, -7), (1.55, 1.98, "breath_wipe_2", 3.20, -9)): put(pan(sfx(name, a, b), -.12), at(2, when), g, .06, .03, .10)
put(pan(lp(whistle, 1500), -.2), at(2, 4.7), -21, 1.0)
# ---- 03 the dead star, then the long fall to a spark on the line
fall = rate(sfx("timelapse_whoosh"), .62); put(shape(fall, [(0, 0), (1.2, .5), (3.6, 1), (6.2, .25), (7.4, 0)]), at(3, .9), -5, .2, .3, .6)
bed(lp(train, 1100), [(at(3, 2.2), 0), (at(3, 5.0), .35), (at(3, 7.4), 1), (at(4, .1), .55), (at(4, 1.2), .3), (at(4, 2.4), 0)], -9, .25)
# ---- 04-05 Root Station: slowing chuffs, stop at 37.69 s, the engine sighs, and then nothing at all until the wick takes
bed(rate(sfx("station_arrive_1", .3, 7.2), .93), [(at(4, -.1), .4), (at(4, 1.5), .9), (at(4, 4.6), .8), (at(4, 6.4), 0)], -7, .15)
STOP = at(5, 3.73); x = sfx("station_arrive_3"); put(shape(x, [(0, 0), (1.4, .7), (3.0, 1), (7.4, .9), (7.9, 0), (10, 0)]), STOP - 7.45, -6, .15)
bed(lp(rate(train, .70), 1500), [(at(4, .6), 0), (at(4, 4.6), .6), (at(4, 6.2), 1), (at(5, 0), .6), (at(5, 2.4), .25), (STOP, 0)], -9, .1)
put(pan(steam, .35), STOP + .03, -8, .25, .01, 2.6)
bed(crackle, [(at(5, 1.0), 0), (at(5, 3.2), .5), (at(5, 5.0), .9), (at(6, 0), .7), (at(6, .8), 0)], -15, .05)
hit(pan(sfx("lantern_catch_4"), .12), at(5, 5.125), -10, .35, .002, .3); tinks(at(5, 5.5), at(5, 7.8), 14, -14, .1, -.7, D_MIN, .6)
# ---- 06 departure: whistle, cylinder steam, the wheels slip twice, then she takes hold
put(pan(whistle, .1), at(6, .05), -8, .5); put(pan(sfx("departure_2", 4.45, 6.6), .2), at(6, .10), -7, .12, .15, .8)
for t0, g in ((.45, -11), (1.75, -13)): put(pan(hp(sfx("departure_1", .4, 1.3), 300), .25), at(6, t0), g, .1, .08, .35)
put(shape(sfx("departure_3", 2.4, 7.0), [(0, .6), (2, .9), (4.6, 1)]), at(6, .80), -3, .12, .1, .5)
# ---- 07 beside the engine, on into the market
bed(rate(train, 1.06), [(at(7, -.15), 0), (at(7, .05), .55), (at(7, 3.2), 1.0), (at(7, 7.4), .75), (at(8, .1), .36), (at(8, 3.1), .16), (at(8, 4.6), 0)], -2.5, .06)
bed(crackle, [(at(7, 2), 0), (at(7, 5), .8), (at(8, 0), 1), (at(8, .2), 0)], -14)
# ---- 08 market lane: lamps wake ahead of us and the voices wake with them
x = sfx("market_crowd"); put(shape(x[: int(10.9 * SR)], [(0, .12), (1.2, .5), (2.8, 1), (9.8, 1), (10.8, 0)]), at(8, -.1), -4, .12, .1, .3)
tinks(at(8, .8), at(8, 7.6), 38, -11, -.3, .3, D_MIN); put(pan(sfx("sleigh_bells", 1.0), -.5), at(8, 4.2), -23, .4, .5, .8)
# ---- 09 the bauble home: a hearth behind glass while the train goes by in the reflection
bed(lp(rate(train, .96), 1500), [(at(9, -.2), .2), (at(9, .9), .9), (at(9, 2.6), .45), (at(9, 5.5), .1), (at(9, 7), 0)], -5, .2)
bed(lp(crackle, 3500), [(at(9, .8), 0), (at(9, 4.5), .7), (at(9, 7.4), 1), (at(10, .1), 0)], -7, .10); tinks(at(9, .6), at(9, 7), 7, -16, -.5, .5, D_MIN, 0, .6)
# ---- 10 the pond: blades on ice, then the church doors
x = sfx("skates_1"); put(shape(x, [(0, .4), (.8, 1), (6.5, .9), (8.6, .3), (9, 0)]), at(10, -.35), -7, .15, .3, .5)
bed(hp(rate(sfx("market_crowd"), .97), 250), [(at(10, -.1), 0), (at(10, .8), .8), (at(10, 7.4), .8), (at(11, 0), 0)], -16, .25)
put(pan(sfx("church_doors_1"), -.05), at(10, 2.40), -8, .8); put(lp(rate(bell, semis(2, 38)), 3000), at(10, 4.35), -19, .7, .005, 1.5)
# ---- 11 one night in fourteen seconds
put(rate(sfx("timelapse_whoosh"), .78), at(11, -.9), -7, .15, .4, .6)
bed(hp(lp(rate(train, 1.45), 2600), 160), [(at(11, 0), 0), (at(11, 1), .5), (at(11, 8.5), .8), (at(11, 12), .35), (at(11, 14.3), 0)], -12, .2)
put(pan(rate(cascade, 1.18)[::-1], .1), at(11, 1.2), -18, .4, .5, .5); put(rate(cascade, 1.33)[::-1], at(11, 5.6), -15, .4, .5, .5); tinks(at(11, .6), at(11, 10.6), 30, -18, -.6, .6, D_MIN, .5)
# ---- 11 -> 14 the storm: two takes, left and right, so it has width
gale = [(at(11, 8.6), 0), (at(11, 11.5), .28), (at(11, 14.2), .60), (at(12, .15), 1), (at(12, 3.2), 1), (at(13, .2), .75), (at(13, 3), .45), (at(14, -.1), .34), (at(14, .2), .20), (at(15, 0), .14), (at(15, 3), 0)]
bed(pan(sfx("blizzard_3", 1, 10), -.75), gale, -3, .05); bed(pan(sfx("blizzard_4", 1.5, 11), .75), gale, -3, .05)
# ---- 12 she labours, slips, stalls (96.82 s); the last steam goes and the ember gutters
put(pan(rate(sfx("station_arrive_1", 1.15, 3.6), .82), .1), at(12, .05), -5, .1, .05, .3); STALL = at(12, 1.90)
for t0, g in ((.35, -9), (1.70, -11)): put(pan(hp(sfx("departure_1", .5, 1.6), 260), .1), at(12, t0), g, .1, .1, .5)
put(sfx("church_doors_3", 2.10, 3.6), STALL - .12, -11, .35, .02, .8); put(pan(lp(steam, 2200), .1), STALL + .1, -11, .3, .05, 3.0)
x = loop(crackle, 4.6); t = np.arange(len(x)) / SR; put(x * (np.clip(1 - .22 * t, 0, 1) * (.55 + .45 * np.sin(2 * np.pi * 2.3 * t + 2 * np.sin(5 * t))))[:, None], at(12, .6), -9, .1, .2, .6)
# ---- 13 every light on the tree goes out, top to bottom, and takes the note with it
tinks(at(13, .10), at(13, 3.8), 46, -14, -.5, .5, A_MAJ, -1, .5); put(pan(level(sfx("lights_out_2")), .2), at(13, 0), -19, .4, .1, 1)
t = np.arange(int(4.4 * SR)) / SR; f = 220 * 2 ** (-2 * np.clip(t / 4.0, 0, 1) ** 1.2); ph = 2 * np.pi * np.cumsum(f) / SR; hum = (np.sin(ph) + .35 * np.sin(2 * ph + .4) + .12 * np.sin(3 * ph)) * np.interp(t, [0, .5, 3.2, 4.4], [0, 1, .6, 0]); put(level(np.stack([hum, np.roll(hum, 300)], -1)), at(13, .05), -17, .5)
# ---- 14 one lantern, two people, deep snow
bed(sfx("snow_steps_1", 0, 7), [(at(14, .05), .5), (at(14, .6), 1), (at(14, 5.7), .9), (at(15, .2), 0)], -9, .06); bed(crackle, [(at(14, 0), 0), (at(14, 1), .7), (at(14, 5.7), .8), (at(15, .2), 0)], -19)
# ---- 15 the flame climbs from hand to hand: each catch a step higher
bed(sfx("snow_steps_3", .3, 7), [(at(15, 0), .3), (at(15, 1.5), 1), (at(15, 4.8), 1), (at(16, .2), .25), (at(16, 1.4), 0)], -15, .25)
up = sfx("lantern_catch_4"); steps = [2 / 3, 4 / 5, 8 / 9, 1, 6 / 5, 4 / 3, 8 / 5, 16 / 9, 2]
for j, r in enumerate(steps): hit(pan(hp(rate(up, 1.05 * r), 220), (-1) ** j * .45), at(15, .25 + 4.45 * (j / 8) ** .85), -13 + .4 * j, .5, .002, .3)
tinks(at(15, .3), at(15, 4.8), 20, -19, -.6, .6, D_MIN, 1, .5)
# ---- 16 every flame goes back to the ember; it takes at 4.83 s
fly = [sfx("flames_fly_1"), sfx("flames_fly_2"), sfx("flames_fly_3")]
for j, (t0, p) in enumerate(((1.05, 0), (1.75, -.6), (2.20, .5), (2.65, -.3), (3.00, .7), (3.35, -.7), (3.65, .2), (3.95, -.2))): put(pan(hp(rate(fly[j % 3][int(.55 * SR):], .95 + .07 * j), 140), p), at(16, t0), -13 + .5 * j, .35, .15, .5)
bed(crackle, [(at(16, .2), 0), (at(16, 2), .4), (at(16, 4.7), .8), (at(16, 4.9), 1.0), (at(17, 2), .8), (at(17, 6.2), .6), (IGNITE - .15, 0)], -13, .15)
hit(sfx("fire_back_4"), at(16, 4.83), -1, .35, .01, .5); tinks(at(16, 5.0), at(16, 6.3), 9, -16, -.4, .4, D_MIN, 1); x = sfx("crowd_cheer_4", .4, 2.0); put(x, at(16, 5.05), -15, .4, .2, .5)
# ---- 17 the last few metres, the ember lifts, a held breath, the star
put(pan(rate(sfx("departure_3", 3.4, 6.2), .84), .15), at(17, .05), -9, .15, .1, 1.0); put(pan(lp(steam, 2600), .15), at(17, 2.7), -12, .3, .1, 3.2)
x = sfx("ember_rise"); put(x, IGNITE - .25 - len(x) / SR, -7, .5, .3, .15)
hit(sfx("star_ignite"), IGNITE, -1.5, .35, .001, .8); hit(sfx("ice_burst_3"), IGNITE + .02, -6, .45, .001, .6)
put(cascade, IGNITE + .5, -9, .45, .1, .8); put(pan(rate(cascade, .84), -.2), IGNITE + 2.0, -13, .45, .3, .8)
# ---- 18 the colour comes down and the street answers
put(pan(cascade, .1), at(18, .2), -10, .45, .2, .8); tinks(at(18, .1), at(18, 4.2), 46, -13, .4, -.4, D_MAJ, -1, .35)
hit(sfx("crowd_cheer_1"), at(18, 2.20), -1.5, .20, .25, 1.2); put(pan(sfx("crowd_cheer_4", 3.9, 7.4), .3), at(18, 4.1), -5, .25, .5, 1.2); bed(sfx("market_crowd"), [(at(18, .8), 0), (at(18, 2.6), 1), (at(18, 6.4), .9), (at(19, .5), 0)], -8, .15)
# ---- 19 the other trees answer: chimes fan out over the clouds and get smaller
ladder = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2, 3 / 4, 5 / 6]
for j in range(20): u = j / 19; put(pan(rate(chime, ladder[int(rng.integers(8))] * .977), (-1) ** j * (.25 + .6 * rng.random())), at(19, .75) + 7.0 * u ** .85, -8 - 9 * u + rng.uniform(-2, 1), .55 + .4 * u, .002, .6)
# ---- 20 something with bells on goes over the fence (closest at 3.35 s), left to right, then away
x = sfx("sleigh_by_1"); m = len(x); t = np.arange(m) / SR; peak = 1.30; put(pan(x, np.interp(t, [0, peak, peak + 1.0, 5], [-.7, -.25, .45, .15])), at(20, 3.35) - peak, -1, .30, .05, .8)
x = sfx("sleigh_bells"); put(pan(x, np.interp(np.arange(len(x)) / SR, [0, 1.6, 3, 8], [-.5, .1, .35, 0])), at(20, 1.75), -9, .5, .6, 1.5); put(pan(sfx("crowd_cheer_4", .4, 2.2), -.2), at(20, 3.6), -13, .3, .2, .6); put(pan(rate(cascade, 1.25), .3), at(20, 3.7), -17, .6, .3, .8)
# ---- 21 one small light wakes the world
for j in range(9): u = j / 8; put(pan(rate(chime, ladder[int(rng.integers(8))] * .977), (-1) ** j * (.4 + .5 * rng.random())), at(21, .8) + 7.4 * u, -17 + rng.uniform(-2, 1), .95, .002, .6)
put(sfx("sleigh_bells"), at(21, 3.4), -19, .8, .8, 1.5); put(rate(chime, .977), TITLE, -12, .8, .002, .6); put(pan(lp(rate(bell, .964), 3000), -.1), TITLE + .62, -18, .7, .005, 1.5)
# ---- 22 and out there, one tree still dark: a small train sets off
bed(lp(rate(sfx("station_arrive_1", .3, 4.8), .95), 800), [(at(22, .1), 0), (at(22, .8), .9), (at(22, 3.2), .8), (at(22, 4.7), 0)], -11, .5); put(pan(lp(whistle, 1700), .15), at(22, 1.25), -16, 1.0, .02, .8)

fx = M.out(hall(2.6, 5200), .9)
if len(sys.argv) > 2:
    N = M.n; mu = load(sys.argv[2])[:N]; mu = np.pad(mu, ((0, N - len(mu)), (0, 0)))
    # the quiet first act and the storm come up a little so they survive small speakers; the big D major hour is left alone
    mu *= curve(N, [(0, 2.5), (52, 2.5), (56, 0), (94, 0), (99, 2), (120, 2), (127.8, 1), (128.1, 0), (163, 0), (166, 1.5), (178, 1.5)])
    # effects step back when the orchestra has the story and forward when it leaves them the room
    fx *= curve(N, [(0, 0), (4.8, 0), (7.2, -2), (11, -2.5), (11.6, -1), (18.5, -1), (19, -2.5), (26, -2.5), (34, -2), (36, 1), (39.0, 1), (39.6, -1), (46, -1.5), (47, -2.5), (54, -3), (55.5, -3), (64.5, -3), (66, -2), (72, -2), (80, -2), (81, -2), (90, -1.5), (95, 0),
                    (104, 1), (110, 0), (115, 0), (121.5, 0), (124, 1), (128.1, 1), (128.15, 3), (131, 2), (133, 1), (135, 2), (140, 2.5), (149, 2.5), (156.5, 2), (163, 1), (166, -1), (173, -1), (174, 0), (178, 0)])
    if os.environ.get("STEMS"): np.save(os.environ["STEMS"], np.stack([mu, fx]).astype(np.float32))
    fx = fx + mu
fo = int(.35 * SR); fx[-fo:] *= np.linspace(1, 0, fo)[:, None]
master(fx, sys.argv[1], -15.0 if len(sys.argv) > 2 else -18.0)
