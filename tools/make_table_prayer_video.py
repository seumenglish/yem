# -*- coding: utf-8 -*-
"""크리스마스 식사기도 「따라 하기 + 챈트」 음원에 맞춘 영상 (영어 + 한글 해석, 2026-12-01)
먼저 tools/make_table_prayer.py 를 돌려서 prayer-full.mp3 와 table_prayer_timeline.json 을 만들어요.
  python -X utf8 tools/make_table_prayer_video.py   (site 폴더에서)
→ assets/xmas/video/prayer-chant.mp4 (1080x1350 세로 4:5) + prayer-chant.jpg (첫 화면)
그림: 크리스마스 소책자 그림 (자르지 않고 정사각형 통째로)
"""
import json, os, subprocess
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GR = 'C:/workspace/yem/christmas/소책자/그림/'
FONT = os.path.join(SITE, 'assets/font/Cafe24Ssurround.ttf')
OUTD = os.path.join(SITE, 'assets/xmas/video'); os.makedirs(OUTD, exist_ok=True)
W, H, FPS = 1080, 1350, 24
PIC = (220, 30, 640)            # 그림 자리 (x, y, 한 변) · 정사각형 통째로
CAP_Y = 760                     # 자막 시작
BG, INK, RED, GOLD, GREEN, SOFT = (255, 248, 236), (43, 38, 64), (200, 70, 60), (242, 183, 5), (46, 125, 80), (138, 122, 106)

TL = json.load(open(os.path.join(SITE, 'tools/table_prayer_timeline.json'), encoding='utf-8'))
SEGS, DUR = TL['segs'], TL['dur']

_f = {}
def F(n):
    if n not in _f: _f[n] = ImageFont.truetype(FONT, n)
    return _f[n]

_img = {}
def pic(name):
    if name not in _img:
        im = Image.open(GR + name).convert('RGB').resize((PIC[2], PIC[2]), Image.LANCZOS)
        m = Image.new('L', im.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, *im.size], 48, fill=255)
        _img[name] = (im, m)
    return _img[name]

# 장면마다 그림 (이야기 흐름대로)
STORY_PIC = ['B2-14.png', 'B2-14.png', 'B2-11.png', 'B2-13.png', 'B2-13.png']
def scene(seg, idx):
    k = seg['kind']
    if k in ('signal', 'title', 'signal_end', 'trans'): return 'B2-13.png'
    if k == 'story': return STORY_PIC[min(idx.get('story', 0), len(STORY_PIC) - 1)]
    if k in ('pray', 'say', 'ding', 'yourturn', 'turnintro'): return 'B2-13.png' if idx.get('line', 0) % 2 == 0 else 'B2-14.png'
    if k == 'praise': return 'B3-09.png'
    if k in ('chant', 'chantintro', 'chantbeat'): return 'B3-10.png'
    if k == 'bless': return 'B2-14.png'
    return 'B2-13.png'

def wrap(d, text, font, maxw):
    words, lines, cur = text.split(), [], ''
    for w in words:
        t = (cur + ' ' + w).strip()
        if d.textlength(t, font=font) <= maxw: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    # 둘째 줄이 너무 짧으면 고르게 다시 나누기
    if len(lines) == 2 and len(lines[1]) < len(lines[0]) * 0.45:
        ws = text.split(); best = None
        for i in range(1, len(ws)):
            a, b = ' '.join(ws[:i]), ' '.join(ws[i:])
            if d.textlength(a, font=font) <= maxw and d.textlength(b, font=font) <= maxw:
                diff = abs(len(a) - len(b))
                if best is None or diff < best[0]: best = (diff, [a, b])
        if best: lines = best[1]
    return lines

