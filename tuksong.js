/* YEM 특송 · Mary, Did You Know? (#tuksong)
   - 12/25(금) 오전 11시 크리스마스 예배 봉헌송 연습 페이지
   - #tuksong        = 전체보기 (한 페이지에 쭉)
   - #tuksong/go/N   = 계속보기 (한 장씩 넘기기 · 마지막 본 곳을 이 기기에 기억해요)
   - 카톡 공유 주소 /tuksong (tuksong/index.html · 미리보기 이미지 assets/og/tuksong.jpg = AR 영상 제목 화면)
   - 아이들 이름은 넣지 않아요 (누구나 보는 홈페이지). 이름이 들어간 짝꿍 명단은 가족 단톡방에서.
   - 내용 원본: C:/workspace/yem/praise/mary-did-you-know/파트구성.md · 리플릿/build_picturebook.py */
window.TUKSONG = (() => {
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const A = 'assets/tuksong/';
  const YH = (k) => `assets/yunhee/guide/${k}.webp`;
  const KEY = 'yem.tuksong.slide';
  const STAMP = 'yem.tuksong.stamp';
  const C = { solo: '#4E7FD0', team: '#2F5CA8', all: '#D9734E', kids: '#4F9A62', teen: '#7A55A8', lead: '#C2477A', pastor: '#8A5A2B' };
  const ICON = { solo: '🎤', team: '⭐', all: '🙌', kids: '🧒', teen: '🧑', lead: '🌟', pastor: '🙏' };

  // [번호, 구간, 누가 종류, 누가, 한글 발음, 영어, 뜻, 영상 시간(초)]
  const L = [
    ['1', '1절', 'solo', 'S1 짝꿍 듀엣', '메리 디쥬 노우 / 댓 유어 베이비 보이 / 웃 원데이 워컨 워러', 'Mary, did you know that your Baby Boy would one day walk on water?', '마리아여 아셨나요, 당신의 아기가 언젠가 물 위를 걸으리라는 것을', 20.5],
    ['2', '1절', 'solo', 'S1 짝꿍 듀엣', '메리 디쥬 노우 / 댓 유어 베이비 보이 / 웃 세이브 아워 썬즈 앤 도러즈', 'Mary, did you know that your Baby Boy would save our sons and daughters?', '당신의 아기가 우리 아들딸을 구원하시리라는 것을', 29.8],
    ['3', '1절', 'solo', 'S1 넷이 함께', '디쥬 노우 / 댓 유어 베이비 보이 / 해즈 컴 투 메이큐 뉴', 'Did you know that your Baby Boy has come to make you new?', '당신의 아기가 당신을 새롭게 하러 오셨다는 것을', 39.3],
    ['4', '1절', 'solo', 'S1 넷이 함께', '디스 차일드 댓 유 딜리버드 / 윌 순 딜리버 유', 'This child that you delivered will soon deliver you.', '당신이 낳은 이 아기가 곧 당신을 구원하실 거예요', 48.9],
    ['5', '2절', 'solo', 'S2 짝꿍 듀엣', '메리 디쥬 노우 / 댓 유어 베이비 보이 / 윌 기브 싸잇 투 어 블라인드 맨', 'Mary, did you know that your Baby Boy will give sight to a blind man?', '당신의 아기가 앞을 보지 못하는 이의 눈을 뜨게 하시리라는 것을', 57.1],
    ['6', '2절', 'solo', 'Alto 짝꿍 듀엣', '메리 디쥬 노우 / 댓 유어 베이비 보이 / 윌 캄 더 스톰 윗 히즈 핸드', 'Mary, did you know that your Baby Boy will calm the storm with His hand?', '당신의 아기가 그 손으로 폭풍을 잠재우시리라는 것을', 66.4],
    ['7', '2절', 'team', '찬양팀 다 함께', '디쥬 노우 / 댓 유어 베이비 보이 / 해즈 웍트 웨어 에인절스 트롸드', 'Did you know that your Baby Boy has walked where angels trod?', '당신의 아기가 천사들이 밟았던 곳을 걸으셨다는 것을', 75.8],
    ['8', '2절', 'lead', '슈퍼스타 윤희쌤 솔로', '웬 유 키스 유어 리를 베이비 / 유 해브 키스트 더 페이스 오브 갓', 'When you kiss your little Baby you have kissed the face of God?', '작은 아기에게 입맞출 때, 하나님의 얼굴에 입맞추셨다는 것을', 85.1],
    ['9', '반복 ①', 'team', '찬양팀', '메리 디쥬 노우…', 'Mary, did you know…', '마리아여 아셨나요…', 93.8],
    ['10', '반복 ②', 'team', '찬양팀', '메리 디쥬 노우…', 'Mary, did you know…', '마리아여 아셨나요…', 98.3],
    ['11', '반복 ③', 'all', '모두 함께!', '메리 디쥬 노우…', 'Mary, did you know…', '마리아여 아셨나요…', 102.9],
    ['12', '반복 ④', 'all', '모두 함께! (더 크게)', '메리 디쥬 노우…', 'Mary, did you know…', '마리아여 아셨나요…', 108],
    ['13', '브리지', 'kids', '유초등부', '더 블라인드 윌 씨', 'The blind will see', '앞을 보지 못하는 이는 보게 되고', 113],
    ['14', '브리지', 'teen', '중고등부', '더 데프 윌 히어', 'The deaf will hear', '듣지 못하는 이는 듣게 되며', 115.3],
    ['15', '브리지', 'all', '모두', '더 데드 윌 리브 어겐', 'The dead will live again', '죽은 이는 다시 살아나리라', 117.4],
    ['16', '브리지', 'kids', '유초등부', '더 램 윌 리드', 'The lamb will lead', '어린양이 이끄시리라', 122],
    ['17', '브리지', 'teen', '중고등부', '더 덤 윌 스픽', 'The dumb will speak', '말하지 못하는 이는 말하게 되고', 124.3],
    ['18', '브리지', 'all', '모두 크게!', '더 프레이지즈 오브 더 램', 'The praises of The Lamb', '어린양을 향한 찬양을', 126.6],
    ['19', '3절', 'pastor', '문새럴 목사님 솔로', '메리 디쥬 노우 / 댓 유어 베이비 보이 / 이즈 로드 오브 올 크리에이션', 'Mary, did you know that your Baby Boy is Lord of all creation?', '당신의 아기가 온 세상의 주님이시라는 것을', 136.1],
    ['20', '3절', 'solo', 'S2 짝꿍 듀엣', '메리 디쥬 노우 / 댓 유어 베이비 보이 이즈 로드 / 웃 원데이 룰 더 네이션', 'Mary, did you know that your Baby Boy is Lord would one day rule the nation', '주님이신 당신의 아기가 언젠가 그 나라를 다스리시리라는 것을', 145.1],
    ['21', '3절', 'team', '찬양팀 다 함께', '디쥬 노우 / 댓 유어 베이비 보이 / 이즈 헤븐즈 퍼펙트 램', "Did you know that your Baby Boy is heaven's perfect Lamb?", '당신의 아기가 하늘의 흠 없는 어린양이시라는 것을', 154.6],
    ['22', '3절', 'all', '모두 가장 크게!', '더 슬리핑 차일드 유어 홀딩 / 이즈 더 그레잇 아이 엠', "The sleeping child you're holding is the great I am", "당신의 품에 잠든 그 아기가 위대하신 '스스로 있는 자'이심을", 164.3],
    ['23', '끝 ①', 'all', '모두 (부드럽게)', '메리 디쥬 노우?', 'Mary, did you know?', '마리아여 아셨나요?', 175],
    ['24', '끝 ②', 'team', '찬양팀 (더 작게)', '메리 디쥬 노우?', 'Mary, did you know?', '마리아여 아셨나요?', 182],
    ['25', '끝 ③', 'team', '찬양팀 "오~"', '메리 디쥬 노우? 오~', 'Mary, did you know? oh', '마리아여 아셨나요?', 185.3],
    ['26', '끝 ④', 'team', '찬양팀 (아주 작게 · 마지막)', '메리 디쥬 노우?', 'Mary, did you know?', '마리아여 아셨나요?', 193.8],
  ];
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const who = (k, t) => `<span class="tk-who" style="background:${C[k]}">${ICON[k]} ${esc(t)}</span>`;

  /* ---------- 블록들 (전체보기 · 계속보기 공통) ---------- */
  function dday() {
    const t = new Date(); const x = new Date(2026, 11, 25);
    const d = Math.ceil((x - new Date(t.getFullYear(), t.getMonth(), t.getDate())) / 86400000);
    return d > 0 ? `D-${d}` : d === 0 ? 'D-DAY' : 'MERRY!';
  }
  const B = {
    cover: () => `
      <section class="tk-card tk-cover">
        <div class="tk-hero" style="background-image:url(${A}hero.webp)"><span class="tk-dday">${dday()}</span></div>
        <p class="tk-k"><span lang="en">YEM CHRISTMAS SPECIAL SONG</span><i> · </i><span>크리스마스 봉헌송</span></p>
        <h1><span class="tk-nw">Mary,</span> <span class="tk-nw">Did You Know?</span></h1>
        <p class="tk-ko">마리아여 아셨나요? <span>[ 메리 디쥬 노우? ]</span></p>
        <ul class="tk-info">
          <li><i>📅</i><b><span class="tk-nw">12월 25일 (금)</span> <span class="tk-nw">크리스마스 오전 11시 예배</span></b></li>
          <li><i>🎁</i><b>YEM 영어예배부가 <em>봉헌송</em>을 드려요</b><small>유치부부터 어른까지 영어예배부 모두 함께</small></li>
          <li><i>👶</i><b>아기 예수님의 탄생을 축하하는 곡</b><small>Pastor Shairal · 문새럴 목사님이 정해 주신 우리 YEM의 첫 특송</small></li>
        </ul>
        <div class="tk-verse"><small>전주 말씀 · Luke 2:19 (NIV) · 누가복음 2:19</small>
          <p class="en">But Mary treasured up all these things and pondered them in her heart.</p>
          <p>그러나 마리아는 이 모든 말을 마음에 지키어 생각하니라.</p></div>
      </section>`,
    about: () => `
      <section class="tk-card">
        <h2>🎵 어떤 노래예요?</h2>
        <p class="tk-lead">마리아에게 <b>"당신이 품에 안은 이 아기가 누구신지 아셨나요?"</b> 하고 묻는 노래예요.
          작은 아기 예수님이 바로 이런 일을 하실 <b>온 세상의 주님</b>이시라고 노래해요.</p>
        <div class="tk-mini">${[['1', '물 위를 걸으시고'], ['5', '눈을 뜨게 하시고'], ['6', '폭풍을 잠잠하게'], ['19', '온 세상의 주님']].map(([n, t]) =>
          `<figure><img src="${A}v${n}.webp" alt="" loading="lazy"><figcaption>${t}</figcaption></figure>`).join('')}</div>
      </section>`,
    video: () => `
      <section class="tk-card" id="tk-video">
        <h2>🎬 연습 영상</h2>
        <div class="tk-vids one">
          <div class="tk-vid"><p class="tk-vt" style="background:#4E7FD0">🎤 노래 (AR) <small>들으며 따라 불러요 · 노란 글씨(한글 발음)를 보며!</small></p>
            <div class="tk-player"><video id="tk-ar" src="${A}ar.mp4" controls playsinline preload="metadata" poster="${A}poster.webp"></video><button type="button" class="tk-cover-play" aria-label="노래 영상 재생"><img src="${A}poster.webp" alt="YEM 크리스마스 봉헌송 Mary, Did You Know? 마리아여 아셨나요?"><span>▶</span></button></div></div>
        </div>
        <div class="tk-bgplay"><p>🎧 <b>소리만 듣기</b> <small>휴대폰 화면이 꺼져도 계속 들려요</small></p>
          <audio id="tk-au" src="${A}ar.m4a" controls preload="none"></audio></div>
        <div class="tk-screen"><img src="${A}screen.webp" alt="연습 영상 화면 예시" loading="lazy">
          <span style="top:62%;background:#F2B632">① 노란 글씨 = 한글 발음 · 이것만 읽어도 OK!</span>
          <span style="top:77%;background:#fff">② 흰 글씨 = 영어</span>
          <span style="top:89%;background:#CFF3FF">③ 하늘색 = 뜻</span></div>
        <p class="tk-tip">✅ 하루 3번 따라 부르기 · 가사의 <b>▶ 시간</b>을 누르면 영상이 그 줄부터 나와요 · 반주(MR) 영상은 곧 올려요</p>
      </section>`,
    how: () => `
      <section class="tk-card">
        <h2>🎤 어떻게 부를까요?</h2>
        <div class="tk-parts">
          <div style="--c:#4E7FD0"><b>Soprano 1</b><small>높은 소리</small></div>
          <div style="--c:#7A55A8"><b>Soprano 2</b><small>가운데 소리</small></div>
          <div style="--c:#D9734E"><b>Alto</b><small>낮은 소리</small></div>
        </div>
        <p class="tk-lead">찬양팀은 마이크를 들고 <b>3부 화음</b>으로 불러요. 솔로 부분은 혼자 하면 부끄러울까 봐 <b>두 명씩 짝꿍</b>! 짝꿍은 같은 파트예요 💕<br>
          <span class="tk-note">🔒 이름이 들어간 파트 · 짝꿍 명단과 서는 자리는 <b>가족 단톡방</b>에 올린 카드와 리플릿에서 확인해요.</span></p>
        <h3>🙌 우리 모두 부르는 곳</h3>
        <p class="tk-lead">찬양팀이 아니어도 괜찮아요! 유치부부터 어른까지 이 부분은 다 같이 불러요. 어른은 2절부터 "우~" 허밍으로 받쳐 주세요.</p>
        <div class="tk-all">${[11, 13, 14, 15, 16, 17, 18, 22, 23].map((i) => { const x = L[i - 1]; return `<a href="#" class="tk-allrow" data-t="${x[7]}">${who(x[2], x[3])}<span class="tk-ar"><b>${esc(x[5])}</b> <em>[${esc(x[4])}]</em><i>${esc(x[6])}</i></span><small>▶ ${mmss(x[7])}</small></a>`; }).join('')}</div>
        <p class="tk-tip">브리지(▶ 1:53~)는 <b style="color:#4F9A62">유초등부</b> ↔ <b style="color:#7A55A8">중고등부</b>가 한 줄씩 주고받아요!</p>
      </section>`,
    line: (x) => `
      <article class="tk-line" style="--c:${C[x[2]]}">
        <div class="tk-pic" style="background-image:url(${A}v${x[0]}.webp)"><span class="tk-no">#${x[0]}</span><span class="tk-sec">${esc(x[1])}</span></div>
        <div class="tk-tx">${who(x[2], x[3])}
          <p class="tk-pr">${esc(x[4]).split(' / ').map((t) => `<span class="tk-nw">${t}</span>`).join(' / ')}</p><p class="tk-en">${esc(x[5])}</p><p class="tk-mn">${esc(x[6])}</p>
          <div class="tk-acts"><button type="button" class="tk-say" data-n="${x[0]}">🔊 원어민 발음 <small>여자 → 남자 → 천천히 따라 하기</small></button>
          <a href="#" class="tk-time" data-t="${x[7]}">▶ 영상 ${mmss(x[7])}부터 듣기</a></div></div>
      </article>`,
    lyricsAll: () => `
      <section class="tk-card"><h2>📖 가사 전체 · 한 줄에 그림 한 장</h2>
        <p class="tk-lead"><b>① 누가 부르나(색깔 띠)</b> → <b>② 큰 글씨 한글 발음</b> → 영어 · 뜻. 그림은 연습 영상과 같은 장면이에요.</p>
        <div class="tk-legend">${Object.keys(C).map((k) => who(k, { solo: '솔로·듀엣', team: '찬양팀', all: '모두', kids: '유초등부', teen: '중고등부', lead: '윤희쌤', pastor: '목사님' }[k])).join('')}</div>
        ${L.map(B.line).join('')}</section>`,
    sounds: () => `
      <section class="tk-card"><h2>🗣️ 발음 꿀팁 · 받침 소리 읽는 법</h2>
        <ul class="tk-tips">
          <li><b>"did you" = 디쥬</b> 두 단어를 붙여서 한 번에</li>
          <li><b>"walk on" = 워컨 · "make you" = 메이큐</b> 앞 단어 끝소리를 뒷말에 붙여요</li>
          <li><b>"water" = 워러 · "daughters" = 도러즈 · "little" = 리를</b> 가운데 t는 부드러운 "ㄹ"</li>
          <li><b>메리 디쥬 노우 / 댓 유어 베이비 보이</b> 이 두 마디만 외우면 노래의 절반은 끝!</li>
        </ul>
        <h3>⭐ 찬양팀 · 가사 없는 받침 소리</h3>
        <div class="tk-syl">${[['Ooo', '우~', '입술 동그랗게 길게'], ['Hoo', '후~', '숨을 섞어 바람처럼'], ['Ah', '아~', '입 크게, 밝게'], ['Oh', '오~', '조금 오므려 둥글게'],
          ['Doo', '두', '혀끝으로 톡톡'], ['Dum', '둠', '"ㅁ" 콧소리로 끌기'], ['Dah', '다', '짧고 가볍게'], ['Dum ah', '둠 아~', '짧게 치고 열기']].map(([a, b, c]) =>
          `<div><small>${a}</small><b>${b}</b><span>${c}</span></div>`).join('')}</div>
        <p class="tk-tip">받침 소리는 <b>가사보다 작게</b> · "둠 다 두"는 드럼처럼 딱딱, "우 아 오 후"는 바이올린처럼 길게</p>
      </section>`,
    stamp: () => {
      const got = JSON.parse(localStorage.getItem(STAMP) || '{}');
      const W = '월화수목금토일';
      const days = Array.from({ length: 24 }, (_, i) => {
        const d = new Date(2026, 11, i + 1); const sun = d.getDay() === 0;
        return `<button class="tk-day ${sun ? 'sun' : ''} ${got[i + 1] ? 'on' : ''}" data-d="${i + 1}"><b>12/${i + 1}</b><small>${sun ? '주일' : W[(d.getDay() + 6) % 7]}</small><i>${got[i + 1] ? '⭐' : ''}</i></button>`;
      }).join('');
      const n = Object.values(got).filter(Boolean).length;
      return `
      <section class="tk-card" id="tk-stamp"><h2>⭐ 크리스마스까지 연습 도장판</h2>
        <p class="tk-lead">하루 10분 영상 따라 부르기! 연습한 날을 눌러 <b>⭐ 도장</b>을 찍어요. (이 기기에 저장돼요) · 지금 <b class="tk-cnt">${n}</b>개</p>
        <div class="tk-cal">${days}</div>
        <p class="tk-xmas">🎄 <b class="tk-nw">12/25 (금) 오전 11시</b> <span class="tk-nw">크리스마스 예배</span> · <span class="tk-nw">봉헌송 D-DAY!</span></p>
        <img class="tk-yh" src="${YH('yay')}" alt="" loading="lazy">
      </section>`;
    },
  };

  /* ---------- 계속보기: 한 장씩 ---------- */
  const SLIDES = [
    { t: '표지', h: B.cover }, { t: '어떤 노래', h: B.about }, { t: '연습 영상', h: B.video },
    ...L.map((x) => ({ t: `#${x[0]}`, h: () => `<section class="tk-card tk-one">${B.line(x)}</section>` })),
    { t: '발음 꿀팁', h: B.sounds }, { t: '도장판', h: B.stamp },
  ];

  function head(mode, i) {
    const last = Number(localStorage.getItem(KEY) || 0);
    return `
      <div class="tk-top">
        <a class="tk-tab ${mode === 'all' ? 'on' : ''}" href="#tuksong">📜 전체보기</a>
        <a class="tk-tab ${mode === 'go' ? 'on' : ''}" href="#tuksong/go/${mode === 'go' ? i : last}">▶ 계속보기${mode !== 'go' && last > 0 ? ` <small>${esc(SLIDES[last].t)}부터</small>` : ''}</a>
      </div>
      <button type="button" class="tk-share">💬 카톡으로 특송 페이지 보내기</button>`;
  }

  function render(parts) {
    if (parts[1] === 'go') {
      const i = Math.max(0, Math.min(SLIDES.length - 1, Number(parts[2]) || 0));
      localStorage.setItem(KEY, String(i));
      const dots = SLIDES.map((s, k) => `<a href="#tuksong/go/${k}" class="${k === i ? 'on' : k < i ? 'done' : ''}" title="${esc(s.t)}"></a>`).join('');
      return `<div class="tk-root tk-go">${head('go', i)}
        <div class="tk-prog"><span>${i + 1} / ${SLIDES.length} · ${esc(SLIDES[i].t)}</span><div class="tk-dots">${dots}</div></div>
        ${SLIDES[i].h()}
        ${i >= 4 && i < 4 + L.length ? B.video().replace('<section class="tk-card" id="tk-video">', '<section class="tk-card tk-vmini" id="tk-video">') : ''}
        <nav class="tk-nav">
          ${i > 0 ? `<a class="tk-btn ghost" href="#tuksong/go/${i - 1}">◀ 이전</a>` : '<span></span>'}
          ${i < SLIDES.length - 1 ? `<a class="tk-btn" href="#tuksong/go/${i + 1}">다음 ▶ <small>${esc(SLIDES[i + 1].t)}</small></a>` : '<a class="tk-btn" href="#tuksong">📜 전체보기로</a>'}
        </nav></div>`;
    }
    return `<div class="tk-root">${head('all')}
      ${B.cover()}${B.about()}${B.video()}${B.lyricsAll()}${B.sounds()}${B.stamp()}
      <p class="tk-foot">YEM 영어예배부 · 연습하다 궁금한 건 슈퍼스타 윤희쌤에게 물어봐요 🎄</p></div>`;
  }

  function bind(root) {
    root.addEventListener('click', async (e) => {
      const sh = e.target.closest('.tk-share');
      if (sh) {
        const url = 'https://yem-brown.vercel.app/tuksong';
        const text = 'YEM 크리스마스 봉헌송 · Mary, Did You Know? 🎄 12/25(금) 오전 11시 · 연습 영상 · 가사(한글 발음) · 연습 도장판';
        if (navigator.share) { try { await navigator.share({ title: 'YEM 특송 · Mary, Did You Know?', text, url }); return; } catch (x) { if (x && x.name === 'AbortError') return; } }
        try { await navigator.clipboard.writeText(url); } catch (x) { prompt('이 주소를 복사해서 카톡에 붙여 넣어요', url); return; }
        const old = sh.textContent; sh.textContent = '✅ 링크를 복사했어요! 카톡에 붙여 넣어요'; setTimeout(() => { sh.textContent = old; }, 2600);
        return;
      }
      const say = e.target.closest('.tk-say');
      if (say) { speak(say); return; }
      const cp = e.target.closest('.tk-cover-play');
      if (cp) { const v = cp.parentElement.querySelector('video'); cp.remove(); v.play().catch(() => {}); return; }
      const t = e.target.closest('[data-t]');
      if (t) {
        e.preventDefault();
        const v = root.querySelector('#tk-ar');
        if (v) {
          const cov = v.parentElement.querySelector('.tk-cover-play'); if (cov) cov.remove();
          const at = Math.max(0, Number(t.dataset.t) - 0.5);
          const seek = () => { v.currentTime = at; v.play().catch(() => {}); };
          if (v.readyState >= 1) seek(); else { v.addEventListener('loadedmetadata', seek, { once: true }); v.load(); }
          v.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }
      const d = e.target.closest('.tk-day');
      if (d) {
        const got = JSON.parse(localStorage.getItem(STAMP) || '{}');
        got[d.dataset.d] = !got[d.dataset.d];
        localStorage.setItem(STAMP, JSON.stringify(got));
        d.classList.toggle('on', got[d.dataset.d]); d.querySelector('i').textContent = got[d.dataset.d] ? '⭐' : '';
        const c = root.querySelector('.tk-cnt'); if (c) c.textContent = Object.values(got).filter(Boolean).length;
        if (got[d.dataset.d] && window.YEM_HOOKS) window.YEM_HOOKS.sparkle();
      }
    });
    root.querySelectorAll('.tk-player video').forEach((v) => v.addEventListener('play', () => { const c = v.parentElement.querySelector('.tk-cover-play'); if (c) c.remove(); }));
    bgAudio(root);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  /* 원어민 발음: 한 번 누르면 여자 → 남자 → 천천히 여자(따라 하기) 순서로 들려줘요 (assets/tuksong/tts/f{n} · m{n} · s{n}.mp3) */
  let au = null, cur = null;
  function quiet() { if (au) au.pause(); if (cur) { cur.classList.remove('on'); cur.querySelector('small').textContent = '여자 → 남자 → 천천히 따라 하기'; } cur = null; }
  function speak(btn) {
    const again = cur === btn; quiet(); if (again) return;
    document.querySelectorAll('.tk-root video, .tk-root audio').forEach((v) => v.pause());
    au = au || new Audio(); cur = btn; btn.classList.add('on');
    const seq = ['f', 'm', 's']; let k = 0; // s = 천천히 말하는 여자 목소리 (따라 하기)
    const next = () => {
      if (cur !== btn) return;
      if (k >= seq.length) { quiet(); return; }
      const who = seq[k++];
      btn.querySelector('small').textContent = who === 'f' ? '👩 여자 목소리' : who === 'm' ? '👨 남자 목소리' : '🐢 천천히 따라 해요';
      au.onended = () => setTimeout(next, k === 2 ? 700 : 350); au.onerror = quiet;
      au.src = `${A}tts/${who}${btn.dataset.n}.mp3`; au.play().catch(quiet);
    };
    next();
  }

  /* 화면이 꺼지면(잠금화면) 휴대폰은 영상을 멈춰요 → 같은 노래의 소리 파일(ar.m4a)로 이어서 틀고,
     다시 화면을 켜면 그 자리부터 영상으로 돌아와요. 잠금화면에도 노래 제목 · ▶ ❚❚ 버튼이 보여요. */
  let BG = null; // { v, a, handed, pausedAt }
  function mediaInfo() {
    if (!('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: 'Mary, Did You Know?', artist: 'YEM 특송 · 마리아여 아셨나요?', album: 'YEM 영어예배부',
        artwork: [{ src: new URL(A + 'poster.webp', location.href).href, sizes: '1280x720', type: 'image/webp' }] });
      const cur = () => (BG && (BG.handed || !BG.a.paused) ? BG.a : BG && BG.v);
      navigator.mediaSession.setActionHandler('play', () => { const m = cur(); if (m) m.play().catch(() => {}); });
      navigator.mediaSession.setActionHandler('pause', () => { const m = cur(); if (m) m.pause(); });
      navigator.mediaSession.setActionHandler('seekbackward', () => { const m = cur(); if (m) m.currentTime = Math.max(0, m.currentTime - 10); });
      navigator.mediaSession.setActionHandler('seekforward', () => { const m = cur(); if (m) m.currentTime = m.currentTime + 10; });
    } catch (x) { /* 오래된 브라우저는 그냥 넘어가요 */ }
  }
  function playAt(m, t) {
    const go = () => { try { m.currentTime = t; } catch (x) {} };
    if (m.readyState >= 1) go(); else m.addEventListener('loadedmetadata', go, { once: true });
    return m.play();
  }
  function bgAudio(root) {
    const v = root.querySelector('#tk-ar'), a = root.querySelector('#tk-au');
    if (!v || !a) { BG = null; return; }
    BG = { v, a, handed: false, pausedAt: 0, primed: false };
    const me = BG;
    v.addEventListener('play', () => {
      if (!a.paused) a.pause();
      mediaInfo();
      // 처음 누를 때 소리 파일도 미리 깨워 둬요 (화면이 꺼질 때 바로 이어 틀 수 있게)
      if (!me.primed) { me.primed = true; a.preload = 'auto'; a.muted = true; a.play().then(() => { a.pause(); a.muted = false; }).catch(() => { a.muted = false; }); }
    });
    v.addEventListener('pause', () => { me.pausedAt = Date.now(); });
    a.addEventListener('play', () => { if (!a.muted) { if (!v.paused) v.pause(); mediaInfo(); } });
  }
  document.addEventListener('visibilitychange', () => {
    const b = BG; if (!b || !document.body.contains(b.v)) return;
    if (document.visibilityState === 'hidden') {
      const was = !b.v.paused || (Date.now() - b.pausedAt < 700 && b.pausedAt > 0);
      if (was && !b.v.ended && b.a.paused) { const t = b.v.currentTime; b.v.pause(); b.handed = true; b.a.muted = false; playAt(b.a, t).catch(() => { b.handed = false; }); }
    } else if (b.handed) {
      b.handed = false;
      const t = b.a.currentTime, on = !b.a.paused && !b.a.ended; b.a.pause();
      if (on) playAt(b.v, t).catch(() => {}); else { try { b.v.currentTime = t; } catch (x) {} }
    }
  });

  function stop() { quiet(); document.querySelectorAll('.tk-root video, .tk-root audio').forEach((v) => v.pause()); if (BG) BG.handed = false; }

  return { render, bind, stop, slides: () => SLIDES.length };
})();
