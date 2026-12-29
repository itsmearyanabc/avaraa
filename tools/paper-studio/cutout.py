"""Photo -> scissor-cut photographic sticker. Uses the macOS Vision subject mask, so it runs locally.
Usage: python cutout.py in.jpg out.webp [max_px] [border_px] [x0,y0,x1,y1 crop as 0..1]"""
import sys, numpy as np, Vision, Quartz, objc
from Foundation import NSURL
from PIL import Image
from scipy.ndimage import gaussian_filter, distance_transform_edt, label, binary_fill_holes, shift as nshift


def subject_mask(path):
    h = Vision.VNImageRequestHandler.alloc().initWithURL_options_(NSURL.fileURLWithPath_(path), None)
    req = Vision.VNGenerateForegroundInstanceMaskRequest.alloc().init()
    ok, err = h.performRequests_error_([req], None)
    if not ok or not req.results(): raise SystemExit(f"no subject in {path}: {err}")
    o = req.results()[0]
    buf, err = o.generateScaledMaskForImageForInstances_fromRequestHandler_error_(o.allInstances(), h, None)
    Quartz.CVPixelBufferLockBaseAddress(buf, 1)
    w, hh, bpr = Quartz.CVPixelBufferGetWidth(buf), Quartz.CVPixelBufferGetHeight(buf), Quartz.CVPixelBufferGetBytesPerRow(buf)
    a = np.frombuffer(Quartz.CVPixelBufferGetBaseAddress(buf).as_buffer(bpr * hh), np.float32).reshape(hh, bpr // 4)[:, :w].copy()
    Quartz.CVPixelBufferUnlockBaseAddress(buf, 1)
    return a


def main(src, out, px=620, border=9, crop=None):
    im = Image.open(src).convert("RGB")
    if crop: c = [float(v) for v in crop.split(",")]; im = im.crop((int(c[0] * im.width), int(c[1] * im.height), int(c[2] * im.width), int(c[3] * im.height)))
    im.thumbnail((1800, 1800)); tmp = out + ".tmp.png"; im.save(tmp); m = subject_mask(tmp)
    import os; os.remove(tmp)
    lab, n = label(m > .5); sz = np.bincount(lab.ravel()); sz[0] = 0; keep = np.isin(lab, np.where(sz > sz.max() * .12)[0]); m = np.where(keep, m, 0)
    ys, xs = np.where(m > .5); bx = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1); k = px / max(bx[2] - bx[0], bx[3] - bx[1])
    sz2 = (round((bx[2] - bx[0]) * k), round((bx[3] - bx[1]) * k)); pad = int(border * 2.6)
    I = np.asarray(im.crop(bx).resize(sz2, 1)).astype(float) / 255; M = np.asarray(Image.fromarray((m * 255).clip(0, 255).astype("uint8")).crop(bx).resize(sz2, 1)).astype(float) / 255
    I = np.pad(I, ((pad, pad), (pad, pad), (0, 0)), mode="edge"); M = np.pad(M, pad)
    r = np.random.default_rng(3); wob = gaussian_filter(r.standard_normal(M.shape), 14); wob /= wob.std()
    d = distance_transform_edt(M < .5); hull = gaussian_filter(((d + wob * 1.6) < border).astype(float), 3) > .5; hull = binary_fill_holes(hull); edge = gaussian_filter(hull.astype(float), .8)
    g = gaussian_filter(r.standard_normal(M.shape), .8); paper = np.clip(.985 + g[..., None] * .03, 0, 1) * np.array([1, .996, .97])
    I = np.clip((I - .5) * 1.06 + .515, 0, 1) * (1 + g[..., None] * .06)
    C = I * M[..., None] + paper * (1 - M[..., None]); by, bx_ = np.gradient(gaussian_filter(edge, 1.2)); C *= (1 - np.clip(-(by + bx_ * .7) * .5, 0, .25))[..., None]
    sh = nshift(gaussian_filter(edge, 5), (7, 4), order=1) * .34; A = edge + sh * (1 - edge); C = (C * edge[..., None] + np.array([.02, .15, .16]) * (sh * (1 - edge))[..., None]) / np.maximum(A, 1e-4)[..., None]
    o = Image.fromarray((np.dstack([C, A]).clip(0, 1) * 255).astype("uint8"), "RGBA"); o.save(out, quality=84, method=6, alpha_quality=88); print(out.split("/")[-1], o.size, os.path.getsize(out) // 1024, "KB")


if __name__ == "__main__": main(sys.argv[1], sys.argv[2], *(int(v) for v in sys.argv[3:5]), *(sys.argv[5:6]))
