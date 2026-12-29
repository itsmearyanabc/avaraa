"""Paper studio: turns flat vector layers into lit, layered cut-paper artwork.

Each illustration is a list of (svg_fragment, colour, elevation) layers. Every layer gets a
scissor-wobbled edge, paper-fibre grain, a lit bevel and a shadow cast on the layers below.
Light always comes from the top left, so every asset in the product shares one light source.
"""
import io, os, sys
import numpy as np, skia
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, shift as nshift

SS = 2
INK = np.array([6, 38, 40]) / 255.0


def rgb(h):
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)]) / 255.0


def raster(svg, W, H, s):
    doc = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}" fill="#fff">{svg}</svg>'
    dom = skia.SVGDOM.MakeFromStream(skia.MemoryStream.MakeCopy(doc.encode()))
    surf = skia.Surface(int(W * s), int(H * s))
    with surf as c:
        c.clear(skia.ColorTRANSPARENT); c.scale(s, s); dom.render(c)
    return surf.toarray()[..., 3].astype(np.float32) / 255.0


class Paper:
    def __init__(self, W, H, scale=1.0, seed=1, tile=False):
        self.W, self.H, self.s = W, H, scale * SS
        self.w, self.h = int(W * self.s), int(H * self.s)
        self.rng = np.random.default_rng(seed)
        self.mode = ("nearest", "wrap") if tile else "nearest"
        self.tile = tile
        self.C = np.zeros((self.h, self.w, 3), np.float32)
        self.A = np.zeros((self.h, self.w), np.float32)

    def noise(self, sig):
        n = gaussian_filter(self.rng.standard_normal((self.h, self.w)).astype(np.float32), sig, mode=self.mode)
        return n / (n.std() + 1e-6)

    def over(self, col, a):
        a3 = a[..., None]
        out = a + self.A * (1 - a)
        self.C = np.where(out[..., None] > 1e-5, (col * a3 + self.C * (self.A * (1 - a))[..., None]) / np.maximum(out, 1e-5)[..., None], 0)
        self.A = out

    def layer(self, svg, colour, elev=3.0, wob=1.0, grain=1.0, rim=None, shadow=1.0):
        k = self.s
        m = raster(svg, self.W, self.H, k)
        if wob:
            yy, xx = np.mgrid[:self.h, :self.w].astype(np.float32)
            dx = self.noise(7 * k) * 1.1 * wob * k + self.noise(1.3 * k) * .15 * k
            dy = self.noise(7 * k) * 1.1 * wob * k + self.noise(1.3 * k) * .15 * k
            sy = np.clip(yy + dy, 0, self.h - 1) if self.tile else yy + dy
            m = map_coordinates(m, [sy, xx + dx], order=1, mode="grid-wrap" if self.tile else "constant")
        if elev and shadow:
            for (o, b, a) in ((elev * .35, elev * .3, .30), (elev * 1.05, elev * .95, .26)):
                sh = gaussian_filter(m, b * k, mode=self.mode)
                sh = nshift(sh, (o * k, o * .55 * k), order=1, mode="grid-wrap" if self.tile else "constant")
                if self.tile: sh[:int(o * k) + 1] = 0
                self.over(INK, np.clip(sh, 0, 1) * a * shadow)
        base = rgb(colour) if isinstance(colour, str) else colour
        f1, f2 = self.noise(.55 * k), self.noise(1.6 * k)
        gy, gx = np.gradient(f1 * .6 + f2 * 1.2)
        lum = 1 + grain * ((gx + gy) * .042 + self.noise(26 * k) * .010 + f1 * .006)
        b = gaussian_filter(m, .85 * k, mode=self.mode)
        by, bx = np.gradient(b)
        bev = (by + bx * .7) * k                       # >0 on top-left edges
        col = base[None, None, :] * lum[..., None] if base.ndim == 1 else base * lum[..., None]
        hi, lo = np.clip(bev * .62, 0, .42)[..., None], np.clip(-bev * .42, 0, .30)[..., None]
        col = col * (1 - hi) + hi * (rgb(rim) if rim else 1.0)
        col = col * (1 - lo)
        self.over(np.clip(col, 0, 1).astype(np.float32), m)
        return self

    def image(self):
        a = np.dstack([self.C * self.A[..., None], self.A])
        a = a.reshape(self.h // SS, SS, self.w // SS, SS, 4).mean((1, 3)) if self.h % SS == 0 and self.w % SS == 0 else a[::SS, ::SS]
        al = a[..., 3:]
        c = np.where(al > 1e-4, a[..., :3] / np.maximum(al, 1e-4), 0)
        return Image.fromarray((np.dstack([c, al]) * 255).round().clip(0, 255).astype("uint8"), "RGBA")

    def save(self, path, q=82, crop=False):
        im = self.image()
        if crop: im = im.crop(im.getchannel("A").point(lambda v: 255 * (v > 3)).getbbox())
        im.save(path, quality=q, method=6, alpha_quality=88)
        print(f"{os.path.basename(path):26s}{im.size} {os.path.getsize(path)//1024}KB", flush=True)
        return im
