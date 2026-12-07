# -*- coding: utf-8 -*-
"""감사 일기장 그림 v2 (2026-12-07 윤희쌤: "감사 일기장이라고 글씨 쓰고 새로 그려줘")
스토리북 그림체 재료만: 베들레헴 집 배경(창문 별 · 등잔) + 크리스마스 가족 f12(엄마) · f11(언니, 촛불) · f03(동생)
가운데 탁자 위에 '감사 일기장' 표지가 세워져 있고, 가족은 탁자 뒤에 있어요.
탁자보가 바닥까지 내려와 다리를 가려요 (집 안 → 신발이 보이지 않게, 잘린 다리 없이).
python -X utf8 make_diary_art.py → assets/lounge/diary-hero.webp (1200x620)"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage

SITE = 'C:/workspace/yem/site/'
K = 2
W, H = 1200 * K, 620 * K
LINE = (70, 40, 30, 255)
FONT = SITE + 'assets/font/Cafe24Ssurround.ttf'


def load(p, h):
    im = Image.open(SITE + p).convert('RGBA')
    a = np.array(im).astype(np.int32)
    bgish = (a[..., 3] < 30) | ((a[..., 0] > 225) & (a[..., 1] > 225) & (a[..., 2] > 225))
    lab, _ = ndimage.label(bgish)
    keep = np.unique(lab[a[..., 3] < 30]); keep = keep[keep > 0]
    al = np.where(np.isin(lab, keep), 0, a[..., 3]).astype(np.uint8)
    im.putalpha(Image.fromarray(al).filter(ImageFilter.GaussianBlur(.8)))
    im = im.crop(im.getchannel('A').point(lambda v: 255 if v > 20 else 0).getbbox())
    return im.resize((int(im.width * h / im.height), h), Image.LANCZOS)


def P(*xy):
    return [v * K for v in xy]


bg = Image.open(SITE + 'assets/xmas/bg/bethlehem-house.webp').convert('RGBA')
s = W / bg.width; bg = bg.resize((W, int(bg.height * s)), Image.LANCZOS)
y0 = int((bg.height - H) * .35)
can = bg.crop((0, y0, W, y0 + H))

# 가족: 탁자 뒤 (아래쪽은 탁자보가 가려요)
TABLE_TOP = 492
for path, h, cx, flip in [('assets/xmas/fam/f12_mom.webp', 450, 190, False),
                          ('assets/xmas/fam/f11_girl-teen.webp', 420, 405, False),
                          ('assets/xmas/fam/f03_girl-small.webp', 380, 1010, True)]:
    im = load(path, h * K)
    if flip: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    can.alpha_composite(im, (int(cx * K - im.width / 2), (TABLE_TOP + 120) * K - im.height))

d = ImageDraw.Draw(can)
# 탁자보 (크림색 + 빨간 테두리 · 바닥까지)
d.rounded_rectangle(P(30, TABLE_TOP, 1170, 640), 18 * K, fill=(255, 246, 228, 255), outline=LINE, width=6 * K)
d.rectangle(P(36, TABLE_TOP + 28, 1164, TABLE_TOP + 40), fill=(200, 40, 60, 255))
for x in range(70, 1160, 80):          # 작은 하트 무늬
    hx, hy = x, TABLE_TOP + 80
    d.ellipse(P(hx - 9, hy - 7, hx + 1, hy + 3), fill=(240, 150, 170, 255)); d.ellipse(P(hx - 1, hy - 7, hx + 9, hy + 3), fill=(240, 150, 170, 255))
    d.polygon(P(hx - 9, hy - 1, hx + 9, hy - 1, hx, hy + 10), fill=(240, 150, 170, 255))
sh = Image.new('RGBA', (W, H)); ImageDraw.Draw(sh).rectangle(P(30, TABLE_TOP - 6, 1170, TABLE_TOP + 8), fill=(60, 30, 20, 60))
can.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5 * K)))
d = ImageDraw.Draw(can)

# 세워 둔 '감사 일기장' (가운데, 탁자 위)
bx0, by0, bx1, by1 = 545, 175, 855, TABLE_TOP + 8
sh = Image.new('RGBA', (W, H)); ImageDraw.Draw(sh).rounded_rectangle(P(bx0 + 14, by0 + 14, bx1 + 14, by1 + 4), 22 * K, fill=(60, 30, 20, 90))
can.alpha_composite(sh.filter(ImageFilter.GaussianBlur(8 * K)))
d = ImageDraw.Draw(can)
d.rounded_rectangle(P(bx0 + 10, by0 + 8, bx1 + 8, by1), 22 * K, fill=(255, 250, 238, 255), outline=LINE, width=5 * K)   # 종이 두께
d.rounded_rectangle(P(bx0, by0, bx1, by1 - 8), 22 * K, fill=(236, 96, 140, 255), outline=LINE, width=6 * K)          # 분홍 표지
d.rectangle(P(bx0 + 2, by0 + 6, bx0 + 34, by1 - 14), fill=(206, 64, 112, 255))                                          # 책등
d.line(P(bx0 + 34, by0 + 6, bx0 + 34, by1 - 14), fill=LINE, width=4 * K)
# 이름표
lx0, ly0, lx1, ly1 = bx0 + 58, by0 + 60, bx1 - 26, by0 + 190
d.rounded_rectangle(P(lx0, ly0, lx1, ly1), 18 * K, fill=(255, 248, 232, 255), outline=LINE, width=4 * K)
f_big = ImageFont.truetype(FONT, 50 * K); f_sm = ImageFont.truetype(FONT, 19 * K)
cx = (lx0 + lx1) / 2
d.text((cx * K, (ly0 + 52) * K), '감사', font=f_big, fill=(200, 30, 60, 255), anchor='mm')
d.text((cx * K, (ly0 + 102) * K), '일기장', font=f_big, fill=(200, 30, 60, 255), anchor='mm')
d.text((cx * K, (by0 + 220) * K), 'My Thank-You Diary', font=f_sm, fill=(255, 255, 255, 255), anchor='mm')
# 표지 아래 하트 + 십자가
hx, hy = cx - 30, by0 + 262
d.ellipse(P(hx - 16, hy - 12, hx + 2, hy + 6), fill=(255, 230, 120, 255)); d.ellipse(P(hx - 2, hy - 12, hx + 16, hy + 6), fill=(255, 230, 120, 255))
d.polygon(P(hx - 16, hy - 1, hx + 16, hy - 1, hx, hy + 18), fill=(255, 230, 120, 255))
d.rectangle(P(cx + 26, hy - 16, cx + 34, hy + 20), fill=(255, 230, 120, 255)); d.rectangle(P(cx + 16, hy - 6, cx + 44, hy + 2), fill=(255, 230, 120, 255))

# 탁자 위 연필과 작은 쪽지
d.rounded_rectangle(P(880, TABLE_TOP - 34, 990, TABLE_TOP + 2), 6 * K, fill=(255, 252, 240, 255), outline=LINE, width=3 * K)
d.text(P(935, TABLE_TOP - 16), 'Thank You, God!', font=ImageFont.truetype(FONT, 12 * K), fill=(200, 40, 70, 255), anchor='mm')
d.line(P(1000, TABLE_TOP - 4, 1080, TABLE_TOP - 18), fill=LINE, width=16 * K)
d.line(P(1002, TABLE_TOP - 4, 1078, TABLE_TOP - 18), fill=(255, 205, 70, 255), width=10 * K)
d.polygon(P(1000, TABLE_TOP - 10, 1000, TABLE_TOP + 2, 988, TABLE_TOP - 1), fill=(240, 200, 160, 255), outline=LINE)


def star(cx, cy, r):
    pts = []
    for i in range(8):
        ang = np.pi / 4 * i; rr = r if i % 2 == 0 else r * .38
        pts.append(((cx + rr * np.cos(ang)) * K, (cy + rr * np.sin(ang)) * K))
    d.polygon(pts, fill=(255, 214, 80, 255))
for cx_, cy_, r in [(510, 170, 20), (900, 150, 24), (880, 330, 12), (520, 330, 12)]:
    star(cx_, cy_, r)

out = can.resize((W // K, H // K), Image.LANCZOS).convert('RGB')
os.makedirs(SITE + 'assets/lounge', exist_ok=True)
out.save(SITE + 'assets/lounge/diary-hero.webp', quality=86)
out.save(SITE + 'tools/_diary_art/diary-hero_preview.jpg', quality=90)
print('ok')
