#!/usr/bin/env python3
"""2.5D cut-out animation renderer (layers + parallax camera + body warps + weather).

  python3 catlop.py scene.json out.mp4 [--preview N]   (--preview: render every Nth frame as PNG strip)

scene.json:
{
  "w": 1080, "h": 1920, "fps": 30, "zref": 10,
  "shots": [{
     "dur": 4.5,
     "camera": [[t, {"x":0, "y":0, "zoom":1.0, "rot":0}], ...],   # keyframes, eased
     "shake": 0.0,                                                 # handheld amplitude (px)
     "layers": [{
        "img": "path.png",            # RGBA
        "vid": "clip.mp4", "vid_t0": 0.0, "vid_rate": 1.0,  # or a video clip instead of img (clip time = vid_t0 + t*vid_rate)
        "z": 10,                      # depth: zref = focal plane, larger = farther (less parallax)
        "keys": [[t, {"x":540, "y":1500, "s":1.0, "rot":0, "a":1, "blur":0}], ...],
        "anchor": [0.5, 1.0],         # pivot inside the image (fractions)
        "fx": {"breath": 1, "sob": [t0, t1, amp], "bow": [t0, t1, deg],
               "walk": {"step": 0.55, "bob": 10, "hem": 14, "t0": 0, "t1": 99},
               "neck": [0.5, 0.27], "hem_from": 0.62, "shoulder": [0.25, 0.42]},
        "glow": 0,                    # extra brightness (lit by lanterns)
        "tint": [1, 1, 1],            # per-layer colour multiplier (b, g, r); [0.1,0.1,0.12] = silhouette
        "crop": [0, 0, 1, 1],         # use part of the image (fractions x0, y0, x1, y1)
        "flip": false,                # mirror horizontally
        "reflect": {"a": 0.3, "blur": 9, "squash": 0.6},  # wet-ground reflection under the anchor
        "depth": "depth.png", "par": 40,  # in-layer parallax: grey depth map (white = near), px of extra shift
        "shadow": {"w": 0.8, "h": 0.06, "a": 0.55}  # soft contact shadow under the anchor (fractions of layer size)
     }],
     "rain": {"n": 900, "angle": 12, "speed": 2600, "alpha": 0.55, "splash_y": [1450, 1900]},
     "flash": [2.0],                  # lightning times (s)
     "motes": {"n": 90, "color": [120, 200, 255], "size": [1.5, 4], "rise": [15, 60], "drift": 20,
               "alpha": 0.7, "area": [0, 0, 1, 1]},   # floating dust / embers (glow dots)
     "grade": {"tint": [0.78, 0.9, 1.18], "lift": 8, "vignette": 0.55, "grain": 5,
               "lights": [[x, y, r, [b, g, r], strength, flicker]], "grad": [top, bottom]},  # flicker optional (0..1)
     "overlays": [{"img": "title.png", "keys": [[t, {"x": 540, "y": 960, "s": 1, "a": 1, "blur": 0}]],
                   "anchor": [0.5, 0.5]}],   # drawn over the graded frame, ignore camera and grade (titles, subtitles)
     "fade_in": 0.0, "fade_out": 0.0, "black_end": 0.0
  }]
}
Times inside a shot are local (0..dur). Keyframes are linearly interpolated with smoothstep easing.
"""
import json
import math
import subprocess
import sys

import cv2
import numpy as np

_cache = {}


def load(path, crop=None, flip=False):
    key = (path, tuple(crop) if crop else None, flip)
    if key not in _cache:
        im = cv2.imread(path, cv2.IMREAD_UNCHANGED)
        if im is None:
            raise SystemExit(f"cannot read {path}")
        if im.shape[2] == 3:
            im = np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
        if crop:
            h, w = im.shape[:2]
            im = im[int(crop[1] * h):int(crop[3] * h), int(crop[0] * w):int(crop[2] * w)]
        if flip:
            im = im[:, ::-1]
        _cache[key] = np.ascontiguousarray(im)
    return _cache[key]


