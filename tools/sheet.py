"""素材總覽：python tools/sheet.py（在專案根目錄執行）"""
import glob, os
from PIL import Image, ImageDraw

files = sorted(glob.glob('art/cut/*.png')) + ['art/source/s4-room.png']
C, W, H = 4, 420, 420
sheet = Image.new('RGB', (C * W, -(-len(files) // C) * H), (122, 140, 150))
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert('RGBA')
    im.thumbnail((W - 20, H - 40))
    x, y = i % C * W, i // C * H
    sheet.paste(im, (x + (W - im.width) // 2, y + 30), im)
    d.text((x + 10, y + 8), os.path.basename(f), fill=(255, 255, 255))
sheet.save('art/sheet.png')
