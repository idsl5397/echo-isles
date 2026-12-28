"""色鍵去背：python tools/cutout.py <來源> <輸出 png> [green|magenta]"""
import sys

import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
key = sys.argv[3] if len(sys.argv) > 3 else "green"
rgb = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]

# excess = 背景色超出其他色版的量。40 以下視為完全不透明，
# 場景裡的草綠 (約 29) 與丁香紫 (約 22) 才不會變半透明
excess = g - np.maximum(r, b) if key == "green" else np.minimum(r, b) - g
alpha = np.clip((170.0 - excess) / 130.0, 0.0, 1.0)

# 只清半透明邊緣的反光，不動實心區域的顏色
spill = np.where(alpha < 0.98, np.clip(excess, 0, None), 0)
if key == "green":
    rgb[..., 1] -= spill
else:
    rgb[..., 0] -= spill
    rgb[..., 2] -= spill

out = Image.fromarray(np.dstack([rgb.clip(0, 255), alpha * 255]).astype(np.uint8), "RGBA")
out = out.crop(out.getchannel("A").point(lambda a: 255 if a > 16 else 0).getbbox())
out.save(dst)
print(dst, out.size)
