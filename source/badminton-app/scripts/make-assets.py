#!/usr/bin/env python3
"""Generate app icon and splash artwork for the badminton scoreboard app."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "resources")
os.makedirs(RES, exist_ok=True)
FONT_PATH = "/System/Library/Fonts/STHeiti Medium.ttc"


def background(w, h, center=None):
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    cx, cy = (w * 0.5, h * 0.42) if center is None else center
    d = np.sqrt(((xx - cx) / (w * 0.65)) ** 2 + ((yy - cy) / (h * 0.65)) ** 2)
    g = np.clip(1 - d, 0, 1) ** 2.2
    base = np.array([4, 21, 15], dtype=np.float32)
    glow = np.array([18, 86, 66], dtype=np.float32)
    arr = base[None, None, :] + g[..., None] * (glow - base)[None, None, :]
    arr = arr * (1 - 0.18 * (yy / h)[..., None])
    return Image.fromarray(np.clip(arr, 0, 255).astype("uint8"), "RGB").convert("RGBA")


def court_lines(img, opacity=45):
    w, h = img.size
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    ch = h * 0.78
    cw = ch * 320 / 734
    if cw > w * 0.82:
        cw = w * 0.82
        ch = cw * 734 / 320
    x0 = (w - cw) / 2
    y0 = (h - ch) / 2
    lw = max(2, int(min(w, h) * 0.004))
    col = (255, 255, 255, opacity)
    d.rectangle([x0, y0, x0 + cw, y0 + ch], outline=col, width=lw)
    inset = cw * (24.1 / 320)
    d.line([x0 + inset, y0, x0 + inset, y0 + ch], fill=col, width=lw)
    d.line([x0 + cw - inset, y0, x0 + cw - inset, y0 + ch], fill=col, width=lw)
    mid = y0 + ch / 2
    svc = ch * (108.4 / 734)
    d.line([x0, mid - svc, x0 + cw, mid - svc], fill=col, width=lw)
    d.line([x0, mid + svc, x0 + cw, mid + svc], fill=col, width=lw)
    dbl = ch * (41.6 / 734)
    d.line([x0, y0 + dbl, x0 + cw, y0 + dbl], fill=col, width=lw)
    d.line([x0, y0 + ch - dbl, x0 + cw, y0 + ch - dbl], fill=col, width=lw)
    d.line([x0 + cw / 2, y0, x0 + cw / 2, mid - svc], fill=col, width=lw)
    d.line([x0 + cw / 2, mid + svc, x0 + cw / 2, y0 + ch], fill=col, width=lw)
    nw = max(3, int(ch * 0.012))
    d.rectangle([x0, mid - nw * 2, x0 + cw, mid + nw * 2], fill=(255, 255, 255, int(opacity * 0.35)))
    d.line([x0 - 8, mid, x0 + cw + 8, mid], fill=(255, 255, 255, min(255, int(opacity * 1.3))), width=max(2, lw))
    img.alpha_composite(layer)


def shuttlecock(size, rotation=18):
    s = int(size)
    layer = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    H = s * 0.62
    cx = s / 2
    cy = s / 2
    cork_r = H * 0.16
    cork_cy = cy + H * 0.34
    top_y = cy - H * 0.36
    base_y = cork_cy - cork_r * 0.9
    base_half = H * 0.16
    top_half = H * 0.42
    n = 5
    for i in range(n):
        t = (i - (n - 1) / 2) / ((n - 1) / 2)
        bx = cx + t * base_half * 0.85
        bx_other = cx + t * base_half * 0.85
        tx = cx + t * top_half * 0.86
        bw = s * 0.022
        tw = s * 0.052
        pts = [
            (bx - bw, base_y),
            (bx_other + bw, base_y),
            (tx + tw, top_y),
            (tx - tw, top_y),
        ]
        fill = (246, 243, 234, 255) if i % 2 == 0 else (232, 238, 233, 255)
        d.polygon(pts, fill=fill)
        d.line(pts + [pts[0]], fill=(150, 170, 160, 255), width=max(1, int(s * 0.006)))
    band_y = top_y + H * 0.07
    d.line([cx - top_half * 0.86, band_y, cx + top_half * 0.86, band_y], fill=(150, 170, 160, 255), width=max(1, int(s * 0.006)))
    d.ellipse(
        [cx - cork_r, cork_cy - cork_r, cx + cork_r, cork_cy + cork_r],
        fill=(242, 193, 78, 255),
        outline=(120, 85, 20, 255),
        width=max(2, int(s * 0.008)),
    )
    d.arc(
        [cx - cork_r, cork_cy - cork_r, cx + cork_r, cork_cy + cork_r],
        200,
        340,
        fill=(255, 255, 255, 200),
        width=max(2, int(s * 0.01)),
    )
    if rotation:
        layer = layer.rotate(rotation, resample=Image.BICUBIC, center=(s / 2, s / 2))
    return layer


def with_shuttlecock(img, scale, offset_y=0):
    w, h = img.size
    offset_y = int(offset_y)
    ss = int(min(w, h) * scale)
    sh = shuttlecock(ss)
    shadow = Image.new("RGBA", (ss, ss), (0, 0, 0, 0))
    shadow.putalpha(sh.split()[3].point(lambda v: int(v * 0.35)))
    shadow = shadow.filter(ImageFilter.GaussianBlur(max(2, ss // 46)))
    img.alpha_composite(shadow, ((w - ss) // 2 + ss // 60, (h - ss) // 2 + ss // 34 + offset_y))
    img.alpha_composite(sh, ((w - ss) // 2, (h - ss) // 2 + offset_y))
    return img


def full_icon():
    img = background(1024, 1024, center=(512, 430))
    court_lines(img, opacity=45)
    return with_shuttlecock(img, 0.78)


def foreground_icon():
    layer = Image.new("RGBA", (1024, 1024), (0, 0, 0, 0))
    ss = int(1024 * 0.60)
    sh = shuttlecock(ss)
    layer.alpha_composite(sh, ((1024 - ss) // 2, (1024 - ss) // 2))
    return layer


def round_icon():
    img = full_icon()
    mask = Image.new("L", (1024, 1024), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, 1023, 1023], fill=255)
    img.putalpha(mask)
    return img


def title_overlay(img, text, y_ratio, size_ratio=0.075, color=(242, 247, 243, 255)):
    w, h = img.size
    size = max(16, int(min(w, h) * size_ratio))
    font = ImageFont.truetype(FONT_PATH, size)
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    bbox = d.textbbox((0, 0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    x = (w - tw) / 2
    y = h * y_ratio - th / 2
    # soft shadow for readability
    sh = Image.new("RGBA", img.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    sd.text((x, y + max(2, size // 18)), text, font=font, fill=(0, 0, 0, 150))
    sh = sh.filter(ImageFilter.GaussianBlur(max(2, size // 12)))
    img.alpha_composite(sh)
    img.alpha_composite(layer)
    d.text((x, y), text, font=font, fill=color)
    img.alpha_composite(layer)
    return img


def make_splash(w, h):
    img = background(w, h)
    court_lines(img, opacity=35)
    with_shuttlecock(img, 0.42, offset_y=-h * 0.08)
    txt = "羽毛球计分"
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    size = max(18, int(min(w, h) * 0.085))
    font = ImageFont.truetype(FONT_PATH, size)
    bbox = d.textbbox((0, 0), txt, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    x = (w - tw) / 2
    y = h * 0.68 - th / 2
    d.text((x, y + max(2, size // 16)), txt, font=font, fill=(0, 0, 0, 150))
    d.text((x, y), txt, font=font, fill=(242, 247, 243, 255))
    img.alpha_composite(layer)
    return img


if __name__ == "__main__":
    full_icon().convert("RGB").save(os.path.join(RES, "icon.png"))
    foreground_icon().save(os.path.join(RES, "icon-foreground.png"))
    round_icon().save(os.path.join(RES, "icon-round.png"))
    make_splash(1024, 1024).convert("RGB").save(os.path.join(RES, "splash.png"))
    print("generated", RES)
