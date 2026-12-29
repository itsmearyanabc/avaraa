"""Vector generators shared by the illustrations."""
import math, random


def pts(p, close=True):
    return "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in p) + ("Z" if close else "")


def path(d, extra=""): return f'<path d="{d}" {extra}/>'


def qb(a, c, b, t):
    return tuple((1 - t) ** 2 * a[i] + 2 * (1 - t) * t * c[i] + t * t * b[i] for i in (0, 1))


def frond(a, c, b, width=34, n=13, seed=0, sweep=.55):
    """One palm frond: a spine from a to b with snipped leaflets on both sides."""
    r = random.Random(seed); L, R = [], []
    for side, out in ((1, L), (-1, R)):
        for i in range(n):
            t0, t1 = .06 + .92 * i / n, .06 + .92 * (i + .72) / n
            x0, y0 = qb(a, c, b, t0); x1, y1 = qb(a, c, b, t1)
            dx, dy = x1 - x0, y1 - y0; l = math.hypot(dx, dy) or 1; dx, dy = dx / l, dy / l
            nx, ny = -dy * side, dx * side
            w = width * (math.sin(math.pi * (t0 * .86 + .10)) ** .65) * r.uniform(.88, 1.1)
            out.append((x0 + nx * 2.6, y0 + ny * 2.6))
            out.append((x0 + nx * w * .5 + dx * w * sweep * .35, y0 + ny * w * .5 + dy * w * sweep * .35))
            out.append((x0 + nx * w + dx * w * sweep * 1.5, y0 + ny * w + dy * w * sweep * 1.5))
            out.append((x1 + nx * 3.2, y1 + ny * 3.2))
    return path(pts([a] + L + [b] + R[::-1]))


def wave(W, H, base, amps, seed=0, step=8):
    """Tileable wave strip top edge."""
    r = random.Random(seed); ph = [r.uniform(0, 6.28) for _ in amps]; p = []
    for x in range(0, W + step, step):
        u = 2 * math.pi * x / W
        p.append((x, base + sum(a * math.sin(k * u + ph[i]) for i, (k, a) in enumerate(amps))))
    return path(pts([(-20, H + 20), (-20, p[0][1])] + p + [(W + 20, p[-1][1]), (W + 20, H + 20)]))


def scallop(W, H, base, n, depth, seed=0):
    """Tileable scalloped wave crests, like repeated scissor cuts."""
    s = W / n; d = f"M-{s} {H+20} L-{s} {base}"
    r = random.Random(seed); hs = [r.uniform(.8, 1.2) for _ in range(n)]
    for i in range(-1, n + 1):
        x = i * s; h = depth * hs[i % n]
        d += f" C{x+s*.30:.1f} {base+h:.1f} {x+s*.70:.1f} {base+h:.1f} {x+s:.1f} {base:.1f}"
    return path(d + f" L{W+s} {H+20}Z")


def blob(cx, cy, r, n=9, jit=.06, seed=0, ry=None):
    rr = random.Random(seed); ry = ry or r
    p = [(cx + r * rr.uniform(1 - jit, 1 + jit) * math.cos(2 * math.pi * i / n), cy + ry * rr.uniform(1 - jit, 1 + jit) * math.sin(2 * math.pi * i / n)) for i in range(n)]
    d = f"M{(p[0][0]+p[-1][0])/2:.1f} {(p[0][1]+p[-1][1])/2:.1f}"
    for i in range(n):
        q = p[(i + 1) % n]; d += f" Q{p[i][0]:.1f} {p[i][1]:.1f} {(p[i][0]+q[0])/2:.1f} {(p[i][1]+q[1])/2:.1f}"
    return path(d + "Z")


def star(cx, cy, R, r, n=5, rot=-90, seed=0, jit=.05):
    rr = random.Random(seed); p = []
    for i in range(2 * n):
        q = (R if i % 2 == 0 else r) * rr.uniform(1 - jit, 1 + jit); t = math.radians(rot + 180 * i / n)
        p.append((cx + q * math.cos(t), cy + q * math.sin(t)))
    return path(pts(p))


def ridge(W, H, peaks, seed=0, jag=10):
    """Mountain silhouette through (x, y) peaks with small snips along the slopes."""
    r = random.Random(seed); out = [(-10, H + 10)]
    for (x0, y0), (x1, y1) in zip(peaks, peaks[1:]):
        out.append((x0, y0)); k = max(2, int(abs(x1 - x0) / 46))
        for j in range(1, k): t = j / k; out.append((x0 + (x1 - x0) * t + r.uniform(-jag, jag) * .4, y0 + (y1 - y0) * t + r.uniform(-jag, jag)))
    return path(pts(out + [peaks[-1], (W + 10, H + 10)]))


# Silhouette traced from the aeroplane in the official logo (nose pointing up-right).
PLANE = ("M472 131 C470 127 459 127 448 129 L441 130 L407 107 L396 109 L418 137 L392 145 L389 146 L375 135 L366 137 "
         "L378 152 L381 158 L374 177 L380 178 L395 158 L399 157 L423 153 L411 192 L420 194 L444 148 C456 145 474 138 472 131Z")
