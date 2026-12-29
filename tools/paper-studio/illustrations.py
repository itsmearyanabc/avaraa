"""Draws every Avara paper illustration. Usage: python illustrations.py <out_dir> [name ...]"""
import functools, os, sys
from concurrent.futures import ProcessPoolExecutor
from paper import Paper
from shapes import *

TEAL, DEEP, LIME, IVORY = "#014046", "#012E33", "#CCFB48", "#FEF5D3"
OCEAN, SUNSET, SUN, SAND, SKY = "#43D9C5", "#FF7248", "#FFD65A", "#F3E5C8", "#A7E1F4"
LEAF, LEAF2, LEAF3, BARK, BARK2, CORAL, PINK = "#0E7A63", "#19A07B", "#0A5C52", "#B9734A", "#8E5233", "#F2543D", "#FFB7A3"

rect = lambda x, y, w, h, r=0, t="": f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" {t}/>'
circ = lambda x, y, r: f'<circle cx="{x}" cy="{y}" r="{r}"/>'
ell = lambda x, y, a, b, t="": f'<ellipse cx="{x}" cy="{y}" rx="{a}" ry="{b}" {t}/>'
g = lambda t, s: f'<g transform="{t}">{s}</g>'
line = lambda d, w: f'<path d="{d}" fill="none" stroke="#fff" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>'


def sun():
    p = Paper(420, 420, 1, 3)
    p.layer("".join(g(f"rotate({i*22.5+(-3 if i%2 else 2)} 210 210)", f'<path d="M190 118 L210 {24 if i%2 else 52} L230 118Z"/>') for i in range(16)), SUNSET, 5, .6)
    return p.layer(blob(210, 210, 114, 14, .02, 2), "#FFB13D", 5, .6).layer(blob(208, 206, 93, 13, .02, 5), SUN, 5, .6)


def cloud(seed, W, H, bumps):
    def f():
        p = Paper(W, H, 1, seed)
        mk = lambda dy, k: "".join(circ(x, y + dy, r * k) for x, y, r in bumps) + rect(bumps[0][0], bumps[0][1] + dy - 6, bumps[-1][0] - bumps[0][0], bumps[0][2] * k + 6 - 2, 10)
        return p.layer(mk(-9, 1.0), "#CDEAF0", 4).layer(g("translate(8 8)", mk(0, .93)), "#FFFDF3", 6)
    return f


def hills():
    p = Paper(1000, 280, 1, 11)
    p.layer(ridge(1000, 280, [(0, 210), (120, 120), (210, 165), (360, 52), (470, 130), (560, 96), (700, 175), (860, 140), (1000, 230)], 3, 5), "#8CCFCB", 4)
    p.layer(ridge(1000, 280, [(0, 240), (160, 170), (300, 205), (470, 128), (640, 215), (800, 180), (1000, 262)], 5, 5), "#3FA79B", 5)
    return p.layer(ridge(1000, 280, [(0, 268), (230, 214), (420, 246), (590, 205), (760, 252), (1000, 276)], 8, 4), LEAF, 5)


def wavef(col, crest, seed, n, depth, H=240):
    def f():
        p = Paper(1600, H, 1, seed, tile=True)
        p.layer(scallop(1600, H, 34, n, depth, seed), crest, 7, .5)
        return p.layer(scallop(1600, H, 50, n, depth, seed), col, 4, .5)
    return f


def sand():
    p = Paper(1600, 260, 1, 21, tile=True)
    p.layer(wave(1600, 260, 40, [(1, 14), (2, 9), (5, 3)], 4), "#FFFDF3", 5, 1.6)
    return p.layer(wave(1600, 260, 56, [(1, 14), (2, 9), (5, 3)], 4), "#F1D9A8", 4, 1.3)


