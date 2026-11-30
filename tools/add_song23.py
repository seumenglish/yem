# (2026-11-30 번호 변경: 특송은 #24, #23 = Joy to the World) 크리스마스 특송 Mary, Did You Know? 를 홈페이지 찬양에 넣어요 (12월 성탄 특별곡 3곡 = #21-23)
# 원본: C:/workspace/yem/praise/mary-did-you-know (특송 연습 영상 · 자막 시간표)
#   python -X utf8 tools/add_song23.py   (site 폴더에서, 한 번만)
import json, os, re, subprocess
from PIL import Image, ImageFilter

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = 'C:/workspace/yem/praise/mary-did-you-know'

def t(s):
    h, m, x = s.split(':'); return int(h) * 3600 + int(m) * 60 + float(x)

# 1) 가사 + 줄별 시간 (AR 연습 영상 자막)
pairs, en = [], None
for l in open(f'{SRC}/AR-practice-final-lyrics.ass', encoding='utf-8'):
    if not l.startswith('Dialogue'): continue
    p = l.split(',', 9); txt = re.sub(r'\{[^}]*\}', '', p[9]).strip()
    if p[3] == 'English': en = (t(p[1]), txt)
    else: pairs.append((round(en[0], 2), en[1], txt))
secs = [('Verse 1', 0, 57), ('Verse 2', 57, 112), ('Bridge', 112, 135), ('Verse 3', 135, 175), ('Ending', 175, 999)]
lyrics = [{'label': lab, 'lines': [[e, k] for s, e, k in pairs if a <= s < b]} for lab, a, b in secs]
times = [s for s, _, _ in pairs]

# 2) 음원 (AR 노래 · 홈페이지 형식 m4a)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{SRC}/AR-practice-final-lyrics.mp4', '-vn', '-c:a', 'aac', '-b:a', '128k', f'{SITE}/audio/23.m4a'], check=True)

# 3) 배너 그림 (특송 장면 · 자르지 않고 흐린 배경 위에 통째로)
im = Image.open(f'{SRC}/05-mary-wonders.png').convert('RGB')
W, H = 900, 768
bg = im.resize((int(im.width * H / im.height), H)).crop((0, 0, W, H)).filter(ImageFilter.GaussianBlur(24))
fit = im.copy(); fit.thumbnail((W, H))
bg.paste(fit, ((W - fit.width) // 2, (H - fit.height) // 2))
bg.save(f'{SITE}/assets/banner/song-23.webp', quality=86)

# 4) data.js: 곡 정보 + 성탄 묶음 #21-23
p = f'{SITE}/data.js'; s = open(p, encoding='utf-8').read()
a = "  { id: 'bonus', name: '#21-22 성탄 보너스', tag: '#21-22', songs: [21, 22], color: '#FCA5A5' },"
assert a in s
s = s.replace(a, "  { id: 'bonus', name: '#21-23 성탄 특별곡', tag: '#21-23', songs: [21, 22, 23], color: '#FCA5A5' },")
main = []
seen = set()
for _, e, k in pairs:
    key = e.lower().strip(' .?!')
    if key in seen: continue
    seen.add(key); main.append([e, k])
song = """  {
    no: 23, set: 'bonus', title: 'Mary, Did You Know?', ko: '마리아여 아셨나요', bonus: true, special: true,
    faith: '마리아가 품에 안은 아기가 바로 우리를 구원하실 하나님이세요. YEM의 크리스마스 특송이에요.',
    words: [
      ['walk on water', '물 위를 걷다', '🌊'], ['deliver', '구원하다', '🛟'], ['blind', '앞을 못 보는', '🙈'],
      ['storm', '폭풍', '⛈️'], ['angel', '천사', '👼'], ['lamb', '어린양', '🐑'],
      ['creation', '만물', '🌍'], ['praise', '찬양', '🙌'],
    ],
    lines: [
""" + ''.join(f"      [{json.dumps(e, ensure_ascii=False)}, {json.dumps(k, ensure_ascii=False)}],\n" for e, k in main) + """    ],
  },
];

/* 마치는 찬양 — 주기도문 */"""
b = "  },\n];\n\n/* 마치는 찬양 — 주기도문 */"
assert s.count(b) == 1
s = s.replace(b, "  },\n" + song)
open(p, 'w', encoding='utf-8', newline='\n').write(s)

# 5) lyrics.js · timings.js
p = f'{SITE}/lyrics.js'; s = open(p, encoding='utf-8').read()
assert s.startswith('/*') or 'window.LYRICS = {' in s
s = s.replace('window.LYRICS = {', 'window.LYRICS = {\n "23": ' + json.dumps(lyrics, ensure_ascii=False, indent=1).replace('\n', '\n ') + ',', 1)
open(p, 'w', encoding='utf-8', newline='\n').write(s)
p = f'{SITE}/timings.js'; s = open(p, encoding='utf-8').read()
s = s.replace('window.TIMINGS = {};', 'window.TIMINGS = {\n  23: ' + json.dumps(times) + ', // 특송 Mary, Did You Know? (AR 연습 영상 자막 시간)\n};')
open(p, 'w', encoding='utf-8', newline='\n').write(s)
print('ok', len(pairs), 'lines', len(main), 'unique')
