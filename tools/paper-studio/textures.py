"""Seamless paper-grain tile (soft light overlay, neutral mid grey)."""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
r = np.random.default_rng(5); n = 320
def N(s):
    a = gaussian_filter(r.standard_normal((n, n)), s, mode="wrap"); return a / a.std()
f = N(.7) * .6 + N(1.8) * 1.1; e = np.roll(f, 1, 0) + np.roll(f, 1, 1) - 2 * f
v = 128 + e * 7 + N(.5) * 5 + N(30) * 2.5
fib = np.zeros((n, n))
for _ in range(60):
    x, y, t = r.uniform(0, n), r.uniform(0, n), r.uniform(0, 6.28); c = r.uniform(-.05, .05)
    for k in range(int(r.uniform(8, 26))):
        fib[int(y) % n, int(x) % n] = r.choice((-1, 1)) * 0 + 1; x += np.cos(t); y += np.sin(t); t += c
v -= gaussian_filter(fib, .5, mode="wrap") * 26
Image.fromarray(v.clip(0, 255).astype("uint8")).save(sys.argv[1], quality=62, method=6)