def palm():
    p = Paper(560, 780, 1, 31)
    c = (292, 236)
    back = [((c), (180, 120), (40, 210)), ((c), (390, 90), (540, 190)), ((c), (260, 60), (190, 24)), ((c), (400, 230), (505, 400))]
    p.layer("".join(frond(*f, width=46, n=13, seed=i) for i, f in enumerate(back)), LEAF3, 5, .4)
    p.layer(path("M226 780 C236 600 254 420 280 236 L304 238 C292 430 292 610 300 780Z"), BARK, 6, .6)
    p.layer("".join(path(f"M{231+i*5.4:.0f} {742-i*50} Q{264+i*3.2:.0f} {754-i*50} {296-i*.6:.0f} {740-i*50} L{296-i*.6:.0f} {731-i*50} Q{264+i*3.2:.0f} {744-i*50} {232+i*5.4:.0f} {733-i*50}Z") for i in range(10)), BARK2, 1.5, .3)
    fr = [((c), (170, 190), (70, 372)), ((c), (330, 130), (430, 60)), ((c), (440, 170), (548, 318)), ((c), (160, 90), (78, 92))]
    p.layer("".join(frond(*f, width=48, n=13, seed=i + 9) for i, f in enumerate(fr)), LEAF, 6, .4)
    p.layer("".join(frond(*f, width=40, n=12, seed=i + 20) for i, f in enumerate([((c), (230, 250), (190, 400)), ((c), (340, 260), (392, 420))])), LEAF2, 6, .4)
    return p.layer(circ(270, 262, 21) + circ(312, 268, 19), "#7A4B2C", 5, .5).layer(circ(290, 286, 21), "#96603A", 5, .5)


def fronds():
    """Overhanging corner foliage, hung from the top right."""
    p = Paper(680, 560, 1, 33); c = (690, -10)
    p.layer("".join(frond(*f, width=62, n=15, seed=i) for i, f in enumerate([(c, (420, 10), (70, 70)), (c, (600, 250), (430, 520)), (c, (690, 300), (640, 545))])), LEAF3, 7, .4)
    p.layer("".join(frond(*f, width=62, n=15, seed=i + 5) for i, f in enumerate([(c, (430, 90), (120, 230)), (c, (650, 220), (560, 440))])), LEAF, 8, .4)
    return p.layer(frond(c, (500, 130), (270, 330), 58, 15, 14), LEAF2, 9, .4)


def boat():
    p = Paper(300, 300, 1, 41)
    p.layer(path("M150 26 L158 26 L160 214 L148 214Z"), BARK2, 3, .4)
    p.layer(path("M164 34 C232 92 252 150 250 196 L164 200Z"), IVORY, 5, .5).layer(path("M144 62 C110 110 78 154 62 194 L144 200Z"), SUNSET, 5, .5)
    p.layer(path("M164 118 C200 126 228 132 246 160 L250 196 L164 200Z"), SUN, 2, .4)
    p.layer(path("M20 208 C90 222 220 222 284 200 C268 246 240 266 206 268 L98 268 C62 264 36 244 20 208Z"), TEAL, 6, .5)
    return p.layer(path("M27 222 C96 236 220 236 277 216 L271 229 C214 248 98 248 34 235Z"), LIME, 2, .4)


def gull():
    p = Paper(200, 110, 1, 43)
    p.layer(path("M100 70 C84 34 48 20 8 34 C46 34 70 52 84 82 C92 92 110 92 118 82 C130 50 156 36 194 40 C158 20 118 32 100 70Z"), "#FFFDF3", 5, .4)
    return p.layer(path("M8 34 C24 28 38 28 50 31 C40 34 30 34 8 34Z M194 40 C180 33 168 31 154 33 C166 38 176 40 194 40Z"), TEAL, 1, .2)


def plane():
    p = Paper(360, 330, 1, 45)
    return p.layer(g("translate(-1140 -316) scale(3.15)", f'<path d="{PLANE}"/>'), LIME, 7, .35)


def umbrella():
    p = Paper(420, 460, 1, 47)
    p.layer(g("rotate(12 210 200)", rect(205, 90, 11, 350, 5)), BARK2, 5, .3)
    seg = ["M210 62 C120 66 54 128 40 214 Q72 190 104 214 Z", "M210 62 C160 84 120 140 104 214 Q136 188 168 212 Z", "M210 62 C194 100 176 150 168 212 Q208 186 250 212 Z", "M210 62 C232 100 246 150 250 212 Q284 188 316 214 Z", "M210 62 C262 84 302 140 316 214 Q348 190 380 214 C366 128 300 66 210 62Z"]
    p.layer(g("rotate(12 210 200)", "".join(path(s) for s in seg)), SUNSET, 8, .4)
    p.layer(g("rotate(12 210 200)", path(seg[1]) + path(seg[3])), IVORY, 2, .4)
    return p.layer(g("rotate(12 210 200)", circ(210, 60, 9)), SUN, 3, .3)


