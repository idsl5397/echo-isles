"""綠幕去背：python tools/cutout.py <來源> <輸出 png>"""
import sys

import numpy as np
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
rgb = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]

# 綠色超出紅藍越多就越透明；深色外框與石油青外套的超出值 <= 0，不受影響
excess = g - np.maximum(r, b)
alpha = np.clip((140.0 - excess) / 120.0, 0.0, 1.0)

# 去除邊緣綠色反光
rgb[..., 1] = np.where(excess > 0, np.maximum(r, b), g)

out = Image.fromarray(np.dstack([rgb, alpha * 255]).astype(np.uint8), "RGBA")
out = out.crop(out.getchannel("A").point(lambda a: 255 if a > 16 else 0).getbbox())
out.save(dst)
print(dst, out.size)
