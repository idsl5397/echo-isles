"""合成預覽：python tools/preview.py（在專案根目錄執行）"""
from PIL import Image, ImageDraw, ImageFilter

bg = Image.open('art/drafts/scene3-cottage-v1.png').convert('RGBA')
ella = Image.open('art/drafts/ella-squat-v2-cut.png')
W, H = bg.size
h = int(H * 0.27)
ella = ella.resize((int(ella.width * h / ella.height), h), Image.LANCZOS)
cx, foot = int(W * 0.52), int(H * 0.78)
x, y = cx - ella.width // 2, foot - h

# 接地影子：靠近腳底與尾巴下方
shadow = Image.new('RGBA', bg.size, (0, 0, 0, 0))
ImageDraw.Draw(shadow).ellipse(
    [x + ella.width * .16, foot - h * .08, x + ella.width * .78, foot + h * .025],
    fill=(112, 143, 116, 255))
bg.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(1)))
bg.alpha_composite(ella, (x, y))
bg.convert('RGB').save('art/drafts/preview-v2-desktop.png')

old = Image.open('art/drafts/preview-desktop.png').convert('RGB')
box = (int(W * .26), int(H * .12), int(W * .76), int(H * .90))
a, b = old.crop(box), bg.convert('RGB').crop(box)
cmp_ = Image.new('RGB', (a.width * 2 + 24, a.height), (255, 242, 227))
cmp_.paste(a, (0, 0))
cmp_.paste(b, (a.width + 24, 0))
cmp_.save('art/drafts/compare-v1-v2.png')