def surfboards():
    p = Paper(320, 520, 1, 49)
    b = "M160 14 C214 90 232 210 220 330 C212 420 192 480 160 506 C128 480 108 420 100 330 C88 210 106 90 160 14Z"
    p.layer(g("rotate(-11 160 480) translate(-46 14) scale(.96)", path(b)), OCEAN, 7, .4)
    p.layer(g("rotate(-11 160 480) translate(-46 14) scale(.96)", path("M98 260 C140 250 180 250 223 260 L223 300 C180 290 140 290 98 300Z M99 322 C140 312 180 312 221 322 L219 338 C180 328 140 328 101 338Z")), IVORY, 2, .3)
    p.layer(g("rotate(9 160 480) translate(50 0) scale(.96)", path(b)), SUN, 9, .4)
    p.layer(g("rotate(9 160 480) translate(50 0) scale(.96)", path("M154 14 L166 14 L167 506 L153 506Z")), SUNSET, 1.5, .3)
    return p.layer(g("rotate(9 160 480) translate(50 0) scale(.96)", star(160, 190, 40, 17, 8)), SUNSET, 3, .3)


def suitcase(bare=False):
    p = Paper(560, 470, 1, 51)
    p.layer('<path d="M206 118 L206 70 Q206 44 232 44 L328 44 Q354 44 354 70 L354 118" fill="none" stroke="#fff" stroke-width="24"/>', BARK2, 5, .4)
    p.layer(rect(48, 108, 464, 316, 34), SUNSET, 10, .6)
    p.layer(rect(48, 108, 464, 34, 16) + rect(48, 392, 464, 32, 16), "#E2532C", 2, .4)
    p.layer(rect(124, 106, 36, 320, 4) + rect(400, 106, 36, 320, 4), BARK, 5, .4)
    p.layer(rect(118, 236, 48, 42, 6) + rect(394, 236, 48, 42, 6), SUN, 4, .3).layer(rect(131, 248, 22, 18, 3) + rect(407, 248, 22, 18, 3), BARK, 1, .2)
    if bare: return p  # stickers are added on the packing list, one per packed thing
    p.layer(g("rotate(-9 226 216)", ell(226, 216, 52, 38)), TEAL, 3, .4).layer(g("rotate(-9 226 216) translate(-34 123) scale(.62)", f'<path d="{PLANE}"/>'), LIME, 1.5, .1)
    p.layer(g("rotate(8 330 192)", rect(290, 160, 82, 60, 3)), IVORY, 3, .3).layer(g("rotate(8 330 192)", rect(297, 192, 68, 21)), OCEAN, 1, .2).layer(g("rotate(8 330 192)", circ(332, 184, 11)), SUN, 1, .2)
    p.layer(star(314, 330, 46, 21, 7, 0, 3), LIME, 4, .3)
    return p.layer(g("rotate(-6 226 330)", rect(182, 304, 88, 48, 24)), SKY, 3, .3).layer(g("rotate(-6 226 330)", path("M196 336 L214 316 L226 330 L236 320 L254 336Z")), TEAL, 1, .2)


def coconut():
    p = Paper(320, 360, 1, 53)
    p.layer(g("rotate(16 190 130)", rect(186, 14, 14, 160, 4)), SUNSET, 4, .3).layer(g("rotate(16 190 130)", rect(186, 40, 14, 18) + rect(186, 80, 14, 18) + rect(186, 120, 14, 18)), IVORY, .6, .2)
    p.layer(blob(152, 226, 116, 12, .03, 4, 112), LEAF2, 9, .5).layer(path("M44 214 C54 292 98 336 152 338 C208 336 252 292 262 214 C230 262 76 262 44 214Z"), LEAF, 2, .5)
    p.layer(ell(152, 156, 74, 32), "#FFFDF3", 4, .4).layer(ell(152, 160, 56, 21), "#D8F2EC", 1.5, .3)
    p.layer("".join(g(f"rotate({i*72} 92 128)", ell(92, 100, 17, 27)) for i in range(5)), PINK, 5, .4)
    return p.layer(circ(92, 128, 12), SUN, 3, .3)