def pill(d, cx, y, text, fill, color, size=40):
    f = F(size); w = d.textlength(text, font=f) + 56
    d.rounded_rectangle([cx - w / 2, y, cx + w / 2, y + size + 26], (size + 26) // 2, fill=fill)
    d.text((cx, y + (size + 26) / 2), text, font=f, fill=color, anchor='mm')

def caption(d, en, ko, en_size=80, ko_size=50, y=CAP_Y + 70, en_color=INK, scale=1.0):
    # 영어는 두 줄 안에 들어가게 글자 크기를 줄여요 (긴 문장은 세 줄까지)
    while True:
        fe = F(int(en_size * scale)); ls = wrap(d, en, fe, W - 130)
        if len(ls) <= 2 or en_size <= 60: break
        en_size -= 4
    fk = F(ko_size)
    for i, l in enumerate(ls):
        d.text((W / 2, y + i * (en_size * scale + 12)), l, font=fe, fill=en_color, anchor='mt')
    yk = y + len(ls) * (en_size * scale + 12) + 10
    if ko:
        for i, l in enumerate(wrap(d, ko, fk, W - 140)):
            d.text((W / 2, yk + i * (ko_size + 10)), l, font=fk, fill=SOFT, anchor='mt')

def dots(d, n, cur, y):
    x0 = W / 2 - (n - 1) * 22
    for i in range(n):
        r = 9 if i == cur else 7
        d.ellipse([x0 + i * 44 - r, y - r, x0 + i * 44 + r, y + r], fill=GOLD if i <= cur else (230, 220, 200))

def star(d, cx, cy, r, fill):
    pts = []
    for i in range(10):
        a = -np.pi / 2 + i * np.pi / 5; rr = r if i % 2 == 0 else r * 0.45
        pts.append((cx + rr * np.cos(a), cy + rr * np.sin(a)))
    d.polygon(pts, fill=fill)

# 시간 → (현재 조각, 장면 번호들)
def state(t):
    cur, idx, line = None, {'story': -1, 'line': 0}, -1
    for s in SEGS:
        if s['t'] > t: break
        if s['kind'] == 'chantbeat': continue
        cur = s
        if s['kind'] == 'story': idx['story'] += 1
        if s['kind'] in ('pray', 'say'): line = [x['en'] for x in SEGS if x['kind'] == 'pray'].index(s['en'])
    idx['line'] = max(line, 0)
    return cur, idx, line

PRAY_EN = [x['en'] for x in SEGS if x['kind'] == 'pray']
BEAT = 60 / 88
CHANT0 = next(x['t'] for x in SEGS if x['kind'] == 'chantbeat')

def frame(t):
    s, idx, line = state(t)
    im = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(im)
    # 그림 (바뀔 때 0.4초 부드럽게)
    name = scene(s, idx) if s else 'B2-13.png'
    p, m = pic(name)
    prev_t = max(0, (s['t'] if s else 0) - 0.01)
    ps, pidx, _ = state(prev_t)
    pname = scene(ps, pidx) if ps else name
    a = min(1, (t - (s['t'] if s else 0)) / 0.4) if pname != name else 1
    if a < 1:
        q, _ = pic(pname); p = Image.blend(q, p, a)
    # 그림 그림자 + 흰 테두리
    sh = Image.new('L', (W, H), 0); ImageDraw.Draw(sh).rounded_rectangle([PIC[0], PIC[1] + 10, PIC[0] + PIC[2], PIC[1] + PIC[2] + 10], 48, fill=70)
    im.paste((120, 90, 60), (0, 0), sh.filter(ImageFilter.GaussianBlur(14)))
    d.rounded_rectangle([PIC[0] - 8, PIC[1] - 8, PIC[0] + PIC[2] + 8, PIC[1] + PIC[2] + 8], 54, fill='white')
    im.paste(p, (PIC[0], PIC[1]), m)
    d = ImageDraw.Draw(im)
    k = s['kind'] if s else 'signal'
    dt = t - (s['t'] if s else 0)
    # 왼쪽 위 YEM 표시
    pill(d, 330, 50, 'YEM Christmas', (26, 21, 48), (255, 217, 138), 26)
    if k in ('signal', 'title', 'signal_end'):
        d.rounded_rectangle([60, CAP_Y - 40, W - 60, H - 30], 40, fill='white')
        d.text((W / 2, CAP_Y + 60), 'Christmas Table Prayer', font=F(72), fill=RED, anchor='mt')
        d.text((W / 2, CAP_Y + 190), '크리스마스 식사기도 · 영어로 기도해요', font=F(54), fill=INK, anchor='mt')
        d.text((W / 2, CAP_Y + 290), 'Younglak Church English Ministry · YEM', font=F(34), fill=SOFT, anchor='mt')
        for i, (x, y) in enumerate([(130, 640), (950, 650), (960, 90)]):
            star(d, x, y, 26 + 8 * np.sin(t * 4 + i), GOLD)
        return im
    if k == 'trans':
        d.rounded_rectangle([60, CAP_Y - 40, W - 60, H - 30], 40, fill='white')
        d.text((W / 2, CAP_Y + 110), "Now it's your turn!", font=F(90), fill=GREEN, anchor='mt')
        d.text((W / 2, CAP_Y + 250), '이제 내 차례예요!', font=F(60), fill=INK, anchor='mt')
        fl = max(0, 1 - dt / 0.8)
        if fl: im = Image.blend(im, Image.new('RGB', (W, H), 'white'), fl * 0.8)
        return im
    d.rounded_rectangle([40, CAP_Y - 40, W - 40, H - 24], 40, fill='white')
    if k in ('story', 'turnintro', 'chantintro', 'bless'):
        tag = {'story': ('STORY · 이야기', (255, 236, 200), (150, 90, 20)), 'turnintro': ('YOUR TURN · 내 차례', (220, 245, 228), GREEN),
               'chantintro': ("LET'S SING · 노래해요", (255, 228, 236), RED), 'bless': ('BLESSING · 축복', (255, 244, 200), (150, 90, 20))}[k]
        pill(d, W / 2, CAP_Y - 74, *tag)
        caption(d, s['en'], s['ko'], 70 if len(s['en']) > 45 else 80)
    elif k == 'pray':
        pill(d, W / 2, CAP_Y - 74, 'LISTEN · 먼저 들어요', (255, 236, 200), (150, 90, 20))
        caption(d, s['en'], s['ko'], 92, 54, en_color=RED)
        dots(d, len(PRAY_EN), line, H - 60)
    elif k in ('say', 'ding', 'yourturn'):
        mine = k == 'yourturn'
        pill(d, W / 2, CAP_Y - 74, 'YOUR TURN! · 따라 말해요' if mine else 'LISTEN · 잘 듣고', (220, 245, 228) if mine else (255, 236, 200), GREEN if mine else (150, 90, 20))
        caption(d, s['en'], s['ko'], 92, 54, en_color=GREEN if mine else RED, scale=1 + (0.04 * np.sin(dt * 6) if mine else 0))
        if mine:   # 남은 시간 막대
            r = max(0, 1 - dt / s['d']); x0, x1 = 160, W - 160
            d.rounded_rectangle([x0, H - 74, x1, H - 56], 9, fill=(230, 240, 232))
            d.rounded_rectangle([x0, H - 74, x0 + (x1 - x0) * r, H - 56], 9, fill=GREEN)
        else: dots(d, len(PRAY_EN), line, H - 60)
    elif k == 'praise':
        sc = 1 + 0.25 * max(0, 1 - dt / 0.35)
        d.text((W / 2, CAP_Y + 70), s['en'], font=F(int(120 * sc)), fill=GOLD, anchor='mt', stroke_width=3, stroke_fill=(150, 90, 20))
        d.text((W / 2, CAP_Y + 230), s['ko'], font=F(58), fill=INK, anchor='mt')
        for i in range(6):
            a2 = i * np.pi / 3 + t; rr = 150 + 30 * dt
            star(d, W / 2 + 420 * np.cos(a2), CAP_Y + 170 + 110 * np.sin(a2), 26, GOLD)
    elif k == 'chant':
        pill(d, W / 2, CAP_Y - 74, "LET'S SING · 88 BPM", (255, 228, 236), RED)
        b = (t - CHANT0) / BEAT; ph = b - np.floor(b)
        caption(d, s['en'], s['ko'], 108, 58, en_color=RED, scale=1 + 0.08 * max(0, 1 - ph * 3))
        bi = int(np.floor(b)) % 4
        for i in range(4):   # 박자 점 4개
            x = W / 2 + (i - 1.5) * 70
            r = 16 if i == bi else 10
            d.ellipse([x - r, H - 60 - r, x + r, H - 60 + r], fill=RED if i == bi else (240, 210, 215))
    return im

def main():
    audio = os.path.join(SITE, 'assets/xmas/audio/prayer-full.mp3')
    out = os.path.join(OUTD, 'prayer-chant.mp4')
    n = int(DUR * FPS) + 1
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-i', audio, '-c:v', 'libx264', '-preset', 'medium', '-crf', '26', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k',
           '-shortest', '-movflags', '+faststart', out]
    pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for i in range(n):
        f = frame(i / FPS)
        if i == int(5 * FPS): f.save(os.path.join(OUTD, 'prayer-chant.jpg'), quality=85)
        pr.stdin.write(f.tobytes())
    pr.stdin.close(); pr.wait()
    print('ok', out, os.path.getsize(out) // 1024, 'KB')

if __name__ == '__main__':
    import sys
    if len(sys.argv) > 1:   # 미리 보기: 초를 주면 그 장면만 jpg로
        for x in sys.argv[1:]: frame(float(x)).save(os.path.join(OUTD, f'_preview_{x}.jpg'), quality=85)
    else: main()
