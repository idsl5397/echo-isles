"""冰箱粉色 → 奶霜帶丁香：python tools/recolor_fridge.py（改寫 art/cut 的兩張冰箱）"""
import numpy as np
from PIL import Image

LILAC = np.array([185, 161, 183], np.float32)  # #B9A1B7
CREAM = np.array([252, 238, 232], np.float32)  # 奶霜帶一點丁香

for name in ("s4-fridge-closed", "s4-fridge-open"):
    path = f"art/cut/{name}.png"
    a = np.asarray(Image.open(path).convert("RGBA")).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    lum = .299 * r + .587 * g + .114 * b
    # 粉紅：紅最高、藍高於綠；排除深色外框、愛心磁鐵（飽和紅）與琥珀色內部
    pink = (r - g > 14) & (b - g > 4) & (lum > 120) & (g > 115)
    t = np.clip((lum - 170) / 50, 0, 1)[..., None]
    a[..., :3] = np.where(pink[..., None], LILAC + (CREAM - LILAC) * t, a[..., :3])
    Image.fromarray(a.clip(0, 255).astype(np.uint8), "RGBA").save(path)
    print(name, int(pink.sum()))