def mountains():
    p = Paper(620, 480, 1, 55)
    p.layer(blob(452, 120, 58, 12, .02, 2), SUN, 5, .4)
    p.layer(ridge(620, 480, [(0, 330), (130, 170), (210, 250), (330, 70), (450, 236), (520, 190), (620, 320)], 2, 6), "#7DB9C4", 6, .5)
    p.layer(path("M330 70 L276 151 L300 143 L318 166 L338 140 L360 160 L390 153Z M130 170 L92 217 L112 213 L128 228 L146 211 L168 214Z M520 190 L488 209 L510 212 L524 224 L548 216Z"), "#FFFDF3", 3, .4)
    p.layer(ridge(620, 480, [(0, 390), (110, 300), (230, 372), (380, 262), (500, 350), (620, 300)], 5, 6), "#2F8A86", 7, .5)
    p.layer(ridge(620, 480, [(0, 440), (160, 380), (330, 432), (470, 376), (620, 430)], 7, 4), LEAF3, 7, .5)
    t = lambda x, y, s: "".join(path(pts([(x - s * (.55 - .1 * i), y - s * .5 * i), (x, y - s * (.95 + .5 * i)), (x + s * (.55 - .1 * i), y - s * .5 * i)])) for i in range(3))
    return p.layer(t(80, 466, 54) + t(142, 474, 40) + t(520, 470, 58) + t(580, 476, 42), LEAF2, 6, .4)


def date():
    p = Paper(480, 460, 1, 57)
    p.layer(path("M330 30 A92 92 0 1 0 418 158 A74 74 0 1 1 330 30Z"), SUN, 6, .4)
    p.layer(ell(236, 392, 206, 44), CORAL, 8, .5).layer(ell(236, 384, 206, 42), "#FF8E73", 3, .5)
    glass = lambda x, r: g(f"rotate({r} {x} 380)", path(f"M{x-48} 190 C{x-52} 262 {x-34} 292 {x-6} 300 L{x-6} 362 L{x-30} 374 L{x+30} 374 L{x+6} 362 L{x+6} 300 C{x+34} 292 {x+52} 262 {x+48} 190Z"))
    wine = lambda x, r: g(f"rotate({r} {x} 380)", path(f"M{x-45} 232 C{x-44} 266 {x-28} 284 {x} 288 C{x+28} 284 {x+44} 266 {x+45} 232 Q{x} 244 {x-45} 232Z"))
    p.layer(glass(112, -5) + glass(354, 6), "#DDF3F0", 7, .3).layer(wine(112, -5) + wine(354, 6), CORAL, 2, .3)
    p.layer(rect(212, 236, 44, 142, 6), IVORY, 7, .4).layer(path("M234 158 C262 196 262 224 234 232 C206 224 206 196 234 158Z"), SUNSET, 4, .3)
    return p.layer(path("M234 190 C248 210 247 224 234 228 C221 224 220 210 234 190Z"), SUN, 1.5, .2)


def wild():
    p = Paper(520, 480, 1, 59)
    leaf = lambda x, y, s, r: g(f"translate({x} {y}) rotate({r}) scale({s})", path("M0 0 C-70 -30 -96 -110 -70 -190 L-46 -168 L-52 -206 C-40 -236 -22 -256 0 -270 C22 -256 40 -236 52 -206 L46 -168 L70 -190 C96 -110 70 -30 0 0Z"))
    vein = lambda x, y, s, r: g(f"translate({x} {y}) rotate({r}) scale({s})", path("M-3 0 L-1.5 -250 L1.5 -250 L3 0Z M0 -60 L-62 -106 L-60 -111 L0 -70Z M0 -60 L62 -106 L60 -111 L0 -70Z M0 -120 L-60 -164 L-58 -169 L0 -130Z M0 -120 L60 -164 L58 -169 L0 -130Z"))
    for x, y, s, r, c, v in [(150, 440, 1.25, -38, LEAF3, LEAF), (380, 440, 1.3, 36, LEAF3, LEAF), (260, 460, 1.45, 0, LEAF, LEAF2), (120, 474, 1.0, -62, LEAF2, LEAF), (404, 474, 1.0, 60, LEAF2, LEAF)]:
        p.layer(leaf(x, y, s, r), c, 7, .4).layer(vein(x, y, s, r), v, 0, .1, shadow=0)
    p.layer("".join(g(f"rotate({i*72+8} 268 356)", ell(268, 296, 36, 58)) for i in range(5)), CORAL, 8, .5).layer("".join(g(f"rotate({i*72+44} 268 356)", ell(268, 318, 22, 36)) for i in range(5)), PINK, 4, .4)
    return p.layer(g("rotate(24 268 356)", rect(262, 286, 12, 74, 6)) + circ(296, 292, 11), SUN, 4, .3)


