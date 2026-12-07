"""YEM 특송 Mary, Did You Know? · 가사 26줄 원어민 음성 (edge-tts 무료)
f = 여성 en-US-AvaNeural · m = 남성 en-US-BrianNeural (성탄 드라마와 같은 목소리), 조금 천천히(-12%)
s = 같은 여성 목소리 아주 천천히(-35%) · 따라 하기용 (2026-12-07 윤희쌤)
python -X utf8 tools/make_tuksong_tts.py → assets/tuksong/tts/f1.mp3 ~ m26.mp3"""
import asyncio, pathlib
import edge_tts

OUT = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'tuksong' / 'tts'
V = {'f': 'en-US-AvaNeural', 'm': 'en-US-BrianNeural', 's': 'en-US-AvaNeural'}
RATE = {'f': '-12%', 'm': '-12%', 's': '-35%'}
LINES = [
    'Mary, did you know that your Baby Boy would one day walk on water?',
    'Mary, did you know that your Baby Boy would save our sons and daughters?',
    'Did you know that your Baby Boy has come to make you new?',
    'This child that you delivered will soon deliver you.',
    'Mary, did you know that your Baby Boy will give sight to a blind man?',
    'Mary, did you know that your Baby Boy will calm the storm with His hand?',
    'Did you know that your Baby Boy has walked where angels trod?',
    'When you kiss your little Baby, you have kissed the face of God.',
    'Mary, did you know?', 'Mary, did you know?', 'Mary, did you know?', 'Mary, did you know?',
    'The blind will see.', 'The deaf will hear.', 'The dead will live again.', 'The lamb will lead.',
    'The dumb will speak.', 'The praises of the Lamb!',
    'Mary, did you know that your Baby Boy is Lord of all creation?',
    'Mary, did you know that your Baby Boy is Lord, would one day rule the nation?',
    "Did you know that your Baby Boy is heaven's perfect Lamb?",
    "The sleeping child you're holding is the great I Am.",
    'Mary, did you know?', 'Mary, did you know?', 'Mary, did you know? Oh!', 'Mary, did you know?',
]


async def one(n, text, k):
    await edge_tts.Communicate(text, V[k], rate=RATE[k]).save(str(OUT / f'{k}{n}.mp3'))


KINDS = 'fms'


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    jobs = [one(i + 1, t, k) for i, t in enumerate(LINES) for k in KINDS]
    for i in range(0, len(jobs), 8):
        await asyncio.gather(*jobs[i:i + 8])


if __name__ == '__main__':
    assert len(LINES) == 26
    asyncio.run(main())
    print(len(list(OUT.glob('*.mp3'))), 'files')
