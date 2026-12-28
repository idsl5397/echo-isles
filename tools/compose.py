"""第 3、4 幕分層合成預覽：python tools/compose.py（在專案根目錄執行）"""
from PIL import Image, ImageDraw

def load(name):
    return Image.open(f"art/cut/{name}.png").convert("RGBA")

def scaled(im, w):
    return im.resize((round(w), round(im.height * w / im.width)), Image.LANCZOS)

def blit(canvas, im, x, y):
    """可超出畫面邊界；畫布不透明，用 paste 即可"""
    canvas.paste(im, (round(x), round(y)), im)

def put(canvas, im, cx, bottom):
    """以底部中點定位"""
    blit(canvas, im, cx - im.width / 2, bottom - im.height)

def gradient(W, H, top, bottom):
    col = Image.new("RGBA", (1, H))
    for y in range(H):
        t = y / H
        col.putpixel((0, y), tuple(round(a + (b - a) * t) for a, b in zip(top, bottom)) + (255,))
    return col.resize((W, H))

def shadow(canvas, cx, foot, w, color):
    ImageDraw.Draw(canvas).ellipse([cx - w / 2, foot - w * .1, cx + w / 2, foot + w * .05], fill=color)

clouds = load("s3-clouds")
half = clouds.height // 2
back, front = clouds.crop((0, 0, clouds.width, half)), clouds.crop((0, half, clouds.width, clouds.height))
def trim(im):
    """裁掉雲帶底部的平直外框線"""
    im = im.crop(im.getbbox())
    return im.crop((0, 0, im.width, im.height - 16))

back, front = trim(back), trim(front)

props = load("s3-props")
pw, ph = props.width // 2, props.height // 2
def prop(col, row):
    p = props.crop((col * pw, row * ph, (col + 1) * pw, (row + 1) * ph))
    return p.crop(p.getbbox())
islet, pot, popcorn = prop(0, 0), prop(1, 0), prop(0, 1)

def band(canvas, im, top, width, fill):
    """雲帶鋪滿寬度，下緣以下補同色"""
    W, H = canvas.size
    b = scaled(im, max(W * 1.1, width))
    if top + b.height - 12 < H:
        ImageDraw.Draw(canvas).rectangle([0, top + b.height - 12, W, H], fill=fill)
    blit(canvas, b, (W - b.width) / 2, top)

def scene3(W, H):
    portrait = H > W
    c = gradient(W, H, (37, 44, 80), (122, 96, 150))
    s = scaled(islet, W * (.20 if portrait else .09))
    put(c, s, W * .14, H * (.20 if portrait else .28))
    put(c, scaled(islet, s.width * .65), W * .88, H * (.14 if portrait else .36))
    # 浮島寬度：手機幾乎滿版，桌面佔 70%
    iw = W * 1.04 if portrait else min(W * .70, H * 1.22)
    island = scaled(load("s3-island"), iw)
    top = H * .50 - island.height / 2
    bc = scaled(back, W * (2.4 if portrait else 1.1))
    band(c, back, top + island.height * .62 - bc.height, bc.width, (197, 151, 199, 255))
    band(c, front, top + island.height * .72, W * (2.4 if portrait else 1.1), (255, 242, 227, 255))
    blit(c, island, W / 2 - island.width / 2, top)
    ella = scaled(load("ella-squat-v2"), iw * .23)
    ex, foot = W / 2 + iw * .04, top + island.height * .73
    shadow(c, ex - ella.width * .03, foot, ella.width * .62, (112, 143, 116, 255))
    put(c, ella, ex, foot)
    put(c, scaled(pot, iw * .085), ex - iw * .17, foot)
    fc = scaled(front, W * (2.2 if portrait else 1.25))
    band(c, front, H * (.90 if portrait else .93), fc.width, (255, 242, 227, 255))
    return c.convert("RGB")

def scene4(W, H, opened=False):
    portrait = H > W
    room = Image.open("art/source/s4-room.png").convert("RGBA")
    bg = room.getpixel((5, 5))
    c = Image.new("RGBA", (W, H), bg)
    # 房間主體約佔原圖寬度 11%~89%
    rw = W / .80 if portrait else min(W * 1.0, H * 1.75)
    r = scaled(room, rw)
    ox, oy = round(W / 2 - r.width / 2), round(H * .5 - r.height / 2)
    blit(c, r, ox, oy)
    at = lambda fx, fy: (ox + r.width * fx, oy + r.height * fy)
    closed = load("s4-fridge-closed")
    fh = r.height * .43
    k = fh / closed.height
    fx, fy = at(.705, .80)
    left = round(fx - closed.width * k / 2)
    name = "s4-fridge-open" if opened else "s4-fridge-closed"
    im = load(name)
    im = im.resize((round(im.width * k), round(fh)), Image.LANCZOS)
    blit(c, im, left, fy - fh)  # 左緣對齊，開門往右展開
    pose = load("ella-block" if opened else "ella-wave")
    eh = r.height * .30
    ella = pose.resize((round(pose.width * eh / pose.height), round(eh)), Image.LANCZOS)
    ex, foot = at(.63 if opened else .50, .86)
    shadow(c, ex, foot, ella.width * .6, (150, 92, 80, 255))
    put(c, ella, ex, foot)
    return c.convert("RGB")

scene3(1672, 941).save("art/preview/s3-desktop.png")
scene3(780, 1688).save("art/preview/s3-phone.png")
scene4(1672, 941).save("art/preview/s4-desktop.png")
scene4(1672, 941, True).save("art/preview/s4-desktop-open.png")
scene4(780, 1688, True).save("art/preview/s4-phone-open.png")

phones = [Image.open(f"art/preview/{n}.png") for n in ("s3-phone", "s4-phone-open")]
both = Image.new("RGB", (780 * 2 + 40, 1688), (255, 242, 227))
both.paste(phones[0], (0, 0))
both.paste(phones[1], (820, 0))
both.save("art/preview/phones.png")