def party():
    p = Paper(460, 480, 1, 61)
    p.layer("".join(path(pts([(230, 246), (230 + 330 * math.cos(math.radians(a)), 246 + 330 * math.sin(math.radians(a))), (230 + 330 * math.cos(math.radians(a + 11)), 246 + 330 * math.sin(math.radians(a + 11)))])) for a in range(8, 360, 30)), "#FFE48E", 3, .4)
    p.layer(rect(226, 0, 7, 140), TEAL, 2, .2).layer(circ(230, 246, 126), TEAL, 9, .4)
    rows = []
    for r in range(-4, 5):
        y = 246 + r * 26; hw = (max(0, 118 ** 2 - (r * 26) ** 2)) ** .5; n = max(2, round(hw * 2 / 27))
        for c in range(n): rows.append((230 - hw + c * hw * 2 / n + 2, y - 11, hw * 2 / n - 4, 22, (r * 5 + c * 3) % 7))
    for k, col in ((0, LIME), (1, OCEAN), (2, IVORY), (3, SUNSET), (4, OCEAN), (5, SKY), (6, SUN)):
        p.layer("".join(rect(f"{x:.1f}", y, f"{w:.1f}", h, 2) for x, y, w, h, i in rows if i == k), col, 1.6, .15)
    return p.layer(star(66, 96, 34, 12, 4, 0) + star(398, 402, 40, 14, 4, 0) + star(392, 78, 22, 8, 4, 0), SUNSET, 4, .3)


def road():
    p = Paper(620, 420, 1, 63)
    p.layer(ell(310, 368, 280, 24), "#D9BE8B", 3, .6)
    p.layer(rect(150, 62, 78, 46, 6) + rect(300, 74, 96, 34, 6), BARK, 5, .4).layer(rect(236, 50, 58, 58, 8), SUN, 5, .4).layer(rect(136, 104, 290, 11, 5), TEAL, 3, .2)
    p.layer(path("M70 218 C74 150 92 118 140 114 L418 114 C466 116 496 160 514 212 C552 218 566 240 566 278 L562 326 L68 326 C58 300 60 250 70 218Z"), OCEAN, 9, .5)
    p.layer(path("M70 218 C74 150 92 118 140 114 L418 114 C466 116 496 160 514 212 Z"), IVORY, 2, .4)
    p.layer(path("M96 206 C100 160 112 142 142 140 L196 140 L196 206Z") + rect(212, 140, 84, 66, 9) + rect(312, 140, 80, 66, 9) + path("M408 140 L420 140 C450 146 470 172 484 206 L408 206Z"), TEAL, 3, .3)
    p.layer(path("M112 200 L150 146 L164 146 L128 200Z M226 200 L262 146 L276 146 L242 200Z M326 200 L362 146 L372 146 L338 200Z"), "#2C7177", 0, .2, shadow=0)
    p.layer(rect(62, 248, 504, 12, 4), SUNSET, 2, .3).layer(circ(536, 246, 17), SUN, 3, .2)
    p.layer(circ(172, 326, 50) + circ(450, 326, 50), DEEP, 6, .3).layer(circ(172, 326, 25) + circ(450, 326, 25), IVORY, 3, .3)
    return p.layer(circ(172, 326, 9) + circ(450, 326, 9), SUNSET, 2, .2)


def food():
    p = Paper(480, 480, 1, 65)
    p.layer(g("rotate(-8 240 240)", path("M14 236 C60 90 420 60 470 220 C440 400 80 420 14 236Z")), LEAF2, 7, .6).layer(g("rotate(-8 240 240)", path("M20 236 C120 226 360 218 464 222 L464 229 C360 226 120 236 20 243Z")), LEAF, 1, .3)
    p.layer(circ(240, 244, 158), "#E9EEE8", 9, .3).layer(circ(240, 244, 140), "#CBD8D2", 2, .3)
    for x, y, c, d in [(170, 164, SUN, "#F2A93B"), (254, 142, CORAL, "#FF8E73"), (328, 196, LEAF, LEAF2), (148, 254, IVORY, "#FFFFFF")]:
        p.layer(circ(x, y, 43), "#F7F7EE", 6, .3).layer(circ(x, y, 34), c, 1.5, .4).layer(blob(x - 4, y - 3, 17, 8, .2, int(x)), d, 1, .5)
    p.layer(blob(222, 322, 54, 10, .06, 5, 40), "#FFFDF3", 6, 1.2)
    p.layer(path("M262 300 C290 246 372 262 372 318 C372 352 320 372 284 352Z"), "#F0B65C", 7, .7).layer(circ(312, 298, 7) + circ(338, 318, 9) + circ(306, 334, 6), "#B9734A", .8, .5)
    return p.layer(path("M196 306 L208 286 L222 306Z M214 312 L226 292 L240 312Z"), LEAF2, 3, .3)


