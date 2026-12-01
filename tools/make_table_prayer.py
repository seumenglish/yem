# -*- coding: utf-8 -*-
"""크리스마스 테이블매트 기도문 · 원어민 음원 (edge-tts 미국 원어민 목소리, 2026-12-01)
YEM 음원 틀 (바이블 파닉스 드라마와 같은 순서):
  [YEM 시그널 4초 · 솔-미 실로폰] → "Christmas Table Prayer!" (신나게)
  → [분위기 소리: 겨울밤 방울 소리] + 배경음악 작게
  → 이야기 + 기도문 (천천히, 문장 사이 1~1.5초)
  → [장면 전환 음악 3초]
  → 따라 하기: 한 줄 → 띵 → 아이 차례(쉼) → 반짝 + "Wonderful!"
  → 챈트 (88 BPM 비트) "Thank You, God!"
  → 축복 한 줄 (천천히, 다정하게)
  [YEM 시그널로 끝 · 4초]
만드는 것 (site/assets/xmas/audio/):
  prayer-full.mp3  위 순서 전체 (약 2분 30초)
  prayer-read.mp3  기도문만 한 번 (천천히)
  line-1.mp3 ~ line-6.mp3  한 줄씩
python -X utf8 tools/make_table_prayer.py   (site 폴더에서)
"""
import asyncio, hashlib, os, subprocess, wave
import numpy as np
import edge_tts

SITE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(SITE, 'assets', 'xmas', 'audio'); os.makedirs(OUT, exist_ok=True)
TMP = os.path.join(os.environ.get('TEMP', '.'), 'yem_prayer_tts'); os.makedirs(TMP, exist_ok=True)
SFX_DIR = r'C:\workspace\yem\바이블그래머\강의\sounds'
SR = 24000

PRAYER = [
    'Dear God,',
    'Thank You for sending baby Jesus.',
    'Thank You for this food and my family.',
    'Help me share Your love with my friends.',
    'Happy birthday, Jesus!',
    "In Jesus' name I pray. Amen!",
]

CAST = {  # (목소리, 빠르기, 높이)
    'NARR':      ('en-US-AvaNeural', '-6%', '+4Hz'),
    'NARR_WOW':  ('en-US-AvaNeural', '+4%', '+20Hz'),
    'NARR_SLOW': ('en-US-AvaNeural', '-18%', '-2Hz'),
    'PRAY':      ('en-US-AvaNeural', '-20%', '+0Hz'),   # 기도문: 또박또박 천천히
}
CHORUS = [('en-US-AnaNeural', '+4%', '+0Hz', 0.0), ('en-US-AnaNeural', '+10%', '+28Hz', 0.035), ('en-US-AnaNeural', '+0%', '-22Hz', 0.06)]
PRAISE = ['Wonderful!', 'Great job!', 'Wonderful!', 'Beautiful!', 'Wonderful!', 'Amen! Wonderful!']


def read_wav(p):
    with wave.open(p) as w:
        a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
        if w.getnchannels() == 2: a = a.reshape(-1, 2).mean(1)
        return a


def to_wav(src, dst, filt=None):
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', src, '-ac', '1', '-ar', str(SR)]
    if filt: cmd += ['-af', filt]
    subprocess.run(cmd + [dst], check=True)


async def say(voice, rate, pitch, text):
    key = hashlib.md5(f'{voice}{rate}{pitch}{text}'.encode()).hexdigest()[:12]
    mp3, wav = os.path.join(TMP, key + '.mp3'), os.path.join(TMP, key + '.wav')
    if not os.path.exists(wav):
        await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(mp3)
        to_wav(mp3, wav)
    return read_wav(wav)


def trim(x, thr=0.01, pad=0.06):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx): return x
    p = int(pad * SR); return x[max(0, idx[0] - p): idx[-1] + p]


def level(x, target=0.07):
    x = trim(x); m = np.abs(x) > 0.01
    r = np.sqrt((x[m] ** 2).mean()) if m.any() else 1
    return x / max(r, 1e-6) * target


async def voice(who, text):
    if who == 'KIDS':
        parts = await asyncio.gather(*[say(v, r, p, text) for v, r, p, _ in CHORUS])
        n = max(len(x) + int(d * SR) for x, (_, _, _, d) in zip(parts, CHORUS))
        mix = np.zeros(n, np.float32)
        for x, (_, _, _, d) in zip(parts, CHORUS): o = int(d * SR); mix[o:o + len(x)] += x * 0.55
        return level(mix)
    v, r, p = CAST[who]
    return level(await say(v, r, p, text))


def sfx(name, vol=0.7):
    wav = os.path.join(TMP, 'sfx_' + name)
    if not os.path.exists(wav): to_wav(os.path.join(SFX_DIR, name), wav)
    return read_wav(wav) * vol