def load_video(path, crop=None, flip=False):
    """All frames of a clip as BGRA arrays, plus the clip's frame rate."""
    key = ("vid", path, tuple(crop) if crop else None, flip)
    if key not in _cache:
        cap = cv2.VideoCapture(path)
        vfps = cap.get(cv2.CAP_PROP_FPS) or 30.0
        frames = []
        while True:
            ok, im = cap.read()
            if not ok:
                break
            im = np.dstack([im, np.full(im.shape[:2], 255, np.uint8)])
            if crop:
                h, w = im.shape[:2]
                im = im[int(crop[1] * h):int(crop[3] * h), int(crop[0] * w):int(crop[2] * w)]
            if flip:
                im = im[:, ::-1]
            frames.append(np.ascontiguousarray(im))
        cap.release()
        if not frames:
            raise SystemExit(f"cannot read {path}")
        _cache[key] = (frames, vfps)
    return _cache[key]


def layer_image(L, t):
    """Still image, or the clip frame shown at shot time t (vid_t0 = clip time at t=0, vid_rate = playback speed)."""
    if L.get("vid"):
        frames, vfps = load_video(L["vid"], L.get("crop"), L.get("flip", False))
        i = int(round((L.get("vid_t0", 0.0) + t * L.get("vid_rate", 1.0)) * vfps))
        return frames[min(len(frames) - 1, max(0, i))]
    return load(L["img"], L.get("crop"), L.get("flip", False))


def load_depth(path, size):
    key = ("depth", path, size)
    if key not in _cache:
        d = cv2.imread(path, cv2.IMREAD_GRAYSCALE)
        d = cv2.GaussianBlur(cv2.resize(d, size, interpolation=cv2.INTER_AREA), (0, 0), max(2, size[0] / 200))
        _cache[key] = d.astype(np.float32) / 255 - 0.5
    return _cache[key]


def depth_parallax(im, depth, dcam, dzoom, par):
    """Shift near pixels more than far ones when the camera moves (dcam: px, dzoom: ratio-1)."""
    h, w = im.shape[:2]
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    k = par / 100.0
    dx = -dcam[0] * k * depth + (xs - w / 2) * dzoom * k * 2 * depth
    dy = -dcam[1] * k * depth + (ys - h / 2) * dzoom * k * 2 * depth
    return cv2.remap(im, xs - dx, ys - dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def ease(u):
    u = min(max(u, 0.0), 1.0)
    return u * u * (3 - 2 * u)


def interp(keys, t, defaults):
    """keys: [[t, {..}], ...] -> dict at time t (smoothstep between keys)."""
    out = dict(defaults)
    if not keys:
        return out
    keys = sorted(keys, key=lambda k: k[0])
    prev = keys[0]
    for k in keys:
        out.update({kk: vv for kk, vv in prev[1].items()})
        if t < k[0]:
            u = ease((t - prev[0]) / max(k[0] - prev[0], 1e-6))
            for kk, vv in k[1].items():
                a = prev[1].get(kk, out.get(kk, defaults.get(kk, vv)))
                out[kk] = a + (vv - a) * u
            return out
        prev = k
    out.update(keys[-1][1])
    return out


def body_warp(img, fx, t):
    """Displacement-field deformation of a character layer (local pixel coords)."""
    h, w = img.shape[:2]
    if not fx:
        return img
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    dx = np.zeros((h, w), np.float32)
    dy = np.zeros((h, w), np.float32)
    yn = ys / h
    neck = fx.get("neck", [0.5, 0.27])
    # breathing: chest rises a little, anchored at the bottom
    if fx.get("breath"):
        b = 0.0045 * math.sin(2 * math.pi * t / 3.6) * fx["breath"]
        dy += (ys - h) * b * np.clip((1 - yn) * 1.2, 0, 1)
    # sobbing: irregular shoulder shudder
    sob = fx.get("sob")
    if sob and sob[0] <= t <= sob[1]:
        amp = sob[2] if len(sob) > 2 else 3.0
        env = ease((t - sob[0]) / 0.4) * ease((sob[1] - t) / 0.4)
        s = (math.sin(2 * math.pi * 3.1 * t) + 0.6 * math.sin(2 * math.pi * 5.3 * t + 1.3)) * env * amp
        sh0, sh1 = fx.get("shoulder", [0.22, 0.45])
        wgt = np.clip(1 - np.abs(yn - (sh0 + sh1) / 2) / ((sh1 - sh0) / 2 + 1e-6), 0, 1)
        wgt = np.maximum(wgt, (yn < sh0).astype(np.float32))  # head rides on the shoulders
        dy += s * wgt
    # head bow (forward): the head drops toward the chest and foreshortens; a slight in-plane tilt
    bow = fx.get("bow")
    if bow:
        deg = bow[2] * ease((t - bow[0]) / max(bow[1] - bow[0], 1e-6))
        if abs(deg) > 0.01:
            cx, cy = neck[0] * w, neck[1] * h
            b = deg / 10.0
            wgt = np.clip((cy + 0.03 * h - ys) / (0.07 * h), 0, 1)
            sq = 1 - 0.07 * b                      # vertical foreshortening around the neck
            drop = 0.022 * h * b
            ry = cy + (ys - cy) * sq + drop
            a = math.radians(deg * 0.15)
            rx = cx + (xs - cx) * math.cos(a) - (ry - cy) * math.sin(a)
            dx += (rx - xs) * wgt
            dy += (ry - ys) * wgt
    # walking: hem sway in the lower robe (the body bob is applied as a translation)
    wk = fx.get("walk")
    if wk and wk.get("t0", 0) <= t <= wk.get("t1", 99):
        ph = 2 * math.pi * t / (2 * wk.get("step", 0.55))
        hf = fx.get("hem_from", 0.62)
        wgt = np.clip((yn - hf) / (1 - hf), 0, 1) ** 1.5
        dx += wk.get("hem", 12) * math.sin(ph) * wgt * np.sin(np.pi * xs / w * 1.0 + ph * 0.5)
        dy += wk.get("hem", 12) * 0.25 * abs(math.cos(ph)) * wgt
    if not (dx.any() or dy.any()):
        return img
    return cv2.remap(img, xs - dx, ys - dy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))