def peace():
    p = Paper(560, 440, 1, 67)
    p.layer(blob(296, 170, 100, 14, .02, 3), "#FFB13D", 5, .4)
    for x, d in ((66, 1), (494, -1)):
        p.layer(path(f"M{x-14} 440 L{x-6+d*6} 120 L{x+8+d*6} 120 L{x+16} 440Z"), BARK, 6, .5); c = (x + d * 6, 124)
        p.layer("".join(frond(c, (c[0] + a, c[1] - 60), (c[0] + b, e), 32, 10, i) for i, (a, b, e) in enumerate([(-60, -118, 130), (60, 124, 130), (-20, -60, 30), (30, 74, 26)])), LEAF, 6, .4)
        p.layer("".join(frond(c, (c[0] + a, c[1] - 10), (c[0] + b, e), 28, 9, i + 7) for i, (a, b, e) in enumerate([(-50, -84, 218), (50, 88, 218)])), LEAF2, 5, .4)
    p.layer(line("M84 218 L150 262 M478 218 L410 262", 5), DEEP, 2, .1)
    p.layer(path("M146 256 C190 372 372 372 416 256 C420 256 424 262 420 274 C380 408 184 408 142 274 C138 262 142 256 146 256Z"), SUNSET, 9, .4)
    p.layer(path("M168 300 C214 382 348 382 394 300 L386 322 C346 394 216 394 176 322Z"), IVORY, 1.5, .3)
    return p.layer(blob(204, 282, 34, 9, .05, 3, 20), SUN, 5, .4)


def moon():
    p = Paper(260, 260, 1, 69); p.layer(blob(130, 130, 104, 16, .012, 2), "#FFE9A8", 6, .4)
    return p.layer(blob(98, 100, 22, 9, .1, 3) + blob(160, 150, 30, 9, .1, 4) + blob(164, 84, 12, 8, .1, 5) + blob(96, 168, 13, 8, .1, 6), "#F6D47C", .8, .4)


def crowd():
    """Tileable festival crowd silhouette with raised hands."""
    p = Paper(1600, 260, 1, 71, tile=True); r = random.Random(4)
    def row(y, k, n):
        s = rect(-10, y + 40, 1620, 260)
        for i in range(n):
            x = 1600 * i / n + r.uniform(-8, 8); h = r.uniform(-14, 14); s += circ(f"{x:.0f}", f"{y+h:.0f}", 19 * k) + rect(f"{x-32*k:.0f}", f"{y+h+20*k:.0f}", 64 * k, 120, 26 * k)
            if r.random() < .55:
                a = r.uniform(-14, 14); hx = x + r.choice((-1, 1)) * 30 * k; s += g(f"rotate({a:.0f} {hx:.0f} {y+40:.0f})", rect(f"{hx-6*k:.0f}", f"{y-62*k+h:.0f}", 12 * k, 110 * k, 6 * k) + circ(f"{hx:.0f}", f"{y-64*k+h:.0f}", 9 * k))
        return s
    return p.layer(row(110, .9, 24), "#0B5A60", 5, .4).layer(row(150, 1.1, 19), "#063A40", 6, .4)


def skyline():
    p = Paper(1600, 340, 1, 73, tile=True); r = random.Random(8); a = b = ""; x = 0; win = ""
    while x < 1590:
        w = min(r.randint(60, 120), 1600 - x); h = r.randint(110, 280); a += rect(x, 340 - h, w - 6, h + 20)
        x += w
    x = 0
    while x < 1590:
        w = min(r.randint(70, 140), 1600 - x); h = r.randint(60, 180); b += rect(x, 340 - h, w - 8, h + 20)
        if r.random() < .3: b += circ(x + w / 2 - 4, 340 - h, w / 4) + rect(x + w / 2 - 6, 340 - h - w / 4 - 18, 4, 24)
        for wy in range(int(340 - h + 16), 330, 26):
            for wx in range(int(x + 12), int(x + w - 22), 22):
                if r.random() < .42: win += rect(wx, wy, 9, 12, 1)
        x += w
    return p.layer(a, "#0A4F55", 4, .4).layer(b, "#063A40", 5, .4).layer(win, "#FFE08A", 0, .1, shadow=0)