def gap(s): return np.zeros(int(s * SR), np.float32)


def xylo(freq, dur=0.9, vol=0.22):
    """실로폰 한 음 (기본음 + 맑은 배음, 빠르게 사라짐)"""
    t = np.arange(int(dur * SR)) / SR
    x = np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 3.9 * t) * np.exp(-t * 18) + 0.15 * np.sin(2 * np.pi * freq * 9.2 * t) * np.exp(-t * 40)
    x *= np.exp(-t * 4.2); x[:60] *= np.linspace(0, 1, 60)
    return (x * vol).astype(np.float32)


def signal():
    """YEM 시그널 4초: 솔-미 · 솔-미 (두 번째는 한 옥타브 위 반짝)"""
    G5, E5 = 783.99, 659.25
    out = np.zeros(int(4.0 * SR), np.float32)
    for t0, f, v in [(0.0, G5, .24), (0.45, E5, .24), (1.3, G5, .2), (1.75, E5, .2), (2.5, G5 * 2, .12), (2.65, E5 * 2, .1)]:
        n = xylo(f, 1.4, v); o = int(t0 * SR); out[o:o + len(n)] += n[:len(out) - o]
    return out


def bells(dur):
    """겨울밤 분위기: 작은 방울이 가끔 딸랑 (아주 작게)"""
    rng = np.random.default_rng(7)
    out = np.zeros(int(dur * SR), np.float32)
    t = 0.3
    while t < dur - 1:
        f = rng.choice([1567.98, 1760.0, 2093.0, 2349.3])
        n = xylo(f, 0.8, 0.025); o = int(t * SR); out[o:o + len(n)] += n[:len(out) - o]
        t += rng.uniform(0.35, 1.4)
    return out


