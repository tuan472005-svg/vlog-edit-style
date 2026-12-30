#!/usr/bin/env python3
"""Cut a character out of its background with BiRefNet-lite (MIT) -> RGBA PNG.

  python3 tach_nen.py model.onnx in.png out.png [--crop]   (--crop: trim to the alpha bounding box)

Model: https://huggingface.co/onnx-community/BiRefNet_lite-ONNX (onnx/model.onnx, input 1x3x1024x1024).
"""
import sys

import cv2
import numpy as np
import onnxruntime as ort


def matte(sess, bgr):
    h, w = bgr.shape[:2]
    x = cv2.resize(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB), (1024, 1024), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
    x = (x - [0.485, 0.456, 0.406]) / [0.229, 0.224, 0.225]
    x = x.transpose(2, 0, 1)[None].astype(np.float32)
    y = sess.run(None, {sess.get_inputs()[0].name: x})[0][0, 0]
    y = 1 / (1 + np.exp(-y)) if y.min() < 0 or y.max() > 1 else y
    a = cv2.resize(y.astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
    return np.clip(a, 0, 1)


def add_headwear(bgr, a):
    """Saliency models often drop a dark headboard (and its tassels) standing in front of a
    light panel. Inside a box around/above the head, everything that does not look like the
    panel and touches the head is added back."""
    h, w = a.shape
    m = a > 0.5
    rows = np.where(m.any(1))[0]
    if len(rows) == 0:
        return a
    top = rows.min()
    band = m[top: top + max(4, h // 16)]
    hx = np.where(band.any(0))[0]
    cx, hw = (hx.min() + hx.max()) / 2, max(hx.max() - hx.min(), w // 10)
    y0 = max(0, int(top - 1.3 * hw))
    y1 = min(h, int(top + 1.5 * hw))
    x0, x1 = max(0, int(cx - 1.5 * hw)), min(w, int(cx + 1.5 * hw))
    lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
    box = lab[y0:y1, x0:x1]
    # panel colour: median of the light pixels in the strip above the headboard
    strip = lab[y0:y0 + max(3, (top - y0) // 4), x0:x1].reshape(-1, 3)
    light = strip[strip[:, 0] > np.percentile(strip[:, 0], 40)]
    panel = np.median(light if len(light) else strip, 0)
    dist = np.linalg.norm(box - panel, axis=2)
    cand = (dist > 28).astype(np.uint8)
    cand = cv2.morphologyEx(cand, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    head = cv2.dilate(m[y0:y1, x0:x1].astype(np.uint8), np.ones((7, 7), np.uint8))
    n, labm = cv2.connectedComponents(cv2.morphologyEx(cand | head, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8)))
    keep = np.zeros((h, w), np.float32)
    ids = set(np.unique(labm[head > 0])) - {0}
    sub = np.isin(labm, list(ids)) & (cand > 0)
    keep[y0:y1, x0:x1] = sub
    keep = cv2.GaussianBlur(keep, (3, 3), 0)
    return np.maximum(a, keep)


def main():
    model, src, dst = sys.argv[1:4]
    sess = ort.InferenceSession(model, providers=["CPUExecutionProvider"])
    bgr = cv2.imread(src, cv2.IMREAD_COLOR)
    a = matte(sess, bgr)
    if "--hat" in sys.argv:
        a = add_headwear(bgr, a)
    a = cv2.GaussianBlur(a, (3, 3), 0)
    # decontaminate edges a little: pull edge colors toward the inner colors
    inner = cv2.erode((a > 0.9).astype(np.uint8), np.ones((5, 5), np.uint8))
    blur = cv2.blur(bgr.astype(np.float32) * inner[..., None], (9, 9))
    wsum = cv2.blur(inner.astype(np.float32), (9, 9))[..., None]
    fill = np.where(wsum > 1e-3, blur / np.maximum(wsum, 1e-3), bgr)
    edge = ((a > 0.02) & (a < 0.9))[..., None]
    rgb = np.where(edge, fill * 0.6 + bgr * 0.4, bgr).astype(np.uint8)
    out = np.dstack([rgb, (a * 255).astype(np.uint8)])
    if "--crop" in sys.argv:
        ys, xs = np.where(out[..., 3] > 8)
        out = out[max(0, ys.min() - 4):ys.max() + 5, max(0, xs.min() - 4):xs.max() + 5]
    cv2.imwrite(dst, out)
    print(dst, out.shape)


if __name__ == "__main__":
    main()