def compass():
    p = Paper(300, 300, 1, 75); p.layer(circ(150, 150, 128), SUN, 8, .4).layer(circ(150, 150, 104), IVORY, 2, .3)
    p.layer(star(150, 150, 92, 22, 4, -90, 0, 0), OCEAN, 2, .2)
    p.layer(g("rotate(32 150 150)", path("M150 58 L168 150 L132 150Z")), SUNSET, 5, .2).layer(g("rotate(32 150 150)", path("M150 242 L168 150 L132 150Z")), TEAL, 5, .2)
    return p.layer(circ(150, 150, 11), LIME, 3, .2)


def camera():
    p = Paper(380, 300, 1, 77); p.layer(rect(120, 28, 130, 56, 12), DEEP, 5, .3).layer(rect(36, 64, 308, 200, 26), TEAL, 8, .4).layer(rect(36, 116, 308, 92), SUNSET, 2, .3)
    p.layer(circ(190, 162, 78), IVORY, 6, .3).layer(circ(190, 162, 60), DEEP, 2, .2).layer(circ(190, 162, 38), "#0F6D75", 2, .2).layer(circ(174, 146, 12), SKY, .5, .2)
    return p.layer(rect(276, 80, 44, 22, 5), SUN, 2, .2).layer(circ(74, 90, 13), LIME, 3, .2)


def tent():
    p = Paper(520, 360, 1, 79); p.layer(ell(260, 326, 236, 22), LEAF3, 3, .5)
    p.layer(path("M96 324 L232 78 L430 96 L484 316Z"), "#E9A22E", 8, .4).layer(path("M96 324 L232 78 L330 326Z"), SUN, 5, .4).layer(path("M178 325 L232 150 L276 326Z"), TEAL, 3, .3).layer(path("M232 150 L206 238 L178 325 L200 325Z"), IVORY, 4, .3)
    return p.layer(path("M392 40 L400 10 L408 40 L436 46 L408 53 L400 82 L392 53 L364 46Z"), LIME, 3, .2)


def washi(col, stripe, kind, seed):
    """Translucent washi tape with pinked ends."""
    def f():
        p = Paper(260, 74, 1, seed); W, y0, y1, n = 252, 10, 62, 7; h = (y1 - y0) / n
        L = [(8 + (5 if i % 2 else 0), y0 + i * h) for i in range(n + 1)]; R = [(W - (5 if i % 2 else 0), y0 + i * h) for i in range(n + 1)]
        body = pts(L + R[::-1]); p.layer(path(body), col, 2.5, .15, grain=.7, shadow=.8)
        m = {"diag": "".join(path(f"M{x} 62 L{x+26} 10 L{x+38} 10 L{x+12} 62Z") for x in range(22, 210, 30)), "dots": "".join(circ(x, y, 4.6) for i, y in enumerate((23, 36, 49)) for x in range(26 + 11 * (i % 2), 240, 22)), "line": rect(16, 21, 228, 4) + rect(16, 47, 228, 4)}[kind]
        p.layer(m, stripe, 0, .1, grain=.6, shadow=0); p.A = p.A * .9
        return p
    return f


def shell():
    p = Paper(220, 220, 1, 81); return p.layer(star(110, 114, 96, 40, 5, -80, 4, .06), SUNSET, 6, 1.4).layer("".join(circ(110 + r * math.cos(math.radians(-80 + 72 * i)), 114 + r * math.sin(math.radians(-80 + 72 * i)), 7 - r / 14) for i in range(5) for r in (18, 38, 58)), PINK, 1, .3)


def bag():
    p = Paper(360, 440, 1, 83); p.layer(rect(150, 12, 60, 50, 22), BARK2, 3, .3).layer(rect(60, 40, 240, 360, 74), TEAL, 9, .5).layer(rect(38, 220, 44, 132, 18) + rect(278, 220, 44, 132, 18), LEAF3, 5, .4)
    p.layer(path("M60 150 C60 70 92 40 134 40 L226 40 C268 40 300 70 300 150 L300 176 L60 176Z"), SUNSET, 5, .4).layer(rect(88, 232, 184, 132, 26), "#0F6D75", 5, .4).layer(rect(88, 232, 184, 38, 18), LIME, 3, .3)
    p.layer(rect(112, 150, 22, 70, 5) + rect(226, 150, 22, 70, 5), SUN, 4, .2)
    return p.layer(rect(52, 376, 256, 40, 20), IVORY, 5, .4)


