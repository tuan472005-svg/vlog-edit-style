#!/usr/bin/env python3
"""Upscale a still image with Real-ESRGAN realesr-general-x4v3 (ONNX, CPU), tiled; keeps alpha.

  python3 phong_to.py model.onnx in.png out.png [scale]   (scale: final factor, default 2; model runs at 4x)
"""
import sys

import cv2
import numpy as np
import onnxruntime as ort


def run(sess, rgb, tile=256, pad=12):
    h, w = rgb.shape[:2]
    out = np.zeros((h * 4, w * 4, 3), np.float32)
    name = sess.get_inputs()[0].name
    for y in range(0, h, tile):
        for x in range(0, w, tile):
            y0, x0 = max(0, y - pad), max(0, x - pad)
            y1, x1 = min(h, y + tile + pad), min(w, x + tile + pad)
            t = rgb[y0:y1, x0:x1].astype(np.float32).transpose(2, 0, 1)[None] / 255
            o = sess.run(None, {name: t})[0][0].transpose(1, 2, 0)
            oy, ox = (y - y0) * 4, (x - x0) * 4
            th, tw = min(tile, h - y) * 4, min(tile, w - x) * 4
            out[y * 4:y * 4 + th, x * 4:x * 4 + tw] = o[oy:oy + th, ox:ox + tw]
    return np.clip(out * 255, 0, 255).astype(np.uint8)


def main():
    model, src, dst = sys.argv[1:4]
    scale = float(sys.argv[4]) if len(sys.argv) > 4 else 2.0
    so = ort.SessionOptions()
    so.intra_op_num_threads = 4
    sess = ort.InferenceSession(model, so, providers=["CPUExecutionProvider"])
    im = cv2.imread(src, cv2.IMREAD_UNCHANGED)
    alpha = im[..., 3] if im.shape[2] == 4 else None
    rgb = cv2.cvtColor(im[..., :3], cv2.COLOR_BGR2RGB)
    up = cv2.cvtColor(run(sess, rgb), cv2.COLOR_RGB2BGR)
    W, H = int(im.shape[1] * scale), int(im.shape[0] * scale)
    up = cv2.resize(up, (W, H), interpolation=cv2.INTER_AREA)
    if alpha is not None:
        up = np.dstack([up, cv2.resize(alpha, (W, H), interpolation=cv2.INTER_CUBIC)])
    cv2.imwrite(dst, up)
    print(dst, up.shape)


if __name__ == "__main__":
    main()
