# -*- coding: utf-8 -*-
"""감사 일기장 그림 (2026-12-07 윤희쌤: 감사기도·감사 일기장을 예쁜 그림으로 부각)
스토리북 그림체 재료만: 나사렛 집 배경 + 크리스마스 가족 f03(아이) · f12(엄마)
아이는 책상 뒤에 앉아 일기를 써요 (집 안이라 신발이 보이지 않게 책상이 다리를 가려요).
python -X utf8 make_diary_art.py → assets/lounge/diary-hero.webp (1200x620)"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from scipy import ndimage

SITE = 'C:/workspace/yem/site/'
K = 2                                   # 2배로 그려서 줄이기 (선이 부드럽게)
W, H = 1200 * K, 620 * K
LINE = (70, 40, 30, 255)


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


bg = Image.open(SITE + 'assets/xmas/bg/nazareth-house.webp').convert('RGBA')
s = W / bg.width; bg = bg.resize((W, int(bg.height * s)), Image.LANCZOS)
y0 = int((bg.height - H) * .55)
can = bg.crop((0, y0, W, y0 + H))
d = ImageDraw.Draw(can)
FLOOR = 600 * K

# 엄마와 아이 모두 책상 뒤에 있어요 (책상 앞판이 허리 아래를 가려요 → 잘린 다리 · 집 안 신발이 안 보여요)
mom = load('assets/xmas/fam/f12_mom.webp', 450 * K)
can.alpha_composite(mom, (150 * K, 596 * K - mom.height))
kid = load('assets/xmas/fam/f03_girl-small.webp', 430 * K)
can.alpha_composite(kid, (640 * K, 596 * K - kid.height))

# 책상 (윗면 + 앞판, 굵은 갈색 테두리)
top = [(90 * K, 420 * K), (1130 * K, 420 * K), (1170 * K, 470 * K), (50 * K, 470 * K)]
d = ImageDraw.Draw(can)
d.polygon(top, fill=(214, 156, 96, 255), outline=LINE, width=6 * K)
d.rounded_rectangle((50 * K, 466 * K, 1170 * K, 604 * K), 14 * K, fill=(178, 112, 62, 255), outline=LINE, width=6 * K)
for x in (310, 560, 780, 1000):
    d.line((x * K, 486 * K, x * K, 586 * K), fill=(150, 90, 48, 255), width=4 * K)
sh = Image.new('RGBA', (W, H)); ImageDraw.Draw(sh).rectangle((40 * K, 598 * K, 1180 * K, 616 * K), fill=(40, 20, 10, 70))
can.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6 * K)))

# 펼친 감사 일기장 (분홍 표지 + 줄 공책 두 쪽)
d.polygon([(600 * K, 396 * K), (1000 * K, 396 * K), (1036 * K, 462 * K), (566 * K, 462 * K)], fill=(236, 112, 150, 255), outline=LINE, width=5 * K)
d.polygon([(612 * K, 388 * K), (800 * K, 392 * K), (800 * K, 454 * K), (584 * K, 452 * K)], fill=(255, 250, 238, 255), outline=LINE, width=4 * K)
d.polygon([(800 * K, 392 * K), (988 * K, 388 * K), (1016 * K, 452 * K), (800 * K, 454 * K)], fill=(255, 250, 238, 255), outline=LINE, width=4 * K)
for i in range(1, 4):
    yy = 392 + i * 15
    d.line((612 * K - i * 7 * K, yy * K, 792 * K, yy * K), fill=(190, 205, 230, 255), width=2 * K)
    d.line((808 * K, yy * K, 990 * K + i * 7 * K, yy * K), fill=(190, 205, 230, 255), width=2 * K)
f = ImageFont.truetype(SITE + 'assets/font/Cafe24Ssurround.ttf', 22 * K)
d.text((618 * K, 398 * K), 'Thank You,', font=f, fill=(200, 40, 70, 255))
d.text((640 * K, 424 * K), 'God!', font=f, fill=(200, 40, 70, 255))
# 오른쪽 쪽: 작은 하트와 십자가
d.polygon([(880 * K, 416 * K), (870 * K, 404 * K), (880 * K, 398 * K), (890 * K, 404 * K)], fill=(236, 80, 110, 255))
d.ellipse((866 * K, 398 * K, 882 * K, 412 * K), fill=(236, 80, 110, 255)); d.ellipse((878 * K, 398 * K, 894 * K, 412 * K), fill=(236, 80, 110, 255))
d.polygon([(866 * K, 406 * K), (894 * K, 406 * K), (880 * K, 426 * K)], fill=(236, 80, 110, 255))
d.rectangle((936 * K, 400 * K, 942 * K, 432 * K), fill=(214, 168, 60, 255)); d.rectangle((926 * K, 410 * K, 952 * K, 416 * K), fill=(214, 168, 60, 255))
# 연필 (일기장 옆에 놓여 있어요)
d.line((1040 * K, 446 * K, 1120 * K, 432 * K), fill=LINE, width=16 * K)
d.line((1042 * K, 446 * K, 1118 * K, 432 * K), fill=(255, 205, 70, 255), width=10 * K)
d.polygon([(1040 * K, 440 * K), (1040 * K, 452 * K), (1026 * K, 449 * K)], fill=(240, 200, 160, 255), outline=LINE)
# 반짝이 (감사가 반짝)
def star(cx, cy, r, c=(255, 214, 80, 255)):
    pts = []
    for i in range(8):
        ang = np.pi / 4 * i; rr = r if i % 2 == 0 else r * .38
        pts.append((cx + rr * np.cos(ang) * K, cy + rr * np.sin(ang) * K))
    d.polygon(pts, fill=c)
for cx, cy, r in [(560, 360, 18), (1060, 330, 22), (980, 250, 12), (480, 250, 12)]:
    star(cx * K, cy * K, r)

out = can.resize((W // K, H // K), Image.LANCZOS).convert('RGB')
import os; os.makedirs(SITE + 'assets/lounge', exist_ok=True)
out.save(SITE + 'assets/lounge/diary-hero.webp', quality=86)
out.save(SITE + 'tools/_diary_art/diary-hero_preview.jpg', quality=90)
print('ok')