def edge(col, seed):
    """Tileable torn-paper edge: white pulp showing beneath a coloured sheet."""
    def f():
        p = Paper(1600, 64, 1, seed, tile=True); a = [(1, 5), (3, 4), (7, 2.6), (17, 1.6), (41, 1)]
        p.layer(wave(1600, 64, 24, a, seed, 5), "#FFFEF8", 5, 2.1).layer(wave(1600, 64, 32, a[:3] + [(19, 2), (37, 1.4)], seed, 5), col, 1, 1.5, grain=.7)
        return p
    return f


def drop(col, seed):
    """Tileable torn edge that hangs down (bottom of the navigation, notes)."""
    def f():
        p = Paper(1600, 64, 1, seed, tile=True); r = random.Random(seed); ph = [r.uniform(0, 6.28) for _ in range(6)]
        w = lambda b, am: path(pts([(-20, -20)] + [(x, b + sum(a * math.sin(k * 2 * math.pi * x / 1600 + ph[i]) for i, (k, a) in enumerate(am))) for x in range(-20, 1625, 5)] + [(1620, -20)]))
        p.layer(w(34, [(1, 4), (3, 4), (7, 2.6), (17, 1.6), (41, 1)]), "#FFFEF8", 5, 2.0)
        return p.layer(w(27, [(1, 4), (3, 4), (7, 2.6), (19, 2), (37, 1.3)]), col, 1, 1.5, grain=.7)
    return f


ART = dict(
    sun=sun, hills=hills, sand=sand, palm=palm, fronds=fronds, boat=boat, gull=gull, plane=plane, umbrella=umbrella, surfboards=surfboards, suitcase=suitcase, **{"suitcase-bare": functools.partial(suitcase, True)},
    coconut=coconut, mountains=mountains, date=date, wild=wild, party=party, road=road, food=food, peace=peace, moon=moon, crowd=crowd, skyline=skyline,
    compass=compass, camera=camera, tent=tent, starfish=shell, backpack=bag,
    **{"drop-teal": drop(TEAL, 301), "drop-ivory": drop(IVORY, 302), "drop-white": drop("#FFFDF3", 303)},
    **{"tape-lime": washi(LIME, "#A9DB2C", "diag", 201), "tape-sunset": washi("#FF9C7D", IVORY, "dots", 202), "tape-ocean": washi("#8EE6DA", TEAL, "line", 203), "tape-sun": washi("#FFE08A", SUNSET, "diag", 204)},
    **{"cloud-1": cloud(13, 460, 210, [(84, 140, 46), (150, 104, 62), (240, 84, 72), (322, 112, 56), (380, 140, 44)]),
       "cloud-2": cloud(14, 340, 170, [(66, 116, 34), (126, 82, 52), (204, 90, 48), (270, 116, 34)]),
       "cloud-3": cloud(15, 260, 130, [(50, 88, 26), (100, 62, 38), (160, 70, 34), (206, 88, 26)]),
       "wave-1": wavef("#2BBFB1", "#E9FBF4", 91, 16, 15), "wave-2": wavef("#12988F", "#8FEBDC", 92, 13, 18),
       "wave-3": wavef("#06726F", "#43D9C5", 93, 11, 21), "wave-4": wavef("#024F55", "#19A79C", 94, 9, 25),
       "dusk-1": wavef("#F2705A", "#FFD9A0", 95, 16, 15), "dusk-2": wavef("#C24E63", "#FF9A76", 96, 13, 18), "dusk-3": wavef("#0A6068", "#F0806E", 97, 11, 21), "dusk-4": wavef("#014046", "#1B8A8C", 98, 9, 25)},
    **{f"edge-{n}": edge(c, i + 101) for i, (n, c) in enumerate(dict(ivory="#FEF5D3", teal=TEAL, sand=SAND, sun=SUN, ocean=OCEAN, sunset=SUNSET, sky="#CDEDF6", lime=LIME, white="#FFFDF3", dusk="#FFB079").items())},
)
CROP = {"plane", "fronds", "gull", "boat", "palm", "umbrella", "surfboards", "suitcase", "suitcase-bare", "coconut", "date", "wild", "party", "road", "food", "peace", "camera", "tent", "backpack", "compass", "starfish"}


def one(a):
    out, n = a; ART[n]().save(os.path.join(out, n + ".webp"), 84, crop=n in CROP)


if __name__ == "__main__":
    out = sys.argv[1]; names = sys.argv[2:] or list(ART)
    with ProcessPoolExecutor(5) as ex: list(ex.map(one, [(out, n) for n in names]))