def bed(n, vol=0.08):
    b = sfx('beat_loop_92.wav', 1) * vol
    b = np.tile(b, n // len(b) + 1)[:n]
    f = int(1.5 * SR); b[:f] *= np.linspace(0, 1, f); b[-f:] *= np.linspace(1, 0, f)
    return b


def beat88(sec):
    """88 BPM 비트 (92 BPM 고리를 늦춰서)"""
    p = os.path.join(TMP, 'beat88.wav')
    if not os.path.exists(p):
        to_wav(os.path.join(SFX_DIR, 'beat_loop_92.wav'), p, 'atempo=0.9565')
    b = read_wav(p)
    return np.tile(b, int(sec * SR) // len(b) + 1)[:int(sec * SR)]


def cat(parts, space=0.22):
    out = []
    for p in parts: out += [p, gap(space)]
    return np.concatenate(out)


def save(x, name):
    x = x / max(1e-6, np.abs(x).max()) * 0.92
    wav = os.path.join(TMP, name + '.wav')
    with wave.open(wav, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())
    mp3 = os.path.join(OUT, name + '.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-b:a', '96k', mp3], check=True)
    print(f'{name}: {len(x) / SR:.1f}s')


async def main():
    lines = [await voice('PRAY', t) for t in PRAYER]
    # 한 줄씩 · 기도문만
    for i, x in enumerate(lines, 1): save(np.concatenate([gap(0.15), x, gap(0.25)]), f'line-{i}')
    save(cat([gap(0.3)] + [np.concatenate([x, gap(1.1)]) for x in lines]), 'prayer-read')

    # 영상용 시간표: 조각마다 (시작초, 길이, 종류, 영어, 한글)
    KO = ['사랑의 하나님,', '아기 예수님을 보내 주셔서 감사해요.', '이 음식과 우리 가족을 주셔서 감사해요.', '친구들에게 주님의 사랑을 나누게 도와주세요.', '예수님, 생일 축하해요!', '예수님의 이름으로 기도해요. 아멘!']
    T = {'segs': [], 'pos': 0, 'buf': []}
    def add(x, kind='', en='', ko='', space=0.22):
        T['segs'].append({'t': round(T['pos'] / SR, 3), 'd': round(len(x) / SR, 3), 'kind': kind, 'en': en, 'ko': ko})
        T['buf'].append(x); T['pos'] += len(x)
        if space: T['buf'].append(gap(space)); T['pos'] += int(space * SR)
    async def nar(who, en, ko, kind='narr', space=0.22): add(await voice(who, en), kind, en, ko, space)

    # 1) 시그널 + 제목
    add(signal(), 'signal')
    await nar('NARR_WOW', "Christmas Table Prayer! Let's pray in English!", '크리스마스 식사기도! 영어로 기도해요!', 'title')
    add(gap(0.3), '', space=0)
    # 2) 이야기 + 기도문 (방울 소리 + 배경음악 작게)
    s0 = T['pos']
    for en, ko in [('Ding-dong! Dinner is ready.', '딩동! 저녁 식사 준비 끝!'),
                   ('The table is set, and the Christmas mat is ready.', '식탁도 차리고, 크리스마스 매트도 깔았어요.'),
                   ('Long ago, baby Jesus was born in Bethlehem. He is the best gift from God!', '오래전, 아기 예수님이 베들레헴에서 태어나셨어요. 하나님이 주신 가장 좋은 선물이에요!'),
                   ("So before we eat, let's fold our hands and say thank you.", '그래서 밥 먹기 전에, 두 손 모아 감사 기도를 해요.')]:
        await nar('NARR_SLOW' if 'Long' in en or 'So before' in en else 'NARR', en, ko, 'story', 0.9)
    await nar('NARR', 'Listen first.', '먼저 들어 봐요.', 'story', 0.9)
    add(gap(0.6), '', space=0)
    for i, x in enumerate(lines): add(np.concatenate([x, gap(1.2)]), 'pray', PRAYER[i], KO[i], 0.9)
    # 방울 소리 + 배경음악을 이야기 구간에 깔기
    story = np.concatenate(T['buf']); a = s0; b = T['pos']
    n = b - a; story[a:b] += bells(n / SR)[:n] + bed(n)
    T['buf'] = [story]
    # 3) 장면 전환 3초
    trans = np.concatenate([sfx('sparkle.wav'), sfx('whoosh.wav', 0.5)])[:int(3 * SR)]
    add(np.concatenate([trans, gap(max(0, 3 - len(trans) / SR))]), 'trans')
    # 4) 따라 하기
    await nar('NARR_WOW', "Now it's your turn! Say it after me.", '이제 내 차례! 따라 말해 봐요.', 'turnintro', 0.3)
    for i, x in enumerate(lines):
        wait = max(2.5, len(x) / SR * 1.25 + 0.6)
        add(x, 'say', PRAYER[i], KO[i], 0.3)
        add(sfx('ding.wav', 0.5), 'ding', PRAYER[i], KO[i], 0.3)
        add(gap(wait), 'yourturn', PRAYER[i], KO[i], 0.3)
        add(sfx('sparkle.wav', 0.45), 'praise', PRAISE[i], '참 잘했어요!', 0.3)
        add(await voice('NARR_WOW', PRAISE[i]), 'praise', PRAISE[i], '참 잘했어요!', 0.3)
    add(gap(0.4), '', space=0)
    # 5) 챈트 88 BPM
    bar = 4 * 60 / 88
    chant_lines = [('Thank You, God!', '고마워요, 하나님!'), ('For baby Jesus!', '아기 예수님을 주셔서!'), ('Thank You, God!', '고마워요, 하나님!'),
                   ('For my food and my family!', '음식과 우리 가족을 주셔서!'), ('Happy birthday,', '생일 축하해요,'), ('Jesus! Amen!', '예수님! 아멘!')]
    await nar('NARR', "Let's sing it! Thank You, God!", '노래로 불러요! 고마워요, 하나님!', 'chantintro')
    n_bars = len(chant_lines) + 2
    beat = beat88(n_bars * bar + 1.0) * 0.55
    chant = np.zeros(len(beat), np.float32)
    c0 = T['pos'] / SR
    for k, (en, ko) in enumerate(chant_lines):
        x = await voice('KIDS', en); o = int((k + 1) * bar * SR)
        chant[o:o + len(x)] += x[:len(chant) - o]
        T['segs'].append({'t': round(c0 + (k + 1) * bar, 3), 'd': round(bar, 3), 'kind': 'chant', 'en': en, 'ko': ko, 'bpm': 88})
    f = int(1.0 * SR); beat[-f:] *= np.linspace(1, 0, f)
    T['segs'].append({'t': round(c0, 3), 'd': round(bar, 3), 'kind': 'chantbeat', 'en': '', 'ko': '', 'bpm': 88})
    add(chant + beat, '', space=0.22)
    # 6) 축복 + 시그널
    add(gap(0.4), '', space=0)
    await nar('NARR_SLOW', 'Merry Christmas! God loves you, and Jesus is with you, every day.', '메리 크리스마스! 하나님이 너를 사랑하시고, 예수님이 날마다 함께하셔요.', 'bless')
    add(gap(0.6), '', space=0)
    add(signal(), 'signal_end')

    full = np.concatenate(T['buf'])
    save(full, 'prayer-full')
    import json
    segs = sorted([x for x in T['segs'] if x['kind']], key=lambda x: x['t'])
    json.dump({'dur': round(len(full) / SR, 3), 'segs': segs}, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'table_prayer_timeline.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    asyncio.run(main())
