# 예수님 쇼츠 · 성경 인물 18편: 한 문장 원어민 음성(보통 · 천천히)과 shorts-data.js 를 만들어요
#   실행 (site 폴더): python -X utf8 tools/make_shorts.py
#   그림은 이미 있는 성경 인물 그림(assets/people/img/<id>.webp, 스토리북 그림체)을 그대로 써요.
import asyncio, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'shorts')
VOICE = 'en-US-JennyNeural'

# (id, 묶음, 소리 흉내말, 영어 한 문장, 우리말, 배경색, 떠다니는 그림)
S = [
    ('zacchaeus', 'meet', 'Climb, climb! 🌳', 'Zacchaeus climbed up a tree to see Jesus!', '삭개오는 예수님을 보려고 나무에 올라갔어요!', '#5fae6e', '🌳🍃'),
    ('peter', 'meet', 'Splash! 🐟', 'Peter caught so many fish with Jesus!', '베드로는 예수님 말씀대로 물고기를 아주 많이 잡았어요!', '#3a8fc9', '🐟💧'),
    ('bartimaeus', 'meet', 'Wow! 👀', 'Jesus opened the eyes of Bartimaeus!', '예수님이 바디매오의 눈을 뜨게 하셨어요!', '#e9a35a', '✨☀️'),
    ('lazarus', 'meet', 'Come out! 🌅', 'Jesus said, "Lazarus, come out!"', '예수님이 "나사로야, 나오너라!" 하셨어요.', '#8a6fd0', '🌅✨'),
    ('martha', 'meet', 'Ding-dong! 🏠', 'Martha and Mary welcomed Jesus into their home.', '마르다와 마리아가 예수님을 집에 모셨어요.', '#e07a8a', '🏠💛'),
    ('jairus', 'meet', 'Yawn! 🌞', 'Jesus said, "Little girl, get up!"', '예수님이 "소녀야, 일어나라!" 하셨어요.', '#f0a04b', '🌞💗'),
    ('thomas', 'meet', 'Oh! 😮', 'Thomas saw Jesus and said, "My Lord and my God!"', '도마는 예수님을 보고 "나의 주님, 나의 하나님!" 했어요.', '#5a7bd0', '✨🙌'),
    ('john-baptist', 'meet', 'Splash! 💧', 'John baptized Jesus in the Jordan River.', '요한이 요단강에서 예수님께 세례를 주었어요.', '#3aa6b9', '💧🕊️'),
    ('mary-magdalene', 'meet', 'Hallelujah! 🌸', 'Mary saw Jesus in the garden. He is alive!', '마리아가 동산에서 예수님을 만났어요. 예수님이 살아나셨어요!', '#d86fa0', '🌸🌿'),
    ('jesus', 'meet', 'Come, come! 🧒', 'Jesus said, "Let the little children come to me."', '예수님이 "어린아이들이 내게 오는 것을 허락하라" 하셨어요.', '#e9b949', '💛🧒'),
    ('noah', 'ot', 'Bang, bang! 🔨', 'Noah built a big, big boat for God!', '노아는 하나님 말씀대로 아주 큰 배를 만들었어요!', '#4a90c2', '🔨🌈'),
    ('moses', 'ot', 'Whoosh! 🌊', 'God opened the sea, and Moses walked through!', '하나님이 바다를 가르시고 모세가 그 사이로 걸어갔어요!', '#2f7fb6', '🌊🌊'),
    ('david', 'ot', 'Swing! 🪨', 'David trusted God and won against Goliath!', '다윗은 하나님을 믿고 골리앗을 이겼어요!', '#c9864a', '🪨⭐'),
    ('jonah', 'ot', 'Gulp! 🐳', 'A big fish swallowed Jonah!', '커다란 물고기가 요나를 꿀꺽 삼켰어요!', '#2f6fa8', '🐳💧'),
    ('daniel', 'ot', 'Roar! 🦁', 'God shut the mouths of the lions for Daniel!', '하나님이 사자들의 입을 막아 다니엘을 지켜 주셨어요!', '#c98a3a', '🦁✨'),
    ('esther', 'ot', 'Ta-da! 👑', 'Brave Queen Esther saved her people!', '용감한 에스더 왕비가 백성을 구했어요!', '#9a5fc0', '👑💜'),
    ('ruth', 'ot', 'Swish, swish! 🌾', 'Ruth worked hard in the field, and God blessed her.', '룻은 밭에서 열심히 일했고 하나님이 복을 주셨어요.', '#d9a441', '🌾🌾'),
    ('samuel', 'ot', 'Shh! 🌙', 'God called, "Samuel!" Samuel said, "Speak, Lord!"', '하나님이 "사무엘아!" 부르시자 사무엘이 "말씀하세요!" 했어요.', '#4b4f9e', '🌙⭐'),
]