def walk_offset(fx, t):
    wk = (fx or {}).get("walk")
    if not wk or not (wk.get("t0", 0) <= t <= wk.get("t1", 99)):
        return 0.0, 0.0
    ph = math.pi * t / wk.get("step", 0.55)
    return -abs(math.sin(ph)) * wk.get("bob", 10), math.sin(ph) * 0.8


def over(dst, src_rgba, alpha_mul=1.0):
    a = src_rgba[..., 3:4].astype(np.float32) / 255.0 * alpha_mul
    dst[:] = dst * (1 - a) + src_rgba[..., :3].astype(np.float32) * a


class Rain:
    def __init__(self, cfg, w, h, seed=3):
        r = np.random.default_rng(seed)
        n = cfg.get("n", 900)
        self.cfg, self.w, self.h = cfg, w, h
        self.x = r.uniform(-200, w + 200, n)
        self.y0 = r.uniform(0, h, n)
        self.d = r.uniform(0.25, 1.0, n) ** 1.6  # depth: 1 = near
        self.ph = r.uniform(0, 1, n)
        self.sx = r.uniform(0, w, 160)
        self.sy = r.uniform(*cfg.get("splash_y", [h * 0.75, h]), 160)
        self.st = r.uniform(0, 1, 160)

    def draw(self, frame, t, cam_dx=0.0):
        c = self.cfg
        ov = np.zeros_like(frame)
        ang = math.radians(c.get("angle", 12))
        sp = c.get("speed", 2600)
        for x, y0, d, ph in zip(self.x, self.y0, self.d, self.ph):
            y = (y0 + t * sp * (0.5 + d)) % (self.h + 300) - 150
            xx = x + math.tan(ang) * y - cam_dx * d
            ln = 30 + 110 * d
            x2, y2 = xx - math.sin(ang) * ln, y - math.cos(ang) * ln
            v = 90 + 140 * d
            cv2.line(ov, (int(xx), int(y)), (int(x2), int(y2)), (v, v, v * 1.05), 1 if d < 0.7 else 2, cv2.LINE_AA)
        for x, y, s in zip(self.sx, self.sy, self.st):
            u = (t * 2.2 + s) % 1.0
            rr = int(4 + 26 * u)
            col = 170 * (1 - u)
            cv2.ellipse(ov, (int(x - cam_dx * 0.9), int(y)), (rr, max(1, rr // 4)), 0, 0, 360, (col, col, col), 1, cv2.LINE_AA)
        frame += ov.astype(np.float32) * c.get("alpha", 0.55)


class Motes:
    """Floating glow dots (dust in light shafts, embers). Positions are deterministic per shot."""

    def __init__(self, cfg, w, h, seed=5):
        r = np.random.default_rng(seed)
        n = cfg.get("n", 90)
        ax0, ay0, ax1, ay1 = cfg.get("area", [0, 0, 1, 1])
        self.c, self.w, self.h = cfg, w, h
        self.x = r.uniform(ax0 * w, ax1 * w, n)
        self.y = r.uniform(ay0 * h, ay1 * h, n)
        lo, hi = cfg.get("size", [1.5, 4])
        self.s = r.uniform(lo, hi, n)
        lo, hi = cfg.get("rise", [15, 60])
        self.v = r.uniform(lo, hi, n)
        self.ph = r.uniform(0, 6.28, n)
        self.y0, self.y1 = ay0 * h, ay1 * h

    def draw(self, frame, t, cam_dx=0.0, cam_dy=0.0):
        c = self.c
        ov = np.zeros(frame.shape[:2], np.float32)
        span = max(self.y1 - self.y0, 1)
        for x, y, s, v, ph in zip(self.x, self.y, self.s, self.v, self.ph):
            yy = self.y0 + ((y - v * t - self.y0) % span) - cam_dy * 0.5
            xx = x + c.get("drift", 20) * math.sin(t * 0.9 + ph) - cam_dx * 0.5
            tw = 0.55 + 0.45 * math.sin(t * 3.1 + ph * 2)
            cv2.circle(ov, (int(xx), int(yy)), max(1, int(s)), tw, -1, cv2.LINE_AA)
        ov = cv2.GaussianBlur(ov, (0, 0), 1.6) * 1.6 + cv2.GaussianBlur(ov, (0, 0), 6) * 0.9
        frame += ov[..., None] * np.array(c.get("color", [120, 200, 255]), np.float32) * c.get("alpha", 0.7)


def grade(frame, g, rng, flash=0.0, t=0.0):
    if not g:
        return frame
    tint = np.array(g.get("tint", [1, 1, 1]), np.float32)
    frame *= tint
    for li, light in enumerate(g.get("lights", [])):
        x, y, r, col, s = light[:5]
        if len(light) > 5 and light[5]:
            s *= 1 + light[5] * (0.6 * math.sin(t * 11.3 + li * 1.7) + 0.4 * math.sin(t * 23.9 + li * 0.9))
        h, w = frame.shape[:2]
        yy, xx = np.ogrid[0:h, 0:w]
        m = np.exp(-((xx - x) ** 2 + (yy - y) ** 2) / (2 * (r / 2.2) ** 2)).astype(np.float32)
        frame += m[..., None] * np.array(col, np.float32) * s
    gd = g.get("grad")
    if gd:
        h = frame.shape[0]
        frame *= np.linspace(gd[0], gd[1], h, dtype=np.float32)[:, None, None]
    frame += g.get("lift", 0)
    if flash > 0:
        frame = frame * (1 + 0.85 * flash) + np.array([38, 26, 18], np.float32) * flash
    v = g.get("vignette", 0)
    if v:
        h, w = frame.shape[:2]
        yy, xx = np.ogrid[0:h, 0:w]
        d = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
        frame *= (1 - v * np.clip(d - 0.55, 0, 1) ** 1.4)[..., None]
    gr = g.get("grain", 0)
    if gr:
        frame += rng.normal(0, gr, frame.shape[:2])[..., None].astype(np.float32)
    return frame


def render_shot(shot, W, H, fps, zref, t, rng, rain, motes=None):
    frame = np.zeros((H, W, 3), np.float32)
    cam = interp(shot.get("camera", []), t, {"x": 0, "y": 0, "zoom": 1.0, "rot": 0})
    shake = shot.get("shake", 0)
    if shake:
        cam["x"] += shake * (math.sin(t * 7.1) + 0.5 * math.sin(t * 13.7))
        cam["y"] += shake * (math.sin(t * 6.3 + 1) + 0.5 * math.sin(t * 11.9))
    for L in sorted(shot["layers"], key=lambda l: -l.get("z", zref)):
        st = interp(L.get("keys", []), t, {"x": W / 2, "y": H / 2, "s": 1.0, "rot": 0, "a": 1.0, "blur": 0})
        if st["a"] <= 0.001:
            continue
        img = layer_image(L, t)
        p = zref / max(L.get("z", zref), 1e-3)
        zoom = 1 + (cam["zoom"] - 1) * p
        s = st["s"] * zoom
        bx, br = walk_offset(L.get("fx"), t)
        # pre-scale to screen size, then warp (cheaper)
        tw, th = max(2, int(img.shape[1] * s)), max(2, int(img.shape[0] * s))
        if tw > 4 * W or th > 4 * H:
            continue
        im = cv2.resize(img, (tw, th), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_LINEAR)
        im = body_warp(im, L.get("fx"), t)
        if L.get("depth"):
            cam0 = interp(shot.get("camera", []), 0.0, {"x": 0, "y": 0, "zoom": 1.0, "rot": 0})
            D = load_depth(L["depth"], (tw, th))
            im = depth_parallax(im, D, (cam["x"] - cam0["x"], cam["y"] - cam0["y"]),
                                cam["zoom"] / cam0["zoom"] - 1, L.get("par", 40))
        if st["blur"] > 0.3:
            k = int(st["blur"] * 2) | 1
            im = cv2.GaussianBlur(im, (k, k), 0)
        ax, ay = L.get("anchor", [0.5, 0.5])
        sx = W / 2 + (st["x"] - W / 2 - cam["x"] * p) * zoom
        sy = H / 2 + (st["y"] + bx * st["s"] - H / 2 - cam["y"] * p) * zoom
        rot = st["rot"] + br + cam["rot"] * p
        M = cv2.getRotationMatrix2D((ax * tw, ay * th), -rot, 1.0)
        M[0, 2] += sx - ax * tw
        M[1, 2] += sy - ay * th
        layer = cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
        tint = np.array(L.get("tint", [1, 1, 1]), np.float32) * (1 + L.get("glow", 0))
        if not np.allclose(tint, 1):
            layer[..., :3] = np.clip(layer[..., :3].astype(np.float32) * tint, 0, 255).astype(np.uint8)
        sh = L.get("shadow")
        if sh:
            m = np.zeros((H, W), np.float32)
            cv2.ellipse(m, (int(sx), int(sy)), (max(1, int(tw * sh.get("w", 0.8) / 2)), max(1, int(th * sh.get("h", 0.06) / 2))),
                        0, 0, 360, 1.0, -1, cv2.LINE_AA)
            k = int(max(5, tw * 0.12)) | 1
            m = cv2.GaussianBlur(m, (k, k), 0) * sh.get("a", 0.55) * st["a"]
            frame *= (1 - m)[..., None]
        rf = L.get("reflect")
        if rf:
            # mirror the layer around its anchor line, squash, blur, ripple, fade with distance
            ya = int(sy)
            if 0 < ya < H:
                src = layer[max(0, ya - int((H - ya) / rf.get("squash", 0.6))):ya]
                if len(src) > 4:
                    ref = cv2.resize(src[::-1], (W, max(2, int(len(src) * rf.get("squash", 0.6)))))
                    k = int(rf.get("blur", 9)) | 1
                    ref = cv2.GaussianBlur(ref, (k, k), 0)
                    rh = min(len(ref), H - ya)
                    ref = ref[:rh].copy()
                    yy = np.arange(rh, dtype=np.float32)
                    xs = np.arange(W, dtype=np.float32)
                    mx = xs[None, :] + 4 * np.sin(yy[:, None] * 0.35 + t * 9)
                    my = np.repeat(yy[:, None], W, 1)
                    ref = cv2.remap(ref, mx.astype(np.float32), my, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REFLECT)
                    fade = (1 - yy / max(rh, 1))[:, None, None] * rf.get("a", 0.3)
                    a = ref[..., 3:4].astype(np.float32) / 255 * fade * st["a"]
                    frame[ya:ya + rh] = frame[ya:ya + rh] * (1 - a) + ref[..., :3].astype(np.float32) * a
        over(frame, layer, st["a"])
    if rain is not None:
        rain.draw(frame, t, cam["x"])
    if motes is not None:
        motes.draw(frame, t, cam["x"], cam["y"])
    fl = 0.0
    for ft in shot.get("flash", []):
        if 0 <= t - ft < 0.45:
            u = (t - ft) / 0.45
            fl = max(fl, (1 - u) ** 2 * (1.0 if (t - ft) < 0.08 or 0.14 < (t - ft) < 0.2 else 0.55))
    frame = grade(frame, shot.get("grade"), rng, fl, t)
    for O in shot.get("overlays", []):
        st = interp(O.get("keys", []), t, {"x": W / 2, "y": H / 2, "s": 1.0, "rot": 0, "a": 1.0, "blur": 0})
        if st["a"] <= 0.001:
            continue
        img = load(O["img"])
        tw, th = max(2, int(img.shape[1] * st["s"])), max(2, int(img.shape[0] * st["s"]))
        im = cv2.resize(img, (tw, th), interpolation=cv2.INTER_AREA if st["s"] < 1 else cv2.INTER_LINEAR)
        if st["blur"] > 0.3:
            k = int(st["blur"] * 2) | 1
            im = cv2.GaussianBlur(im, (k, k), 0)
        ax, ay = O.get("anchor", [0.5, 0.5])
        M = cv2.getRotationMatrix2D((ax * tw, ay * th), -st["rot"], 1.0)
        M[0, 2] += st["x"] - ax * tw
        M[1, 2] += st["y"] - ay * th
        layer = cv2.warpAffine(im, M, (W, H), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=(0, 0, 0, 0))
        over(frame, layer, st["a"])
    fi, fo = shot.get("fade_in", 0), shot.get("fade_out", 0)
    k = 1.0
    if fi and t < fi:
        k = t / fi
    if fo and t > shot["dur"] - fo:
        k = min(k, (shot["dur"] - t) / fo)
    return np.clip(frame * k, 0, 255).astype(np.uint8)


def main():
    scene = json.load(open(sys.argv[1]))
    out = sys.argv[2]
    prev = int(sys.argv[sys.argv.index("--preview") + 1]) if "--preview" in sys.argv else 0
    W, H, fps, zref = scene.get("w", 1080), scene.get("h", 1920), scene.get("fps", 30), scene.get("zref", 10)
    rng = np.random.default_rng(1)
    proc = None
    if not prev:
        proc = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "bgr24",
                                 "-s", f"{W}x{H}", "-r", str(fps), "-i", "-", "-c:v", "libx264", "-crf", "16",
                                 "-preset", "medium", "-pix_fmt", "yuv420p", out], stdin=subprocess.PIPE)
    thumbs = []
    n = 0
    for si, shot in enumerate(scene["shots"]):
        rain = Rain(shot["rain"], W, H, seed=si + 3) if shot.get("rain") else None
        motes = Motes(shot["motes"], W, H, seed=si + 5) if shot.get("motes") else None
        for f in range(int(round(shot["dur"] * fps))):
            t = f / fps
            if prev and n % prev:
                n += 1
                continue
            fr = render_shot(shot, W, H, fps, zref, t, rng, rain, motes)
            if prev:
                thumbs.append(cv2.resize(fr, (W // 4, H // 4)))
            else:
                proc.stdin.write(fr.tobytes())
            n += 1
    if prev:
        rows = [np.hstack(thumbs[i:i + 8] + [np.zeros_like(thumbs[0])] * (8 - len(thumbs[i:i + 8])))
                for i in range(0, len(thumbs), 8)]
        cv2.imwrite(out, np.vstack(rows))
    else:
        proc.stdin.close()
        proc.wait()
    print("frames", n)


if __name__ == "__main__":
    main()
