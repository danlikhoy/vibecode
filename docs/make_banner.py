"""Generates docs/banner.png (1280x640). Run: python3 docs/make_banner.py"""
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageChops
import os
S = 2
W, H = 1280 * S, 640 * S
here = os.path.dirname(os.path.abspath(__file__))
FONT = "/usr/share/fonts/truetype/sand-box/google/Inter/Inter-VariableFont_opsz,wght.ttf"

def font(size, wght):
    f = ImageFont.truetype(FONT, size * S)
    try:
        f.set_variation_by_axes([min(32, max(14, size)), wght])
    except Exception:
        pass
    return f

# background: near-black with deep blue wash
bg = Image.new("RGB", (W, H), (8, 10, 16))
glow = Image.new("RGB", (W, H), (0, 0, 0))
g = ImageDraw.Draw(glow)
g.ellipse((-200 * S, -260 * S, 620 * S, 420 * S), fill=(10, 90, 220))
g.ellipse((700 * S, 260 * S, 1500 * S, 900 * S), fill=(94, 92, 230))
g.ellipse((420 * S, 380 * S, 900 * S, 800 * S), fill=(30, 60, 120))
glow = glow.filter(ImageFilter.GaussianBlur(140 * S))
bg = ImageChops.add(bg, Image.eval(glow, lambda v: int(v * 0.55)))
img = bg.convert("RGBA")

def glass(box, radius, fill=(255, 255, 255, 26), stroke=(255, 255, 255, 70)):
    global img
    x0, y0, x1, y1 = [int(v * S) for v in box]
    r = radius * S
    region = img.crop((x0, y0, x1, y1)).filter(ImageFilter.GaussianBlur(18 * S))
    mask = Image.new("L", (x1 - x0, y1 - y0), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, x1 - x0 - 1, y1 - y0 - 1), r, fill=255)
    img.paste(region, (x0, y0), mask)
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle((x0, y0, x1, y1), r, fill=fill)
    # top specular highlight
    hl = Image.new("RGBA", (x1 - x0, (y1 - y0) // 2), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hl)
    for i in range(hl.size[1]):
        a = int(34 * (1 - i / hl.size[1]))
        hd.line((0, i, hl.size[0], i), fill=(255, 255, 255, a))
    hm = Image.new("L", (x1 - x0, y1 - y0), 0)
    ImageDraw.Draw(hm).rounded_rectangle((0, 0, x1 - x0 - 1, y1 - y0 - 1), r, fill=255)
    hm = hm.crop((0, 0, x1 - x0, (y1 - y0) // 2))
    hl.putalpha(ImageChops.multiply(hl.getchannel('A'), hm))
    tmp = Image.new('RGBA', layer.size, (0, 0, 0, 0)); tmp.paste(hl, (x0, y0))
    layer = Image.alpha_composite(layer, tmp)
    d = ImageDraw.Draw(layer)
    d.rounded_rectangle((x0, y0, x1, y1), r, outline=stroke, width=S)
    img = Image.alpha_composite(img, layer)

# main glass card
glass((64, 64, 1216, 576), 56)

# app icon (squircle-ish rounded)
icon = Image.open(os.path.join(here, "..", "assets", "icon.png")).convert("RGBA").resize((248 * S, 248 * S), Image.LANCZOS)
m = Image.new("L", icon.size, 0)
ImageDraw.Draw(m).rounded_rectangle((0, 0, icon.size[0] - 1, icon.size[1] - 1), 58 * S, fill=255)
shadow = Image.new("RGBA", img.size, (0, 0, 0, 0))
sm = Image.new("L", img.size, 0)
ImageDraw.Draw(sm).rounded_rectangle((136 * S, 176 * S + 14 * S, 384 * S, 424 * S + 14 * S), 58 * S, fill=170)
sm = sm.filter(ImageFilter.GaussianBlur(26 * S))
shadow.putalpha(sm)
img = Image.alpha_composite(img, shadow)
img.paste(icon, (136 * S, 176 * S), m)
ImageDraw.Draw(img).rounded_rectangle((136 * S, 176 * S, 384 * S, 424 * S), 58 * S, outline=(255, 255, 255, 90), width=S)

d = ImageDraw.Draw(img)
X = 452
d.text((X * S, 150 * S), "VibeCode", font=font(112, 760), fill=(255, 255, 255, 255))
d.text((X * S + 4 * S, 290 * S), "Вайбкодинг на смартфоне", font=font(40, 560), fill=(235, 238, 248, 255))
d.text((X * S + 4 * S, 346 * S), "ИИ-агент, живое превью и файлы проекта — в кармане", font=font(26, 420), fill=(170, 178, 200, 255))

# chips
chips = ["Агент", "Превью", "Файлы", "Настройки"]
cx = X
cf = font(24, 600)
for c in chips:
    w = d.textlength(c, font=cf) / S
    cw = w + 44
    glass((cx, 430, cx + cw, 492), 31, fill=(255, 255, 255, 30), stroke=(255, 255, 255, 80))
    d = ImageDraw.Draw(img)
    d.text(((cx + 22) * S, 461 * S), c, font=cf, fill=(245, 247, 255, 255), anchor="lm")
    cx += cw + 14

# footer line inside card
d.text((X * S + 4 * S, 524 * S), "Android  ·  Жидкое стекло  ·  Русский и английский  ·  Вайбкодер: Д.Лихой", font=font(20, 480), fill=(130, 140, 168, 255), anchor="lm")

out = img.convert("RGB").resize((1280, 640), Image.LANCZOS)
out.save(os.path.join(here, "banner.png"), optimize=True)
print("ok", out.size)
