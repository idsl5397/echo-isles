"""把 shots/ 拼成總覽圖：python tools/montage.py"""
from PIL import Image, ImageDraw

def grid(names, cell_w, cell_h, cols, out):
    sheet = Image.new("RGB", (cols * cell_w, -(-len(names) // cols) * cell_h), (255, 0, 255))
    for i, n in enumerate(names):
        im = Image.open(f"shots/{n}.png").convert("RGB")
        im.thumbnail((cell_w - 8, cell_h - 8))
        sheet.paste(im, (i % cols * cell_w + 4, i // cols * cell_h + 4))
        ImageDraw.Draw(sheet).text((i % cols * cell_w + 8, i // cols * cell_h + 8), n, fill=(255, 0, 255))
    sheet.save(f"shots/{out}.png")

steps = ["1-cottage", "2-cottage-after", "3-door", "4-room", "5-fridge", "6-map"]
grid([f"desktop-{s}" for s in steps], 720, 450, 2, "m-desktop")
grid([f"phone-{s}" for s in steps], 390, 844, 3, "m-phone")
grid(["short-1-cottage", "short-5-fridge", "short-6-map", "reduced-4-room", "phone-reduced-5-fridge", "desktop-7-atlas"], 683, 450, 2, "m-other")