# "누구게?" 인물 맞히기: (id, 힌트 문장 = I + 동사, 우리말 힌트, 쉬움(유치부도))
Q = [
    ('noah', 'I built a big boat!', '나는 커다란 배를 만들었어요!', True),
    ('moses', 'I walked through the sea!', '나는 바다 사이로 걸어갔어요!', True),
    ('david', 'I played the harp for God!', '나는 하나님께 하프를 연주했어요!', True),
    ('jonah', 'I was inside a big fish!', '나는 큰 물고기 배 속에 있었어요!', True),
    ('daniel', "I prayed, and God shut the lions' mouths!", '나는 기도했고, 하나님이 사자의 입을 막으셨어요!', True),
    ('zacchaeus', 'I climbed a tree to see Jesus!', '나는 예수님을 보려고 나무에 올라갔어요!', True),
    ('peter', 'I was a fisherman!', '나는 물고기 잡는 어부였어요!', True),
    ('mary-mother', 'I am the mother of baby Jesus!', '나는 아기 예수님의 엄마예요!', True),
    ('gabriel', 'I brought good news to Mary!', '나는 마리아에게 기쁜 소식을 전했어요!', True),
    ('esther', 'I was a brave queen!', '나는 용감한 왕비였어요!', False),
    ('ruth', 'I worked hard in the field!', '나는 밭에서 열심히 일했어요!', False),
    ('samuel', 'God called my name at night!', '하나님이 밤에 내 이름을 부르셨어요!', False),
    ('joseph-ot', 'I had a colorful robe!', '나는 알록달록한 옷을 입었어요!', False),
    ('abraham', 'God promised me as many children as the stars!', '하나님이 별처럼 많은 자손을 약속하셨어요!', False),
    ('gideon', 'I won with only three hundred men!', '나는 삼백 명으로 이겼어요!', False),
    ('bartimaeus', 'Jesus opened my eyes!', '예수님이 내 눈을 뜨게 해 주셨어요!', False),
    ('lazarus', 'Jesus called me out of the tomb!', '예수님이 나를 무덤에서 불러내셨어요!', False),
    ('thomas', 'I touched the hands of Jesus!', '나는 예수님의 손을 만져 보았어요!', False),
    ('john-baptist', 'I baptized Jesus in the river!', '나는 강에서 예수님께 세례를 주었어요!', False),
    ('paul', 'I wrote many letters to the churches!', '나는 교회들에 편지를 많이 썼어요!', False),
]


async def tts():
    import edge_tts
    os.makedirs(OUT, exist_ok=True)
    jobs = [(sid, en) for sid, _, _, en, *_ in S] + [(f'q-{qid}', en) for qid, en, *_ in Q]
    for sid, en in jobs:
        for suf, rate in (('', '-5%'), ('-slow', '-30%')):
            dst = os.path.join(OUT, f'{sid}{suf}.mp3')
            if os.path.exists(dst) and os.path.getsize(dst) > 1000:
                continue
            for k in range(4):
                try:
                    await edge_tts.Communicate(en, VOICE, rate=rate).save(dst)
                    if os.path.getsize(dst) > 1000:
                        break
                except Exception:
                    await asyncio.sleep(2 + k * 2)


def data():
    out = [{'kind': 'clip', 'g': g, 'id': sid, 'sfx': sfx, 'en': en, 'ko': ko, 'bg': bg, 'fx': fx,
            'img': f'assets/people/img/{sid}.webp', 'portrait': True,
            'a1': f'assets/shorts/{sid}.mp3', 'a2': f'assets/shorts/{sid}-slow.mp3'} for sid, g, sfx, en, ko, bg, fx in S]
    quiz = [{'id': qid, 'en': en, 'ko': ko, 'easy': easy, 'a': f'assets/shorts/q-{qid}.mp3', 'name': f'assets/people/name/{qid}.mp3'} for qid, en, ko, easy in Q]
    body = ('/* 자동 생성 (tools/make_shorts.py): 예수님 쇼츠 · 성경 인물 편 (예수님을 만난 사람들 · 구약 영웅)\n'
            '   그림 assets/people/img, 음성 assets/shorts (edge-tts 원어민 Jenny: 보통 · 천천히) */\n'
            f'window.SHORTS_EXTRA = {json.dumps(out, ensure_ascii=False, indent=1)};\n'
            f'window.SHORTS_QUIZ_DATA = {json.dumps(quiz, ensure_ascii=False, indent=1)};\n')
    open(os.path.join(ROOT, 'shorts-data.js'), 'w', encoding='utf-8', newline='\n').write(body)


if __name__ == '__main__':
    asyncio.run(tts())
    data()
    print(len(S), 'shorts', sorted(os.listdir(OUT))[:4])
