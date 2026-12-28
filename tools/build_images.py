"""art/ 內的素材 → public/img/*.webp：npm run images"""
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw

OUT = Path("public/img")
OUT.mkdir(parents=True, exist_ok=True)

def save(im, name, width=None, height=None):
    if width and im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    if height and im.height > height:
        im = im.resize((round(im.width * height / im.height), height), Image.LANCZOS)
    im.save(OUT / f"{name}.webp", quality=86, method=6)
    print(f"{name:16} {im.width}x{im.height} {(OUT / f'{name}.webp').stat().st_size // 1024} KB")

def cut(name):
    return Image.open(f"art/cut/{name}.png").convert("RGBA")

save(cut("s3-island"), "island", width=1234)
def drop_backdrop(path):
    """房間外的深藍底改透明，才不會和網頁背景色差出一塊矩形"""
    rgb = Image.open(path).convert("RGB")
    marked = rgb.copy()
    for corner in ((0, 0), (rgb.width - 1, 0), (0, rgb.height - 1), (rgb.width - 1, rgb.height - 1)):
        ImageDraw.floodfill(marked, corner, (0, 255, 0), thresh=24)
    r, g, b = marked.split()
    hit = ImageChops.multiply(
        ImageChops.multiply(r.point(lambda v: 255 if v == 0 else 0), g.point(lambda v: 255 if v == 255 else 0)),
        b.point(lambda v: 255 if v == 0 else 0),
    )
    out = rgb.convert("RGBA")
    out.putalpha(ImageChops.invert(hit))
    return out

save(drop_backdrop("art/source/s4-room.png"), "room", width=1672)
save(cut("s4-fridge-closed"), "fridge-closed", height=600)
save(cut("s4-fridge-open"), "fridge-open", height=600)
for p in ("squat-v2", "surprised", "wave", "block", "map", "sleep", "ears", "stare"):
    save(cut(f"ella-{p}"), f"ella-{p.replace('-v2', '')}", height=640)

clouds = cut("s3-clouds")
half = clouds.height // 2
for name, box in (("cloud-back", (0, 0, clouds.width, half)), ("cloud-front", (0, half, clouds.width, clouds.height))):
    c = clouds.crop(box)
    c = c.crop(c.getbbox())
    save(c.crop((0, 0, c.width, c.height - 16)), name)  # 去掉底部平直外框線

props = cut("s3-props")
pw, ph = props.width // 2, props.height // 2
for name, (col, row) in {"islet": (0, 0), "pot": (1, 0), "popcorn": (0, 1)}.items():
    p = props.crop((col * pw, row * ph, (col + 1) * pw, (row + 1) * ph))
    save(p.crop(p.getbbox()), name, width=360)

# 第 1、2、5 幕
save(cut("recorder"), "recorder", width=720)
save(cut("airship"), "airship", width=420)
for n in ("gear", "forest", "star", "library", "lab", "post", "silent"):
    save(cut(f"isle-{n}"), f"isle-{n}", width=480)
