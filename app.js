/* 영어예배부 찬양 학습 — 앱 로직
   해시 라우팅 · 4주차 단계 · 연령 단계 · 캐릭터 팝업 · 학생 프로필/출석표 · 음원 재생 · 가사 하이라이트 */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const norm = (s) => String(s).toLowerCase().replace(/[^a-z]/g, '');
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const fmt = (t) => (t == null || isNaN(t) ? '--:--' : `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`);
const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>';
  const PAUSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="4.5" width="4.5" height="15" rx="1"/><rect x="13.5" y="4.5" width="4.5" height="15" rx="1"/></svg>';
  // 'p:<인물 id>' = 성경 인물 캐릭터 그림, 그 밖에는 예전 동물 캐릭터 (예전에 고른 친구도 그대로 보여요)
  // 옛 동물 캐릭터 이름(예전에 고른 아바타)도 스토리북 그림체 성경 인물로 보여 줘요 (2026-11-29)
  const OLD_ART = { bear: 'david', 'bunny-piano': 'miriam', 'dog-harp': 'david', 'cat-flute': 'miriam', giraffe: 'noah', 'squirrel-sing': 'samuel', snowman: 'daniel', 'pink-photo': 'mary-mother',
    'bear-concert': 'david', 'bunny-concert': 'mary-mother', dog: 'peter', cat: 'ruth', 'cat-winter': 'samuel', 'bunny-winter': 'ruth', 'squirrel-winter': 'samuel', 'dog-concert': 'peter', 'cat-concert': 'miriam', 'bunny-play': 'miriam', 'bunny-squirrel': 'ruth' };
  const art = (name) => `assets/people/img/${String(name).startsWith('p:') ? String(name).slice(2) : (OLD_ART[name] || 'david')}.webp`;
  const audioOf = (no) => `audio/${String(no).padStart(2, '0')}.m4a`;

  /* 캐릭터: 팝업 · 아바타 후보 */
  const AV = {
    "bear": "믿음의 용사 곰", "bunny-piano": "찬양 반주자 토끼", "dog-harp": "섬기는 강아지", "cat-flute": "기쁨의 고양이",
    "giraffe": "비전 기린", "squirrel-sing": "성실한 다람쥐", "snowman": "정직한 눈사람", "pink-photo": "찬양 리더 윤희쌤",
    "bear-concert": "콘서트 곰", "bunny-concert": "콘서트 토끼", "dog": "강아지", "cat": "고양이", "cat-winter": "겨울 고양이",
    "bunny-winter": "겨울 토끼", "squirrel-winter": "겨울 다람쥐", "dog-concert": "콘서트 강아지", "cat-concert": "콘서트 고양이",
    "bunny-play": "연주 토끼", "bunny-squirrel": "토끼와 다람쥐",
  };
  const CHAR_KEYS = Object.keys(AV);
  // 학생 캐릭터: 아이들이 잘 아는 성경 친구 12명
  const AV_PEOPLE = {
    david: '찬양하는 다윗', noah: '방주를 지은 노아', moses: '바다를 건넌 모세', esther: '용감한 에스더',
    daniel: '기도하는 다니엘', samuel: '말씀 듣는 사무엘', ruth: '착한 룻', miriam: '춤추는 미리암',
    'mary-mother': '예수님의 엄마 마리아', peter: '어부 베드로', zacchaeus: '나무 위 삭개오', jonah: '물고기 속 요나',
  };
  Object.entries(AV_PEOPLE).forEach(([id, label]) => { AV['p:' + id] = label; });
  const AVATARS = Object.keys(AV_PEOPLE).map((id) => 'p:' + id);

  /* 월별 컨셉 (핑크 바탕 위의 악센트 색 + 마스코트) */
  const CONCEPT = {
    aug: { c: "#3e8fa8", mascot: "p:david", title: "🙏 믿음의 고백", sub: "주는 나의 모든 것, 은혜로 고백해요" },
    sep: { c: "#4fae8c", mascot: "p:peter", title: "🌊 도전과 믿음", sub: "물 위를 걷듯 믿음으로 나아가요" },
    oct: { c: "#e0883a", mascot: "p:moses", title: "🏆 도전과 성취", sub: "길을 만드시는 주님과 함께 이뤄요" },
    nov: { c: "#c9685a", mascot: "p:hannah", title: "💞 감사와 헌신", sub: "주님께 드리는 마음으로 노래해요" },
    dec: { c: "#e2708f", mascot: "p:bartimaeus", title: "✨ 빛 가운데 걷기", sub: "내 눈을 열어 주님을 바라봐요" },
    bonus: { c: "#d8a12a", mascot: "p:mary-mother", title: "🎄 기쁨의 성탄", sub: "구주가 오신 기쁨을 노래해요" },
    prayer: { c: "#9b7fd0", mascot: "p:jesus", title: "🕊️ 기도", sub: "우리가 함께 드리는 기도" },
  };

  /* ---------- 저장소 ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('yem.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('yem.' + k, JSON.stringify(v)); } catch (e) { /* 저장 불가 무시 */ } },
  };
  let level = 'kids'; // 연령 구분 없이 하나의 학습 화면
  let students = store.get('students', []);     // [{id, name, avatar}]
  let curId = store.get('cur', null);
  let progress = {};
  let xp = 0;
  const who = () => curId || 'guest';
  function loadStudent() {
    progress = store.get('p:' + who(), {});
    xp = store.get('xp:' + who(), 0);
  }
  const saveProgress = () => store.set('p:' + who(), progress);
  const curStudent = () => students.find((s) => s.id === curId) || null;
  // 리더 라운지 진짜 이름 (예: Kai → 김도빈) — 한 휴대폰을 가족이 같이 쓸 때 누구인지 바로 알게
  const realName = (s) => {
    if (!s) return '';
    try { const ps = JSON.parse(localStorage.getItem('yem.lead.profiles') || '[]'); const x = ps.find((y) => y.sid === s.id) || ps.find((y) => s.lead && y.mid === s.lead); return x && x.nm && x.nm !== s.name ? x.nm : ''; } catch (e) { return ''; }
  };
  // 리더 라운지에서 이름을 고르면 여기 이름도 같이 바뀌어요 (leaders.js → linkStudent)
  window.YEM_STUDENTS = {
    reload() {
      students = store.get('students', []);
      let fix = false;
      students.forEach((s) => { if (!s.avatar) { s.avatar = AVATARS[0]; fix = true; } });
      if (fix) store.set('students', students);
      curId = store.get('cur', null);
      loadStudent();
      renderTop();
      if (/^#\/?(me|home)?$/.test(location.hash || '')) route();
    },
  };

  /* ---------- 데이터 헬퍼 ---------- */
  const ALL_SETS = [...SETS, { id: 'prayer', name: '마치는 찬양 · 주기도문', tag: 'PRAYER', songs: [0], color: '#9b7fd0' }];
  const songOf = (no) => (no === 0 ? PRAYER : SONGS.find((s) => s.no === no));
  const setOf = (id) => ALL_SETS.find((s) => s.id === id);
  const conceptOf = (id) => CONCEPT[id] || CONCEPT.aug;
  const isDone = (no, st) => !!progress[`${no}:${st}`];
  const blanksFor = () => (level === 'kids' ? 1 : level === 'mid' ? 2 : 3);
  const timingOf = (no) => store.get('timing:' + no, null) || ((window.TIMINGS || {})[no] || null);
  function nextSong(set, no) { const i = set.songs.indexOf(no); return i >= 0 && i < set.songs.length - 1 ? set.songs[i + 1] : null; }
  function setProgress(set) {
    const total = set.songs.length * STAGES.length;
    let d = 0;
    set.songs.forEach((no) => STAGES.forEach((st) => { if (isDone(no, st.id)) d++; }));
    return Math.round((d / total) * 100);
  }

  /* ---------- 완료 · XP · 기록 ---------- */
  function completeStage(no, stageId) {
    const key = `${no}:${stageId}`;
    if (progress[key]) return;
    progress[key] = true;
    saveProgress();
    store.set('last:' + who(), new Date().toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }));
    addXp(10);
    setTimeout(() => document.dispatchEvent(new CustomEvent('yem:stage-done', { detail: { no, stageId } })), 0);
    const songDone = STAGES.every((st) => progress[`${no}:${st.id}`]);
    if (songDone && !progress[`${no}:complete`]) {
      progress[`${no}:complete`] = true;
      saveProgress();
      addXp(50);
      pilsa('🎉 곡 완주! 이 찬양을 마음에 새겼어요', 'big');
    } else {
      pilsa(['주님이 기뻐하세요! 한 단계 완료 ✨', '정말 잘했어요, 하나님께 드리는 찬양이에요 🙌', '믿음으로 한 걸음 더 나아갔어요 💪'][Math.floor(Math.random() * 3)]);
    }
  }
  function addXp(n) { xp += n; store.set('xp:' + who(), xp); renderTop(); }
  // 스토리북 · 카드(books.js)에서 쓰는 연결 고리
  window.YEM_HOOKS = {
    who: () => who(),
    addXp: (n) => addXp(n),
    sparkle: () => sparkle(),
    touch: () => store.set('last:' + who(), new Date().toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' })),
  };

  /* ---------- 상단 바 ---------- */
  /* 메뉴: 컴퓨터 = 위 한 줄 (해외 CCM은 펼침 메뉴), 휴대폰 = 위 작은 바 + 아래 탭 */
  /* 메뉴 (2026-11-29 정리): YEM 소개 · 찬양 배우기 · 영어 공부 · 스토리북 · 리더 라운지 · 내 공부방
     이름은 어디서나 같게: 메뉴 · 아래 탭 · 배너 · 브라우저 탭 제목 */
  const MENU = [
    { sec: 'about', t: 'YEM 소개', ico: '💙', items: [['#welcome', '한눈에 보는 YEM'], ['#tuksong', 'YEM 특송'], ['#creed', '사도신경'], ['#xmas', '크리스마스'], ['#thanks', '감사 키트'], ['#addhome', '홈 화면에 앱 만들기']] },
    { sec: 'ccm', t: '찬양 배우기', ico: '🎧', items: [['#songs', '한 곡씩 듣기'], ['#months', '월별로 듣기']] },
    { sec: 'study', t: '영어 공부', ico: '✏️', items: [['#words', '단어'], ['#sentences', '문장'], ['#verses', '말씀 암송'], ['#people', '성경 인물']] },
    { sec: 'books', t: '스토리북', ico: '📚', href: '#books' },
    { sec: 'lounge', t: '리더 라운지', ico: '🌟', href: '#challenge' },
    { sec: 'me', t: '내 공부방', ico: '🏠', href: '#me' },
  ];
  const SECTION = (h) => {
    const p = (h || '#home').replace(/^#\/?/, '').split('/')[0] || 'home';
    if (['songs', 'months', 'listen', 'set', 'play', 'practice', 'sheet', 'pv'].includes(p)) return 'ccm';
    if (['words', 'sentences', 'verses', 'verse', 'people', 'cards'].includes(p)) return 'study';
    if (p === 'books' || p === 'book') return 'books';
    if (['welcome', 'creed', 'xmas', 'frame', 'card', 'thanks', 'addhome', 'seasons', 'tuksong'].includes(p)) return 'about';
    if (p === 'me' || p === 'board') return 'me';
    if (p === 'challenge') return 'lounge';
    return 'home';
  };
  // 브라우저 탭 제목: 쪽마다 달라요 (즐겨찾기 · 방문 기록에서 구분돼요)
  const PAGE_T = { welcome: '한눈에 보는 YEM', tuksong: 'YEM 특송 · Mary, Did You Know?', creed: '사도신경', xmas: '크리스마스', frame: '캐릭터 포토 프레임', card: '성탄 카드', thanks: '감사 키트', addhome: '홈 화면에 앱 만들기',
    songs: '찬양 · 한 곡씩 듣기', months: '찬양 · 월별로 듣기', words: '단어', sentences: '문장', verses: '말씀 암송', people: '성경 인물', cards: '성경 인물 카드 만들기',
    books: '스토리북', shorts: '예수님 쇼츠', challenge: '리더 라운지', me: '내 공부방', board: '내 기록 · 카드첩', admin: '관리자', seasons: '절기별 스토리북', pv: '찬양 영상 전체보기' };
  function pageTitle() {
    const h = location.hash || '#home';
    const p = h.replace(/^#\/?/, '').split('/');
    let t = PAGE_T[p[0]] || '';
    if (['listen', 'play', 'practice', 'book', 'verse', 'set'].includes(p[0])) {
      if (p[0] === 'set') { const s = setOf(p[1]); t = s ? `찬양 · ${s.name}` : t; }
      else if (p[0] === 'verse') t = `말씀 암송 #${p[1]}`;
      else { const L = resumeLabel(h); t = L && L.t ? L.t : t; }
    }
    document.title = t ? `${t} · YEM 영어예배부` : 'YEM 영어예배부 · Incheon Younglak Church English Ministry';
  }
  function renderTop() {
    const s = curStudent();
    const sub = (m) => m.items.map(([h, t]) => `<a href="${h}" role="menuitem">${t}</a>`).join('');
    const nav = MENU.map((m) => (m.items
      ? `<details class="nav-drop" data-sec="${m.sec}"><summary class="nav-a">${m.t} <span class="caret" aria-hidden="true"></span></summary><div class="nav-menu" role="menu">${sub(m)}</div></details>`
      : `<a class="nav-a${m.sec === 'lounge' ? ' nav-lounge' : m.sec === 'me' ? ' nav-me' : ''}" data-sec="${m.sec}" href="${m.href}">${m.t}</a>`)).join('');
    $('#top-right').innerHTML = `
      <nav class="mainnav" aria-label="주요 메뉴">${nav}</nav>
      <div class="top-user">
        <button class="student-chip" id="who" aria-label="지금 쓰는 사람 · 가족 바꾸기">${s ? `<img src="${art(s.avatar)}" alt=""><span class="sc-nm"><b>${esc(s.name)}</b>${realName(s) ? `<small>${esc(realName(s))}</small>` : ''}</span>${s.lead ? '<em class="st-yem">YEM</em>' : ''}<i class="sc-sw" aria-hidden="true">⇄</i>` : '👋 내 이름 등록'}</button>
        <a class="xp" href="#me" aria-label="내 공부방 · 경험치">⭐ ${xp} XP</a>
      </div>`;
    let tab = document.getElementById('tabbar');
    if (!tab) { tab = document.createElement('nav'); tab.id = 'tabbar'; tab.className = 'tabbar'; tab.setAttribute('aria-label', '아래 메뉴'); document.body.appendChild(tab); }
    tab.innerHTML = MENU.map((m) => (m.items ? `<div class="tab-sheet" data-sheet="${m.sec}" hidden><p>${m.t}</p>${sub(m)}</div>` : '')).join('')
      + MENU.map((m) => (m.items
        ? `<button type="button" data-sec="${m.sec}" data-sheet-btn="${m.sec}" aria-expanded="false"><span aria-hidden="true">${m.ico}</span>${m.t}</button>`
        : `<a data-sec="${m.sec}" href="${m.href}"><span aria-hidden="true">${m.ico}</span>${m.t}</a>`)).join('');
    markNav();
  }
  /* 지금 보는 곳 표시 · 펼친 메뉴 닫기 */
  function closeSheets() {
    $$('.tab-sheet').forEach((x) => { x.hidden = true; });
    $$('[data-sheet-btn]').forEach((x) => x.setAttribute('aria-expanded', 'false'));
  }
  function markNav() {
    const sec = SECTION(location.hash);
    $$('[data-sec]').forEach((el) => el.classList.toggle('on', el.dataset.sec === sec));
    $$('.nav-drop[open]').forEach((d) => d.removeAttribute('open'));
    closeSheets();
    pageTitle();
  }
  window.addEventListener('hashchange', markNav);
  document.addEventListener('click', (e) => {
    const sb = e.target.closest('[data-sheet-btn]');
    if (sb) {
      const sh = document.querySelector(`.tab-sheet[data-sheet="${sb.dataset.sheetBtn}"]`);
      const open = sh.hidden;
      closeSheets();
      sh.hidden = !open;
      sb.setAttribute('aria-expanded', String(open));
      return;
    }
    if (!e.target.closest('.nav-drop')) $$('.nav-drop[open]').forEach((d) => d.removeAttribute('open'));
    const dr = e.target.closest('.nav-drop');
    if (dr) $$('.nav-drop[open]').forEach((d) => { if (d !== dr) d.removeAttribute('open'); });
    if (!e.target.closest('#tabbar')) closeSheets();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') markNav(); });
  function renderXp() { renderTop(); }

  /* 상단 바 이벤트 */
  document.addEventListener('click', (e) => {
    const lv = e.target.closest('[data-level]');
    if (lv) { level = lv.dataset.level; store.set('level', level); renderTop(); route(); return; }
    if (e.target.closest('#who')) { openStudents(); }
    const toc = e.target.closest('.toc-item');
    if (toc) { $$('.toc-item.selected').forEach((x) => x.classList.remove('selected')); toc.classList.add('selected'); }
  });

  /* ---------- 학생 프로필 ---------- */
  /* 캐릭터 고르기: 인기 친구 · 구약 · 신약 · 동물 친구 */
  const AV_TABS = [['pop', '⭐ 인기'], ['OT', '📜 구약'], ['NT', '✝️ 신약']];
  const ANIMALS = ['bear', 'bunny-piano', 'dog-harp', 'cat-flute', 'giraffe', 'squirrel-sing', 'snowman', 'pink-photo'];
  const avList = (tab) => {
    if (tab === 'pop') return AVATARS;
    return (window.PEOPLE || []).filter((p) => p.t === tab && p.id !== 'jesus').map((p) => 'p:' + p.id);
  };
  const avLabel = (k) => AV[k] || ((window.PEOPLE_ART && PEOPLE_ART.byId.get(String(k).slice(2))) || {}).koMain || '';

  /* 누가 찬양하나요? (친구 선택을 누를 때만 열려요) */
  function openStudents() {
    const root = $('#modal-root');
    let av = (curStudent() || {}).avatar || AVATARS[0];
    if (!String(av).startsWith('p:')) av = 'p:' + (OLD_ART[av] || 'david');
    let nm = '';
    let adding = !students.length;
    let tab = 'pop';
    const draw = () => {
      root.innerHTML = `
        <div class="modal-bg" id="modal-bg">
          <div class="modal compact" role="dialog" aria-modal="true" aria-labelledby="st-title">
            <button type="button" class="bpm-x" id="close-st" aria-label="닫기">✕</button>
            <h2 id="st-title">${students.length ? '지금 누가 쓰고 있나요?' : '공부 기록, 누구 이름으로 모을까요?'}</h2>
            ${students.some((s) => s.lead) ? '<p class="st-sub">한 휴대폰을 가족이 같이 써도 괜찮아요. 고른 사람 이름으로 <b>공부방 · 리더 라운지 · 챌린지 사진</b>이 모두 저장돼요.</p>' : `
            <div class="st-guide">
              <p class="st-guide-h">잠깐! 확인해요</p>
              <a class="st-way yem" href="#challenge" data-st-lounge><b>인천영락교회 영어예배부에 다녀요</b><small>주일 오후 2시, 2층 다윗홀에서 함께 예배드리는 친구 · 부모님 · 선생님이에요. 리더 라운지에서 <em>내 이름</em>을 고르면 공부방에도 <em>저절로</em> 들어와요.</small><span>리더 라운지로 가기</span></a>
              <div class="st-way"><b>다른 교회예요 · 처음 와 봤어요</b><small>아래에 이름만 적고 바로 공부해요. 기록은 <em>이 휴대폰에만</em> 저장돼요.</small></div>
            </div>`}
            ${students.length ? `<div class="st-faces">${students.map((s) => `
              <span class="st-face ${s.id === curId ? 'on' : ''}">
                <button type="button" data-pick-st="${s.id}" aria-label="${esc(s.name)} 선택"><img src="${art(s.avatar)}" alt=""><b>${esc(s.name)}</b>${realName(s) ? `<small class="st-real">${esc(realName(s))}</small>` : ''}${s.lead ? '<em class="st-yem">YEM</em>' : ''}</button>
                <button type="button" class="st-del" data-del-st="${s.id}" aria-label="${esc(s.name)} 삭제">×</button>
              </span>`).join('')}</div>` : ''}
            <button class="btn st-go" id="go-st">${curStudent() ? `${esc(curStudent().name)}${realName(curStudent()) ? ` (${esc(realName(curStudent()))})` : ''} 이름으로 계속하기` : '▶ 바로 시작하기'}</button>
            ${adding ? `
            <div class="st-new">
              <h3>새 친구 등록</h3>
              <input type="text" id="new-name" value="${esc(nm)}" placeholder="이름 (예: 하율)" maxlength="10">
              <div class="af-groups st-tabs">${AV_TABS.map(([id, n]) => `<button type="button" class="af-pill ${id === tab ? 'on' : ''}" data-av-tab="${id}">${n}</button>`).join('')}</div>
              <div class="avatars st-avatars">
                ${avList(tab).map((k) => `<button type="button" class="avatar ${k === av ? 'on' : ''}" data-av="${k}" title="${esc(avLabel(k))}"><img src="${art(k)}" alt="" loading="lazy"><small>${esc(avLabel(k))}</small></button>`).join('')}
              </div>
              <button class="btn alt" id="add-st">등록하고 시작</button>
            </div>` : '<button type="button" class="ghost sm st-add" id="show-add">＋ 새 친구 등록</button>'}
          </div>
        </div>`;
    };
    draw();
    root.oninput = (e) => { if (e.target.id === 'new-name') nm = e.target.value; };
    root.onclick = (e) => {
      const tb = e.target.closest('[data-av-tab]');
      if (tb) { nm = ($('#new-name') || { value: nm }).value; tab = tb.dataset.avTab; draw(); return; }
      if (e.target.closest('#show-add')) { adding = true; draw(); const i = $('#new-name'); if (i) i.focus(); return; }
      if (e.target.closest('#go-st')) { root.innerHTML = ''; route(); return; }
      const av2 = e.target.closest('[data-av]');
      if (av2) {
        nm = ($('#new-name') || { value: nm }).value; av = av2.dataset.av;
        root.querySelectorAll('[data-av]').forEach((b) => b.classList.toggle('on', b === av2));
        return;
      }
      const pick = e.target.closest('[data-pick-st]');
      if (pick) {
        curId = pick.dataset.pickSt; store.set('cur', curId); loadStudent();
        const ps = curStudent();
        if (ps && ps.lead) { try { localStorage.setItem('yem.lead.cur', JSON.stringify(ps.lead)); } catch (er) { /* 무시 */ } }
        root.innerHTML = ''; renderTop(); route(); if (ps) pilsa(`✅ ${ps.name}${realName(ps) ? `(${realName(ps)})` : ''}님으로 바꿨어요`); return;
      }
      if (e.target.closest('[data-st-lounge]')) { root.innerHTML = ''; return; }
      const del = e.target.closest('[data-del-st]');
      if (del) {
        const id = del.dataset.delSt;
        if (!confirm(students.find((s) => s.id === id && s.lead) ? '이 이름의 공부방 기록이 이 기기에서 지워져요. (리더 라운지 기록은 그대로예요) 삭제할까요?' : '이 친구의 기록도 함께 지워져요. 삭제할까요?')) return;
        students = students.filter((s) => s.id !== id);
        store.set('students', students);
        ['p:', 'xp:', 'last:'].forEach((p) => localStorage.removeItem('yem.' + p + id));
        if (curId === id) { curId = students[0] ? students[0].id : null; store.set('cur', curId); loadStudent(); }
        openStudents(); renderTop(); route(); return;
      }
      if (e.target.closest('#add-st')) {
        const name = ($('#new-name').value || '').trim();
        if (!name) { $('#new-name').placeholder = '이름을 적어 주세요'; return; }
        const s = { id: 's' + Date.now().toString(36), name, avatar: av };
        students.push(s);
        store.set('students', students);
        curId = s.id; store.set('cur', curId); loadStudent();
        root.innerHTML = ''; renderTop(); route(); pilsa(`${name}님, 환영해요! 함께 찬양해요 🎵`);
        return;
      }
      if (e.target.closest('#close-st') || e.target.id === 'modal-bg') { root.innerHTML = ''; }
    };
  }

  /* ---------- 칭찬 한마디 (왼쪽 아래) ---------- */
  const PRAISE = [
    '주님이 기뻐하세요! 🙏', '하나님께 드리는 찬양이 아름다워요 💛', '말씀을 소리 내어 읽었네요, 정말 잘했어요 ✨',
    '믿음으로 한 걸음 더! 🌟', '하나님은 우리의 노력을 기쁘게 보세요 🕊️', '찬양하는 입술이 복이 있어요 🎶',
  ];
  let lastPraise = 0, praiseIdx = 0;
  window.onVoicePlay = () => {
    const now = Date.now();
    if (now - lastPraise < 5 * 60 * 1000) return; // 5분에 한 번만
    lastPraise = now;
    praiseIdx = (praiseIdx + 1) % PRAISE.length;
    pilsa(PRAISE[praiseIdx]);
  };

  /* ---------- 필사 캐릭터 팝업 ---------- */
  let pilsaTimer = null;
  let lastPilsa = 0;
  function pilsa(msg, mood) {
    /* 집중을 방해하지 않도록: 큰 축하(곡 완주) 말고는 1분에 한 번만 */
    const now = Date.now();
    if (mood !== 'big' && now - lastPilsa < 60 * 1000) return;
    lastPilsa = now;
    const layer = $('#pilsa-layer');
    /* 응원은 슈퍼스타 윤희쌤이 해 줘요 */
    const YUNHEE = ['cheer', 'fist', 'pray', 'wow'];
    const pick = YUNHEE[Math.floor(Math.random() * YUNHEE.length)];
    layer.innerHTML = `<div class="pilsa-pop"><img src="assets/yunhee/${pick}.png" alt="윤희쌤"><div class="bubble">${esc(msg)}</div></div>`;
    const el = layer.firstElementChild;
    requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('show')));
    clearTimeout(pilsaTimer);
    pilsaTimer = setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => { if (layer.contains(el)) layer.innerHTML = ''; }, 500);
    }, mood === 'big' ? 3500 : 2200);
  }
  const STAGE_GREET = {
    1: '주님의 말씀을 먼저 읽어 볼까요? 가사부터 함께 🙏',
    2: '하나님께 드리는 찬양, 문장을 차근차근 조립해요 ✨',
    3: '주님께 귀 기울이며 빈칸을 채워 봐요 🎧',
    4: '마음에 새기고 주님께 노래로 올려드려요 💛',
  };

  /* ---------- 발음 · 단어 하이라이트 ---------- */
  function speakPlain(text) {
    if (window.TTS) { TTS.speak(text); return; }
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = 0.9;
    speechSynthesis.speak(u);
  }

  /* 한 줄을 읽으며 지금 읽는 단어 표시 (브라우저가 단어 경계를 주면 정확히, 아니면 길이로 추정) */
  function speakLine(lineEl, text) {
    if (window.TTS) { TTS.speak(text, { el: lineEl }); return; }
    if (!('speechSynthesis' in window) || !lineEl) return;
    speechSynthesis.cancel();
    $$('#activity .lline.speaking').forEach((x) => x.classList.remove('speaking'));
    $$('#activity .lline .w.on').forEach((x) => x.classList.remove('on'));
    lineEl.classList.add('speaking');
    const words = $$('.w', lineEl);
    const toks = text.split(/\s+/);
    const starts = []; let pos = 0;
    toks.forEach((w) => { const i = text.indexOf(w, pos); starts.push(i); pos = i + w.length; });
    const setOn = (k) => words.forEach((w, j) => w.classList.toggle('on', j === k));
    let gotBoundary = false, timers = [];
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = 0.9;
    u.onboundary = (e) => {
      if (e.name !== 'word') return;
      gotBoundary = true;
      const k = starts.findIndex((s, j) => e.charIndex >= s && (j === starts.length - 1 || e.charIndex < starts[j + 1]));
      setOn(k);
    };
    const done = () => { timers.forEach(clearTimeout); setOn(-1); lineEl.classList.remove('speaking'); };
    u.onend = done; u.onerror = done;
    speechSynthesis.speak(u);
    // 경계 이벤트가 없는 음성(온라인 음성 등)을 위한 추정 하이라이트
    const total = toks.reduce((n, w) => n + w.length + 1, 0);
    const dur = Math.max(1200, total * 75 / 0.9);
    let acc = 0;
    toks.forEach((w, k) => {
      timers.push(setTimeout(() => { if (!gotBoundary) setOn(k); }, (acc / total) * dur + 150));
      acc += w.length + 1;
    });
  }

  /* 노래 재생 위치 → 지금 나오는 줄 · 단어 표시 */
  let lastKaraokeIdx = -1;
  function syncLyricsToTime(ct) {
    const t = timingOf(currentNo);
    if (!t) return;
    if (!$$('.kline').length) return;
    const n = t.length; // 숨긴 악보 표시 줄이 있어도 시간표 번호 그대로
    let idx = -1;
    for (let i = 0; i < n; i++) {
      if (t[i] == null) continue;
      let next = Infinity;
      for (let j = i + 1; j < n; j++) { if (t[j] != null) { next = t[j]; break; } }
      if (ct >= t[i] && ct < next) { idx = i; break; }
    }
    // 노래방 가사와 전체 가사 양쪽에 같은 줄 표시
    $$('[data-li]').forEach((el) => {
      const on = Number(el.dataset.li) === idx;
      if (el.classList.contains('kline') || el.classList.contains('lline')) el.classList.toggle('now', on);
      if (!on) $$('.w.on', el).forEach((w) => w.classList.remove('on'));
    });
    if (idx < 0) return;
    let end = Infinity;
    for (let j = idx + 1; j < n; j++) { if (t[j] != null) { end = t[j]; break; } }
    if (end === Infinity) end = t[idx] + 6;
    const frac = Math.min(0.999, Math.max(0, (ct - t[idx]) / Math.max(0.1, end - t[idx])));
    $$(`[data-li="${idx}"]`).forEach((el) => {
      const words = $$('.w', el);
      const k = Math.floor(frac * words.length);
      words.forEach((w, j) => w.classList.toggle('on', j === k));
    });
    // 노래방 화면을 현재 줄로 부드럽게 이동
    if (idx !== lastKaraokeIdx && rows[idx]) {
      lastKaraokeIdx = idx;
      const box = rows[idx].parentElement;
      if (box) box.scrollTo({ top: rows[idx].offsetTop - box.clientHeight / 2 + rows[idx].clientHeight / 2, behavior: 'smooth' });
    }
  }

  /* ---------- 라우팅 ---------- */
  function route() {
    keepSongPlaying();
    routePage();
    addGuide();
    afterRoute();
  }

  /* ---------- 이어하기: 마지막으로 공부한 곳 (주소 · 스크롤 위치 · 시간) ----------
     휴대폰을 껐다 켜도, 스크롤을 내렸다가 나가도 그 자리부터 다시 시작해요. 이 기기에 학생별로 저장 (yem.last:<who>) */
  const RESUME_SKIP = ['', 'home', 'me', 'intro', 'board'];
  function resumeLabel(h) {
    const p = h.replace(/^#\/?/, '').split('/');
    const SB = window.STORYBOOKS || { books: {} };
    const t = (no) => { const x = songOf(Number(no)); return x ? x.title : ''; };
    switch (p[0]) {
      case 'listen': return { ico: '🎧', t: `#${p[2]} ${t(p[2])}`, d: '곡 듣기' };
      case 'play': return { ico: '🎤', t: `#${p[3]} ${t(p[3])}`, d: `찬양 연습 STAGE ${p[2]}` };
      case 'practice': return { ico: '🎤', t: `#${p[2]} ${t(p[2])}`, d: '찬양 연습' };
      case 'book': { const b = SB.books[p[1]]; return { ico: '📖', t: `Book ${p[1]} ${b ? b.ko : ''}`, d: p[2] ? `${p[2]}쪽부터` : '스토리북' }; }
      case 'books': return { ico: '📚', t: p[1] === 'about' ? '스토리북 소개' : '스토리북 책장', d: '스토리북' };
      case 'verse': return { ico: '✍️', t: `말씀 암송 · ${t(p[1])}`, d: '말씀 외우기' };
      case 'verses': return { ico: '✍️', t: '말씀 암송', d: '이번 주 말씀' };
      case 'words': return { ico: '🔤', t: '영어 단어 배우기', d: '단어' };
      case 'sentences': return { ico: '💬', t: '영어 문장 배우기', d: '문장' };
      case 'people': return { ico: '🙋', t: '성경 인물 포토카드', d: '믿음의 사람 110명' };
      case 'creed': return { ico: '📜', t: '사도신경', d: '함께 고백해요' };
      case 'set': { const x = setOf(p[1]); return { ico: '🎼', t: x ? x.name : '찬양 묶음', d: '월별 찬양' }; }
      case 'months': return { ico: '🎼', t: '월별 찬양', d: '찬양' };
      case 'songs': return { ico: '🎧', t: '한 곡씩 듣기', d: '찬양' };
      case 'cards': return { ico: '🖨️', t: '인쇄용 카드 만들기', d: '카드' };
      case 'xmas': return { ico: '🎄', t: 'YEM 크리스마스', d: '포토 프레임 · 성탄 카드' };
      case 'tuksong': return { ico: '🎤', t: 'YEM 특송 · Mary, Did You Know?', d: p[1] === 'go' ? '계속보기' : '크리스마스 봉헌송 연습' };
      case 'frame': return { ico: '📸', t: '캐릭터 포토 프레임', d: '크리스마스' };
      case 'card': return { ico: '🎄', t: '캐릭터 룸 · 성탄 카드', d: '크리스마스' };
      default: return { ico: '▶', t: '지난 학습', d: '' };
    }
  }
  function saveLast(force) {
    const h = location.hash || '';
    if (RESUME_SKIP.includes(h.replace(/^#\/?/, '').split('/')[0])) return;
    const old = store.get('last:' + who(), null);
    if (!force && old && old.h === h && Math.abs((old.y || 0) - window.scrollY) < 40 && Date.now() - old.t < 60000) return;
    store.set('last:' + who(), { h, y: Math.round(window.scrollY), t: Date.now() });
  }
  function afterRoute() {
    let y = null;
    try { y = sessionStorage.getItem('yem.resumeY'); sessionStorage.removeItem('yem.resumeY'); } catch (e) { /* 무시 */ }
    if (y !== null) { setTimeout(() => window.scrollTo(0, Number(y) || 0), 450); return; }
    const old = store.get('last:' + who(), null);
    if (!old || old.h !== location.hash) saveLast(true);
  }
  (() => {
    let tm = 0;
    window.addEventListener('scroll', () => { clearTimeout(tm); tm = setTimeout(() => saveLast(false), 700); }, { passive: true });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') saveLast(true); });
    window.addEventListener('pagehide', () => saveLast(true));
    setInterval(() => { if (document.visibilityState === 'visible') saveLast(false); }, 15000);
    document.addEventListener('click', (e) => {
      const a = e.target.closest('[data-resume]');
      if (!a) return;
      try { sessionStorage.setItem('yem.resumeY', a.dataset.resume); } catch (err) { /* 무시 */ }
      if (a.getAttribute('href') === location.hash) { e.preventDefault(); route(); }
    });
  })();
  const ago = (t) => {
    const m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return '방금';
    if (m < 60) return `${m}분 전`;
    const h = Math.round(m / 60);
    if (h < 24) return `${h}시간 전`;
    const d = Math.round(h / 24);
    return d === 1 ? '어제' : `${d}일 전`;
  };
  function resumeHTML(where) {
    const last = store.get('last:' + who(), null);
    if (!last || !last.h) return '';
    const L = resumeLabel(last.h);
    if (where === 'pill') {
      return `<a class="resume-pill" href="${last.h}" data-resume="${last.y || 0}"><span>▶</span><b>이어하기</b><small>${esc(L.t)}</small></a>`;
    }
    return `
      <section class="resume">
        <div class="resume-t"><p class="resume-k">▶ CONTINUE · 이어하기</p>
          <h2>${L.ico} ${esc(L.t)}</h2>
          <p>${esc(L.d)} · <b>${ago(last.t)}</b>에 여기까지 했어요. 누르면 <b>그 자리부터</b> 바로 이어져요.</p></div>
        <a class="resume-go" href="${last.h}" data-resume="${last.y || 0}">▶ 이어하기</a>
      </section>`;
  }
  function routePage() {
    const parts = (location.hash || '#home').replace(/^#\/?/, '').split('/');
    if (window.BOOKS_UI) BOOKS_UI.stop();
    if (window.CREED_UI) CREED_UI.stop();
    if (window.XMAS) XMAS.stop();
    if (window.TUKSONG) TUKSONG.stop();
    if (parts[0] === 'creed' && window.CREED_UI) {
      $('#app').innerHTML = CREED_UI.render();
      CREED_UI.bind($('#app'));
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (parts[0] === 'intro' && window.INTRO) {
      $('#app').innerHTML = INTRO.render();
      INTRO.bind($('#app'));
    }
    else if (parts[0] === 'welcome' && window.WELCOME) {
      $('#app').innerHTML = WELCOME.render();
      WELCOME.bind($('#app'));
    }
    else if ((parts[0] === 'challenge' || parts[0] === 'admin') && window.LEADERS) {
      $('#app').innerHTML = '<div class="ld-root"></div>';
      LEADERS[parts[0] === 'admin' ? 'admin' : 'kid']($('#app .ld-root'), parts[1]);
    }
    else if (parts[0] === 'addhome' && window.ADDHOME) {
      $('#app').innerHTML = ADDHOME.render();
      ADDHOME.bind($('#app'));
    }
    else if (parts[0] === 'cards' && window.CARDS_GUIDE) {
      $('#app').innerHTML = CARDS_GUIDE.render();
      CARDS_GUIDE.bind($('#app'));
    }
    else if ((parts[0] === 'xmas' || parts[0] === 'frame' || parts[0] === 'card') && window.XMAS) {
      $('#app').innerHTML = XMAS.render(parts);
      XMAS.bind($('#app'), parts);
    }
    else if (parts[0] === 'tuksong') {
      // YEM 특송 Mary, Did You Know? (tuksong.js · tuksong.css): 처음 열 때만 불러와요
      const go = () => { if ((location.hash || '').replace(/^#\/?/, '').split('/')[0] !== 'tuksong') return; $('#app').innerHTML = TUKSONG.render(parts); TUKSONG.bind($('#app')); };
      if (window.TUKSONG) go();
      else {
        $('#app').innerHTML = '<p style="padding:40px;text-align:center">YEM 특송을 불러오는 중…</p>';
        if (!document.querySelector('link[href="tuksong.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'tuksong.css'; document.head.appendChild(l); }
        const s = document.createElement('script'); s.src = 'tuksong.js'; s.onload = go; document.body.appendChild(s);
      }
    }
    else if (parts[0] === 'shorts' && window.SHORTS) {
      $('#app').innerHTML = SHORTS.render();
      SHORTS.bind($('#app'));
    }
    else if (parts[0] === 'thanks' && window.THANKS_KIT) {
      $('#app').innerHTML = THANKS_KIT.render();
      THANKS_KIT.bind($('#app'));
    }
    else if ((parts[0] === 'books' || parts[0] === 'book') && window.BOOKS_UI) {
      const r = BOOKS_UI.render(parts);
      $('#app').innerHTML = r.html;
      BOOKS_UI.bind($('#app'), r);
    }
    else if (parts[0] === 'set') renderSet(parts[1]);
    else if (parts[0] === 'pv') renderPraiseVideo(parts[1]);
    else if (parts[0] === 'play') renderPlay(parts[1], Number(parts[2]), Number(parts[3]));
    else if (parts[0] === 'me') renderMe();
    else if (parts[0] === 'board') {
      renderBoard();
      $('#app').onclick = (e) => { const c = e.target.closest('[data-person]'); if (c) PEOPLE_ART.openDetail(c.dataset.person); };
    }
    else if (parts[0] === 'songs') renderSongs();
    else if (parts[0] === 'words' || parts[0] === 'sentences' || parts[0] === 'people') {
      if (parts[1] && parts[0] === 'words') LEARN.setTab(parts[1]);
      const r = LEARN.render(parts);
      $('#app').innerHTML = r.html;
      LEARN.bind($('#app'));
    }
    else if (parts[0] === 'sheet') renderSheet(Number(parts[1]));
    else if (parts[0] === 'months') renderMonths();
    else if (parts[0] === 'listen') renderListen(parts[1], Number(parts[2]));
    else if (parts[0] === 'practice') { PRACTICE.stop(); PRACTICE.render(parts[1], Number(parts[2]), parts[3]); }
    else if (parts[0] === 'verses') renderVerses();
    else if (parts[0] === 'verse') renderVerse(Number(parts[1]));
    else renderHome();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }


  /* ---------- 대림절 스토리북 여행: 12월 31일까지 주마다 미션 (진도표 · 달성률) ----------
     주(월~주일)마다 스토리북 1권 + 그 주 찬양 2단계 + 그 주 암송 말씀. 날짜가 지나도 놓친 미션은 언제든 할 수 있어요. */
  const ADVENT = [
    { wk: 0, from: '2026-11-16', to: '2026-11-22', e: '🎒', name: '설렘 가득 출발 준비', short: '출발 준비', sub: '이름 등록 · 책 맛보기 · 찬양 · 말씀', m: [{ t: 'name' }, { t: 'peek', bk: 1, n: 5 }, { t: 'song', no: 15, st: [1, 2] }, { t: 'verse', no: 15 }] },
    { wk: 1, from: '2026-11-23', to: '2026-11-29', e: '🕯️', name: '첫 번째 촛불 · 소망', short: '소망의 촛불', bk: 1, m: [{ t: 'book', bk: 1 }, { t: 'cards', bk: 1 }, { t: 'song', no: 16, st: [1, 2] }, { t: 'verse', no: 16 }] },
    { wk: 2, from: '2026-11-30', to: '2026-12-06', e: '🕯️', name: '두 번째 촛불 · 평화', short: '평화의 촛불', bk: 2, m: [{ t: 'book', bk: 2 }, { t: 'cards', bk: 2 }, { t: 'song', no: 17, st: [1, 2] }, { t: 'verse', no: 17 }] },
    { wk: 3, from: '2026-12-07', to: '2026-12-13', e: '🕯️', name: '세 번째 촛불 · 기쁨', short: '기쁨의 촛불', bk: 3, m: [{ t: 'book', bk: 3 }, { t: 'cards', bk: 3 }, { t: 'song', no: 18, st: [1, 2] }, { t: 'verse', no: 18 }] },
    { wk: 4, from: '2026-12-14', to: '2026-12-20', e: '🕯️', name: '네 번째 촛불 · 사랑', short: '사랑의 촛불', bk: 4, m: [{ t: 'book', bk: 4 }, { t: 'cards', bk: 4 }, { t: 'song', no: 19, st: [1, 2] }, { t: 'verse', no: 19 }] },
    { wk: 5, from: '2026-12-21', to: '2026-12-27', e: '⭐', name: '메리 크리스마스 주간!', short: '성탄 주간', bk: 5, m: [{ t: 'book', bk: 5 }, { t: 'cards', bk: 5 }, { t: 'song', no: 20, st: [1, 2] }, { t: 'verse', no: 20 }] },
    { wk: 6, from: '2026-12-28', to: '2026-12-31', e: '🎉', name: '한 해 마무리 파티', short: '마무리 파티', sub: '카드 완성 · 찬양 마스터', m: [{ t: 'allcards' }, { t: 'master', nos: [16, 17, 18, 19, 20] }] },
  ];
  const ymd = (str) => { const [y, m, d] = str.split('-').map(Number); return new Date(y, m - 1, d); };
  const md = (str) => { const d = ymd(str); return `${d.getMonth() + 1}/${d.getDate()}`; };
  function missionOf(x) {
    const SB = window.BOOKS_UI && BOOKS_UI.bookStats;
    if (x.t === 'name') return { ico: '👋', label: '내 이름 등록하기', p: curStudent() ? 1 : 0, note: curStudent() ? esc(curStudent().name) : '기록이 내 이름으로 쌓여요', href: '#me', act: 'name' };
    if (x.t === 'book') {
      const b = SB ? BOOKS_UI.bookStats(x.bk) : null;
      if (!b) return null;
      const p = Math.min(1, b.seen / Math.max(1, b.total - 1));
      return { ico: '📖', label: `Book ${x.bk} 끝까지 읽고 듣기`, p, note: `${b.seen}/${b.total}쪽`, href: `#book/${x.bk}` };
    }
    if (x.t === 'peek') {
      const b = SB ? BOOKS_UI.bookStats(x.bk) : null;
      if (!b) return null;
      return { ico: '👀', label: `Book ${x.bk} 맛보기 · 앞 ${x.n}쪽 듣기`, p: Math.min(1, b.seen / x.n), note: '성탄 첫 이야기를 미리 만나요', href: `#book/${x.bk}` };
    }
    if (x.t === 'cards') {
      const b = SB ? BOOKS_UI.bookStats(x.bk) : null;
      if (!b) return null;
      return { ico: '🃏', label: `Book ${x.bk} 바이블 포토카드 모으기`, p: b.cards / Math.max(1, b.cardsTotal), note: `${b.cards}/${b.cardsTotal}장`, href: `#book/${x.bk}` };
    }
    if (x.t === 'song') {
      const song = songOf(x.no);
      const set = setOfSong(x.no);
      const done = x.st.filter((id) => isDone(x.no, id)).length;
      const next = x.st.find((id) => !isDone(x.no, id)) || x.st[0];
      return { ico: '🎧', label: `찬양 #${x.no} STAGE ${x.st.join('–')}`, p: done / x.st.length, note: song ? esc(song.title) : '', href: `#play/${set.id}/${next}/${x.no}` };
    }
    if (x.t === 'verse') {
      const v = verseOf(x.no);
      return { ico: '✍️', label: '이번 주 암송 말씀', p: verseDone(x.no) ? 1 : 0, note: v ? esc(v.refEn) : '', href: `#verse/${x.no}` };
    }
    if (x.t === 'allcards') {
      let got = 0; let all = 0;
      [1, 2, 3, 4, 5].forEach((bk) => { const b = SB ? BOOKS_UI.bookStats(bk) : null; if (b) { got += b.cards; all += b.cardsTotal; } });
      return { ico: '📒', label: '5권 바이블 포토카드 완성', p: all ? got / all : 0, note: `${got}/${all}장`, href: '#me' };
    }
    if (x.t === 'master') {
      const best = x.nos.reduce((a, no) => (songStars(no) > songStars(a) ? no : a), x.nos[0]);
      const set = setOfSong(best);
      return { ico: '👑', label: '대림절 찬양 한 곡 MASTER', p: songStars(best) / STAGES.length, note: `#${best} ${esc(songOf(best).title)} · ${songStars(best)}/4`, href: `#play/${set.id}/${Math.min(4, songStars(best) + 1)}/${best}` };
    }
    return null;
  }
  function adventState(now = new Date()) {
    const weeks = ADVENT.map((w) => {
      const ms = w.m.map(missionOf).filter(Boolean);
      const pct = ms.length ? Math.round((ms.reduce((a, x) => a + x.p, 0) / ms.length) * 100) : 0;
      const end = ymd(w.to); end.setHours(23, 59, 59);
      const state = now > end ? 'past' : now >= ymd(w.from) ? 'now' : 'next';
      return { ...w, ms, pct, state };
    });
    const total = Math.round(weeks.reduce((a, w) => a + w.pct, 0) / weeks.length);
    let cur = weeks.find((w) => w.state === 'now');
    if (!cur) cur = now < ymd(ADVENT[0].from) ? weeks[0] : weeks[weeks.length - 1];
    const next = cur.ms.find((x) => x.p < 1) || weeks.flatMap((w) => w.ms).find((x) => x.p < 1) || null;
    const dleft = Math.max(0, Math.ceil((ymd(cur.to) - now) / 86400000));
    return { weeks, total, cur, next, dleft, over: now > ymd('2026-12-31') };
  }
  function adventHTML(compact, grow) {
    const A = adventState();
    if (A.over) return '';
    if (grow) return growHTML(A);
    const w = A.cur;
    const now = new Date();
    const xmas = ymd('2026-12-25');
    const dx = Math.ceil((xmas - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
    const dTxt = dx > 0 ? `D-${dx}` : dx === 0 ? 'D-DAY' : 'MERRY';
    const lit = A.weeks.filter((x) => x.wk >= 1 && x.wk <= 4 && x.state !== 'next').length;
    const candles = [1, 2, 3, 4].map((i) => `<i class="adv-c ${i <= lit ? 'on' : ''}" title="${['소망', '평화', '기쁨', '사랑'][i - 1]}"><em></em></i>`).join('');
    const missions = w.ms.map((x) => `
      <a class="adv-m ${x.p >= 1 ? 'done' : ''}" href="${x.href}" ${x.act ? `data-adv="${x.act}"` : ''}>
        <span class="adv-ico" aria-hidden="true">${x.p >= 1 ? '✓' : x.ico}</span>
        <span class="adv-mt"><b>${x.label}</b><small>${x.note}</small></span>
        <span class="adv-mbar"><span class="adv-mp"><i style="width:${Math.round(x.p * 100)}%"></i></span>
        <span class="adv-pc">${Math.round(x.p * 100)}%</span></span></a>`).join('');
    const timeline = A.weeks.map((x) => {
      const b = x.bk && window.BOOKS_UI ? BOOKS_UI.bookStats(x.bk) : null;
      const open = x.state !== 'next';
      const dOpen = Math.ceil((ymd(x.from) - now) / 86400000);
      const face = open
        ? (b ? `<img src="${b.cover}" alt="" loading="lazy">` : `<b class="adv-big">${x.e}</b>`)
        : `<span class="adv-gift" aria-hidden="true">🎁</span><small class="adv-open">${dOpen > 0 ? `${dOpen}일 뒤 열려요` : '곧 열려요'}</small>`;
      return `<li class="adv-w ${x.state} ${x.pct >= 100 ? 'clear' : ''}">
        <span class="adv-thumb ${open ? '' : 'wrap'}">${face}</span>
        <span class="adv-wt"><b>${x.e} ${x.short}</b><small>WEEK ${x.wk} · ${md(x.from)}–${md(x.to)}</small></span>
        <span class="adv-wbar"><i style="width:${x.pct}%"></i></span><span class="adv-wpc">${x.pct}%</span></li>`;
    }).join('');
    return `
      <section class="adv ${compact ? 'compact' : ''}" aria-label="크리스마스 카운트다운 학습 진도표">
        <div class="adv-lights" aria-hidden="true"></div>
        <div class="adv-head">
          <div class="adv-title"><p class="adv-kicker">🎄 CHRISTMAS COUNTDOWN · 11/16 – 12/31</p>
            <h2>두근두근 <em>크리스마스</em> 카운트다운</h2>
            <p class="adv-sub">아기 예수님 오시는 날까지, 매주 <b>선물 상자</b>를 하나씩 열어요! 🎁<br>
              스토리북 1권 · 찬양 · 말씀으로 성탄을 준비해요.</p>
            <div class="adv-candles" aria-label="대림절 촛불 ${lit}개 켜짐">${candles}<span>${lit ? `촛불 ${lit}개 켜졌어요` : '11/29에 첫 촛불이 켜져요 ✨'}</span></div></div>
          <div class="adv-side">
            <div class="adv-dday"><small>성탄까지</small><b>${dTxt}</b></div>
            <div class="adv-total" style="--p:${A.total}"><b>${A.total}<small>%</small></b><span>전체 달성률</span></div>
          </div>
        </div>
        <div class="adv-now">
          <div class="adv-now-h"><span class="adv-tag">이번 주 · WEEK ${w.wk}</span><b>${w.e} ${w.name}${w.bk ? ` · Book ${w.bk}` : ''}</b>
            <small>${md(w.from)}–${md(w.to)} · ${A.dleft ? `${A.dleft}일 남음` : '오늘까지'}</small><span class="adv-wk-pc">${w.pct}%</span></div>
          <div class="adv-ms">${missions}</div>
          ${A.next ? `<a class="adv-go" href="${A.next.href}" ${A.next.act ? `data-adv="${A.next.act}"` : ''}><small>🔔 지금 할 일</small><b>${A.next.label}</b><span aria-hidden="true">▶</span></a>` : '<p class="adv-clear">이번 주 선물 상자를 모두 열었어요! 🎉 지난 주 미션이나 다음 주 책을 미리 읽어도 좋아요.</p>'}
        </div>
        ${compact ? '' : `<ol class="adv-line">${timeline}</ol>`}
      </section>`;
  }

  // 나의 공부방용: 크리스마스 장식 없이 "한 뼘씩 자라요" 느낌의 이번 주 미션
  const GROW_NAME = ['출발 준비', '소망', '평화', '기쁨', '사랑', '예수님 탄생', '한 해 마무리'];
  function growHTML(A) {
    const w = A.cur;
    const steps = A.weeks.length;
    const idx = A.weeks.indexOf(w);
    const missions = w.ms.map((x) => `
      <a class="adv-m ${x.p >= 1 ? 'done' : ''}" href="${x.href}" ${x.act ? `data-adv="${x.act}"` : ''}>
        <span class="adv-ico" aria-hidden="true">${x.p >= 1 ? '✓' : x.ico}</span>
        <span class="adv-mt"><b>${x.label}</b><small>${x.note}</small></span>
        <span class="adv-mbar"><span class="adv-mp"><i style="width:${Math.round(x.p * 100)}%"></i></span>
        <span class="adv-pc">${Math.round(x.p * 100)}%</span></span></a>`).join('');
    const path = A.weeks.map((x, i) => `<li class="gr-step ${x.state} ${x.pct >= 100 ? 'clear' : ''}" title="${md(x.from)}–${md(x.to)}"><i style="--p:${x.pct}"></i><small>${i ? `${i}주` : '출발'}</small></li>`).join('');
    return `
      <section class="adv grow" aria-label="이번 주 공부 미션">
        <div class="adv-head">
          <div class="adv-title"><p class="adv-kicker">THIS WEEK · 이번 주 공부 미션</p>
            <h2>한 뼘씩 <em>자라는</em> 이번 주</h2>
            <p class="adv-sub">스토리북 · 찬양 · 말씀을 하나씩 해 보면 막대가 차올라요. <b>${idx + 1}번째 주</b> / 모두 ${steps}주</p>
            <ol class="gr-path">${path}</ol></div>
          <div class="adv-side"><div class="adv-total" style="--p:${A.total}"><b>${A.total}<small>%</small></b><span>전체 달성률</span></div></div>
        </div>
        <div class="adv-now">
          <div class="adv-now-h"><span class="adv-tag">WEEK ${w.wk}</span><b>${GROW_NAME[w.wk] || w.short}${w.bk ? ` · Book ${w.bk}` : ''}</b>
            <small>${md(w.from)}–${md(w.to)} · ${A.dleft ? `${A.dleft}일 남음` : '오늘까지'}</small><span class="adv-wk-pc">${w.pct}%</span></div>
          <div class="adv-ms">${missions}</div>
          ${A.next ? `<a class="adv-go" href="${A.next.href}" ${A.next.act ? `data-adv="${A.next.act}"` : ''}><small>지금 할 일</small><b>${A.next.label}</b><span aria-hidden="true">▶</span></a>` : '<p class="adv-clear">이번 주 미션을 모두 끝냈어요! 지난 주 미션이나 다음 책을 미리 읽어도 좋아요.</p>'}
        </div>
      </section>`;
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-adv="name"]');
    if (a) { e.preventDefault(); openStudents(); }
  });
  /* ---------- 방문 기록: 이 기기(브라우저)에 학생별로 날마다 한 번씩 쌓여요 ---------- */
  const DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  function visitInfo() {
    const today = new Date();
    const k = dayKey(today);
    const v = store.get('visit:' + who(), { days: [] });
    const first = v.days.length === 0;
    const newToday = !v.days.includes(k);
    if (newToday) { v.days.push(k); if (v.days.length > 400) v.days = v.days.slice(-400); store.set('visit:' + who(), v); }
    const set = new Set(v.days);
    let streak = 0;
    const d = new Date(today);
    while (set.has(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }
    return { today, total: v.days.length, streak, first, newToday };
  }

  /* ---------- 페이지마다 슈퍼스타 윤희쌤이 말풍선으로 안내해요 ---------- */
  const GUIDE = {
    home: ['heart', 'YEM 영어예배부에 온 걸 환영해요! 위 메뉴에서 오늘 하고 싶은 걸 골라 보세요.'],
    sheet: ['heart', '가사지를 보면서도 찬양은 계속 흘러요 🎵 아래 작은 플레이어로 멈추고, 다시 듣고, 곡으로 돌아갈 수 있어요.'],
    songs: ['armup', '영어 찬양을 한 곡씩 배워요. 4단계를 모두 깨면 그 곡은 <b>MASTER</b>예요!'],
    months: ['armup', '달마다 4곡씩 돌아가며 배워요. 이번 달 찬양부터 시작해 볼까요?'],
    set: ['cheer', '곡을 하나 골라 ① 곡 듣기부터 차례로 배워요. 다 배운 뒤 아래 게임으로 한 번 더 복습해요!'],
    play: ['cheer', '배운 곡을 게임으로 복습해요. 한 단계마다 <b>+10 XP</b>! 처음이라면 위 “곡 배우기 단계로”부터 해요.'],
    listen: ['wow', '먼저 찬양을 끝까지 들어 봐요. 가사를 보며 따라 부르면 금방 외워져요 🎵'],
    words: ['surprise', '찬양 속 단어를 카드로 익혀요. 같은 색 짝을 찾는 메모리 게임도 있어요!'],
    sentences: ['yay', '가사 문장을 원어민 목소리로 듣고 따라 말해요. 한 문장씩 천천히!'],
    verses: ['pray', '이번 주 말씀부터 외워요! 다 외우면 <b>주간 보너스 XP</b>를 줄게요 🎁'],
    verse: ['pray2', '듣고 → 빈칸 → 보지 않고 쓰기! 다 맞히면 빨간 동그라미 쳐 줄게요 ⭕'],
    books: ['yay', '책장을 넘기면 원어민이 읽어 줘요. 다 읽으면 <b>바이블 포토카드</b>를 받아요!'],
    booksAbout: ['heart', '말씀을 읽고 또 읽으며 <b>직접 만들었어요!</b> 마음껏 나눠 주세요 💕'],
    book: ['surprise', '책장을 넘겨 봐요! 등장인물마다 목소리가 달라요 🎭'],
    people: ['wow', '믿음의 사람 110명! 그림을 누르면 이야기를, 이름을 누르면 발음을 들려줘요.'],
    me: ['cheer', '여기는 나만의 공부방! 모은 XP와 카드가 <b>차곡차곡</b> 쌓여 있어요 💰'],
    creed: ['pray', '사도신경을 한 줄씩 들어요. 색이 지나가는 단어를 따라 읽어요!'],
    intro: ['yay', '우리 홈페이지에서 할 수 있는 모든 것을 소개할게요! 끝까지 보면 오늘 무엇부터 할지 딱 보여요 ✨'],
    welcome: ['heart', 'YEM에 온 걸 환영해요! 예배 시간 · 순서 · 홈페이지 쓰는 법을 한눈에 보세요 💛'],
    challenge: ['cheer', '<b>리더 라운지</b>에 온 걸 환영해요! 하루 한 장 사진을 올리면 <b>예수님 칭찬 스티커</b>! 7일을 채우면 <b>수료증</b>이 바로 나와요 🏅'],
    addhome: ['yay', '홈 화면에 아기 예수님 아이콘을 만들어 봐요! 그림을 보면서 한 단계씩 따라 하면 돼요 📲'],
    cards: ['wow', '와우! 바이블 포토카드를 <b>실물 카드</b>로 만들어 볼 수 있어요! 만드는 법부터 노는 법까지 차근차근 알려 줄게요 🃏'],
    board: ['armup', '다 함께 쌓은 기록이에요. 우리 모두 화이팅!'],
  };
  function greetLine(vi) {
    const st = curStudent();
    const nm = st ? `${esc(st.name)}님` : '친구';
    const t = vi.today;
    const h = t.getHours();
    const dow = t.getDay();
    if (vi.first && !xp) return `처음 왔군요, 반가워요 ${nm}! 오늘은 ${t.getMonth() + 1}월 ${t.getDate()}일 ${DAYS[dow]}요일이에요.`;
    if (dow === 0) return `오늘은 주일이에요, ${nm}! 오후 2시 다윗홀에서 만나요 🙌`;
    if (dow === 6) return `내일은 주일이에요, ${nm}! 찬양 한 번 더 들어 볼까요?`;
    if (vi.streak >= 2) return `${nm}, ${vi.streak}일 연속으로 왔어요! 정말 대단해요 🔥`;
    const hi = h < 11 ? '좋은 아침이에요' : h < 17 ? '반가워요' : h < 21 ? '좋은 저녁이에요' : '늦은 시간에도 왔군요';
    return `${hi}, ${nm}! 오늘은 ${DAYS[dow]}요일, 주일까지 ${7 - dow}일 남았어요.`;
  }
  let guideVisit = null;
  function addGuide() {
    const app = $('#app');
    if (!app || app.querySelector('.yh-guide')) return;
    if (!location.hash || /^#\/?(home|admin|shorts)?$/.test(location.hash)) return;
    const parts = (location.hash || '#home').replace(/^#\/?/, '').split('/');
    let key = parts[0] || 'home';
    if (key === 'books' && parts[1] === 'about') key = 'booksAbout';
    let g = GUIDE[key] || GUIDE.home;
    if (key === 'home' || key === 'me') {
      const A = adventState();
      if (!A.over) {
        const done = A.cur.ms.filter((x) => x.p >= 1).length;
        g = [key === 'home' ? 'heart' : 'cheer', A.next
          ? `🎄 크리스마스 카운트다운 <b>${A.cur.e} ${A.cur.short}</b> 주간이에요! 이번 주 미션 ${done}/${A.cur.ms.length} 완료 · 지금 바로 <a class="yh-go" href="${A.next.href}" ${A.next.act ? `data-adv="${A.next.act}"` : ''}>${A.next.label} ▶</a>`
          : `이번 주 미션을 모두 끝냈어요! 정말 멋져요 🎉 전체 달성률 <b>${A.total}%</b>`];
      }
    }
    if (!guideVisit || guideVisit.who !== who() || dayKey(guideVisit.today) !== dayKey(new Date())) guideVisit = { ...visitInfo(), who: who() };
    const vi = guideVisit;
    const t = vi.today;
    const cards = window.BOOKS_UI ? BOOKS_UI.collectCount() : 0;
    const chips = [
      `<span>📅 ${t.getMonth() + 1}월 ${t.getDate()}일 (${DAYS[t.getDay()]})</span>`,
      vi.streak >= 2 ? `<span class="hot">🔥 ${vi.streak}일 연속</span>` : '',
      `<span>👣 ${vi.total}번째 방문</span>`,
      `<span class="gold">⭐ ${xp} XP</span>`,
      cards ? `<span>🃏 카드 ${cards}장</span>` : '',
    ].join('');
    const fv = store.get('guideFold', null);
    const folded = fv === null ? window.matchMedia('(max-width: 760px)').matches : fv;
    const html = folded ? `
      <aside class="yh-guide folded" aria-label="윤희쌤 안내">
        <button type="button" class="yh-unfold" data-yh-fold="0" aria-expanded="false">
          <img src="assets/yunhee/guide/${g[0]}.webp" alt="" width="34" height="50">
          <span>슈퍼스타 윤희쌤 이야기 보기</span><b>▾</b>
        </button>
        <span class="yh-mini">📅 ${t.getMonth() + 1}/${t.getDate()} (${DAYS[t.getDay()]}) · ⭐ ${xp} XP</span>
      </aside>` : `
      <aside class="yh-guide" aria-label="윤희쌤 안내">
        <img src="assets/yunhee/guide/${g[0]}.webp" alt="슈퍼스타 윤희쌤" width="102" height="150">
        <div class="yh-bubble">
          <p class="yh-hi">${greetLine(vi)}</p>
          <p class="yh-say">${g[1]}</p>
          <div class="yh-chips">${chips}</div>
          <button type="button" class="yh-fold" data-yh-fold="1" aria-expanded="true">접기 ▴</button>
        </div>
      </aside>`;
    const hero = (key === 'home' && app.querySelector('.ab-hero')) || (key === 'books' && app.querySelector('.sb-shelf')) || (key === 'me' && app.querySelector('.resume')) || app.querySelector(':scope > .xtv') || app.querySelector(':scope > .sb-banner');
    if (hero) hero.insertAdjacentHTML('afterend', html);
    else app.insertAdjacentHTML('afterbegin', html);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-yh-fold]');
    if (!b) return;
    store.set('guideFold', b.dataset.yhFold === '1');
    const old = document.querySelector('#app .yh-guide');
    if (old) old.remove();
    addGuide();
  });
  /* 메뉴 페이지마다 맨 위 배너: 왼쪽 밤하늘 글씨 + 오른쪽 그림 (스토리북 배너와 같은 모양) */
  window.yemBanner = ({ img, alt = '', kicker, q, ko, ref = '', title, big = '', tag = 'section' }) => `<${tag} class="sb-banner page ${big ? 'big' : ''}">
      <img class="sb-banner-img" src="assets/banner/${img}.webp" alt="${esc(alt)}" width="900" height="768" fetchpriority="high">
      <div class="sb-banner-t">
        <p class="sb-banner-k">${kicker}</p>
        ${big ? `<h1 class="sb-banner-big">${big}</h1>` : ''}
        <p class="sb-banner-q" lang="en">“${q}”</p>
        <p class="sb-banner-ko">${ko}${ref ? ` <small>${ref}</small>` : ''}</p>
        ${big ? `<p class="sb-banner-pill">${title}</p>` : `<h1>${title}</h1>`}
      </div>
    </${tag}>`;

  /* ---------- 따라다니는 미니 플레이어 ----------
     곡을 듣다가 가사지 · 다른 페이지로 가도 음악이 끊기지 않아요. 화면 아래 작은 막대에서 멈춤 · 재생 · 곡으로 돌아가기.
     (재생 중인 <audio>를 페이지에서 떼어 미니 플레이어로 옮겼다가, 같은 곡 페이지로 돌아오면 다시 넣어요) */
  let floatAudio = null;
  const mini = (() => {
    const el = document.createElement('div');
    el.id = 'mini-player';
    el.hidden = true;
    el.innerHTML = `<div class="mp-hold" hidden></div>
      <a class="rp-thumb mp-thumb" href="#songs" aria-label="곡으로 돌아가기"><img src="" alt=""></a>
      <button type="button" class="mp-pp" aria-label="재생 / 멈춤"></button>
      <a class="mp-t" href="#"><b></b><small>곡으로 돌아가기 ↗</small></a>
      <div class="mp-bar" role="slider" aria-label="재생 위치"><i></i></div>
      <span class="mp-time">0:00</span>
      <button type="button" class="mp-x" aria-label="닫기">✕</button>`;
    document.body.appendChild(el);
    return el;
  })();
  document.addEventListener('play', (e) => { if (e.target && e.target.tagName === 'AUDIO') e.target.dataset.played = '1'; }, true);
  const activeAudio = () => floatAudio || document.querySelector('#app #song-audio');
  const mmss = (t) => `${Math.floor((t || 0) / 60)}:${String(Math.floor((t || 0) % 60)).padStart(2, '0')}`;
  function updateMini() {
    const a = activeAudio();
    const started = a && (!a.paused || a.dataset.played === '1');
    let show = !!(a && started);
    if (show && a !== floatAudio) {
      const r = a.getBoundingClientRect();
      const top = document.querySelector('.topbar');
      const h = top ? top.getBoundingClientRect().bottom : 0;
      show = r.bottom < h + 4 || r.top > window.innerHeight - 60;
    }
    mini.hidden = !show;
    document.documentElement.classList.toggle('has-mini', show);
    if (!show) return;
    mini.querySelector('.mp-pp').innerHTML = a.paused ? '▶' : '❚❚';
    mini.querySelector('.mp-pp').classList.toggle('playing', !a.paused);
    mini.querySelector('.mp-t b').textContent = a.dataset.title || '찬양';
    mini.querySelector('.mp-t').setAttribute('href', a.dataset.back || '#songs');
    mini.querySelector('.mp-thumb').setAttribute('href', a.dataset.back || '#songs');
    const th = mini.querySelector('.mp-thumb img');
    if (a.dataset.thumb && th.getAttribute('src') !== a.dataset.thumb) th.setAttribute('src', a.dataset.thumb);
    mini.querySelector('.mp-bar i').style.width = a.duration ? `${(a.currentTime / a.duration) * 100}%` : '0%';
    mini.querySelector('.mp-time').textContent = `${mmss(a.currentTime)} / ${mmss(a.duration)}`;
  }
  function keepSongPlaying() {
    const a = document.querySelector('#app #song-audio');
    if (!a || a.paused) return;
    a.removeAttribute('id');
    a.controls = false;
    mini.querySelector('.mp-hold').appendChild(a); // 붙였다 떼는 사이에 멈추지 않아요
    floatAudio = a;
  }
  function adoptFloatAudio() {
    const a = document.querySelector('#app #song-audio');
    if (!floatAudio || !a) return;
    if (floatAudio.src === a.src) {
      floatAudio.controls = a.hasAttribute('controls');
      a.replaceWith(floatAudio);
      floatAudio.id = 'song-audio';
      floatAudio = null;
    }
    updateMini();
  }
  function closeMini() {
    if (floatAudio) { floatAudio.pause(); floatAudio.remove(); floatAudio = null; }
    else { const a = activeAudio(); if (a) a.pause(); }
    mini.hidden = true;
    document.documentElement.classList.remove('has-mini');
  }
  mini.addEventListener('click', (e) => {
    const a = activeAudio();
    if (e.target.closest('.mp-x')) return closeMini();
    if (!a) return;
    if (e.target.closest('.mp-pp')) { if (a.paused) a.play().catch(() => {}); else a.pause(); return; }
    const bar = e.target.closest('.mp-bar');
    if (bar && a.duration) { const r = bar.getBoundingClientRect(); a.currentTime = ((e.clientX - r.left) / r.width) * a.duration; }
  });
  document.addEventListener('play', (e) => {
    const a = e.target;
    if (floatAudio && a !== floatAudio) { floatAudio.pause(); floatAudio.remove(); floatAudio = null; }
    if (a.id === 'song-audio') {
      const song = songOf(currentNo);
      a.dataset.title = song ? `${currentNo ? '#' + currentNo + ' ' : ''}${song.title}` : '찬양';
      a.dataset.back = location.hash;
      a.dataset.thumb = `assets/banner/song-${currentNo}.webp`;
    }
    updateMini();
  }, true);
  ['pause', 'timeupdate', 'ended', 'loadedmetadata'].forEach((ev) => document.addEventListener(ev, (e) => { if (e.target === activeAudio()) updateMini(); }, true));
  window.addEventListener('scroll', () => { if (activeAudio()) updateMini(); }, { passive: true });

  window.addEventListener('hashchange', route);
  (() => {
    let lastY = window.scrollY, ticking = false;
    const root = document.documentElement;
    const upd = () => {
      ticking = false;
      const y = window.scrollY;
      if (y < 80 || y < lastY - 6) root.classList.remove('bars-hide');
      else if (y > lastY + 6) root.classList.add('bars-hide');
      if (Math.abs(y - lastY) > 6) lastY = y;
    };
    window.addEventListener('scroll', () => { if (!ticking) { ticking = true; setTimeout(upd, 60); } }, { passive: true });
    window.addEventListener('hashchange', () => root.classList.remove('bars-hide'));
  })();

  /* ---------- 홈: 간단한 메뉴 화면 ---------- */
  /* 달력 → 찬양 묶음: 1~5월 = 1~5번째 묶음, 8~12월 = 1~5번째 묶음 (20곡 반복) */
  /* 이번 달 찬양: 5묶음(20곡)이 매달 하나씩 돌아요. 2026년 11월 = #13-16, 12월 = #17-20, 1월 = #1-4, 2월 = #5-8 … (빈 달 없이 계속) */
  // 윤희쌤 계획표 (2026-11-29): 11월 #13-16 · 12월 예배 찬양 4곡(#17 · #24 특송 · #18 · #23) · 1월 #1-4 · 2월 #5-8 · 3월 #9-12 · 4월 #13-16 · 5월 #17-20 · 6월 베스트 찬양
  // 2027년 7월부터 다시 #1-4 → #5-8 → … (한 달에 4곡씩 계속 돌아요)
  const SONG_PLAN = [['2026-11', 'nov'], ['2026-12', 'bonus'], ['2027-01', 'aug'], ['2027-02', 'sep'], ['2027-03', 'oct'], ['2027-04', 'nov'], ['2027-05', 'dec'], ['2027-06', 'best'],
    ...Array.from({ length: 24 }, (_, k) => { const d = new Date(2027, 6 + k, 1); return [`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`, ['aug', 'sep', 'oct', 'nov', 'dec'][k % 5]]; })];
  const ymOf = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const monthLabel = (ym, now = new Date()) => { const [y, m] = ym.split('-').map(Number); return y === now.getFullYear() ? `${m}월` : `${y}년 ${m}월`; };
  // 이 묶음을 부르는 달들 (지난 달은 빼고)
  // 앞으로 1년 안에 이 묶음을 부르는 달 (지난 달은 빼고)
  const monthsOfSet = (id, now = new Date()) => { const end = ymOf(new Date(now.getFullYear() + 1, now.getMonth(), 1)); return SONG_PLAN.filter(([ym, s]) => s === id && ym >= ymOf(now) && ym < end).map(([ym]) => monthLabel(ym, now)); };
  function currentSetFor(date = new Date()) {
    const m = date.getMonth() + 1;
    const hit = SONG_PLAN.find(([ym]) => ym === ymOf(date));
    if (hit) return { month: m, set: hit[1] === 'best' ? null : SETS.find((s) => s.id === hit[1]), best: hit[1] === 'best' };
    // 계획표 밖의 달: 20곡이 한 달에 4곡씩 돌아요
    const months = date.getFullYear() * 12 + (m - 1) - (2026 * 12 + 10);
    const ROT = SETS.filter((s) => s.id !== 'bonus');
    const idx = (((months + 3) % ROT.length) + ROT.length) % ROT.length;
    return { month: m, set: ROT[idx] };
  }
  function nextSetFor(date = new Date()) { return currentSetFor(new Date(date.getFullYear(), date.getMonth() + 1, 1)); }
  // 찬양 묶음 이름 앞에 부르는 달 (예: "11월 #13-16 찬양곡") — 메뉴 · 묶음 화면 · 곡 화면 어디서나
  SETS.forEach((s) => { const hit = SONG_PLAN.find(([ym, id]) => id === s.id && ym >= ymOf(new Date())); if (hit) s.name = s.id === 'bonus' ? `${Number(hit[0].slice(5))}월 예배 찬양 · 성탄 특별곡` : `${Number(hit[0].slice(5))}월 ${s.tag} 찬양곡`; });

  const pilsaPic = (n) => `assets/pilsa/pilsa_${String(n).padStart(3, '0')}.png`;

  /* ---------- 레벨: XP가 쌓이면 내 성경 친구가 자라요 ---------- */
  const LEVELS = [[0, '새싹 찬양이'], [60, '찬양 친구'], [150, '말씀 탐험가'], [300, '찬양 용사'], [500, '빛의 친구'],
    [800, '찬양 리더'], [1200, '말씀 지킴이'], [1700, '슈퍼스타']];
  function levelOf(x) {
    let i = 0;
    LEVELS.forEach(([min], k) => { if (x >= min) i = k; });
    const next = LEVELS[i + 1];
    const base = LEVELS[i][0];
    return { lv: i + 1, title: LEVELS[i][1], next: next ? next[0] - x : 0, pct: next ? Math.round(((x - base) / (next[0] - base)) * 100) : 100, max: !next };
  }

  /* ---------- 슈퍼스타 캐릭터: 성경 이야기대로 자라요 (레벨 → 4단계 진화) + 옷장 (공부하면 아이템) ----------
     진화 그림은 assets/evo/<id>-<단계>.webp 가 생기면 그 그림을, 없으면 지금 인물 그림을 보여 줘요. */
  const STARS = [
    { id: 'david', name: '다윗', fun: '양치기 소년이 왕이 되기까지', st: ['양치는 소년', '수금 연주자', '물맷돌 용사', '이스라엘의 왕'], ref: '사무엘상 16–17장' },
    { id: 'jonah', name: '요나', fun: '도망쳤다가 돌아온 선지자 😂', st: ['도망가는 요나', '물고기 뱃속에서', '해변에 툭!', '니느웨 전도자'], ref: '요나 1–3장' },
    { id: 'joseph-ot', name: '요셉', fun: '꿈꾸는 소년에서 총리까지', st: ['채색옷 소년', '구덩이 속에서도', '꿈 해석가', '이집트 총리'], ref: '창세기 37–41장' },
    { id: 'moses', name: '모세', fun: '갈대상자 아기에서 지도자로', st: ['갈대상자 아기', '이집트 왕자', '광야의 목자', '홍해를 가른 지도자'], ref: '출애굽기 2–14장' },
    { id: 'esther', name: '에스더', fun: '용기를 낸 왕비', st: ['시골 소녀', '왕비 후보', '페르시아 왕비', '백성을 구한 용기'], ref: '에스더 2–8장' },
    { id: 'samuel', name: '사무엘', fun: '"말씀하소서" 성전 꼬마', st: ['성전 꼬마', '부르심을 들은 아이', '말씀 전하는 소년', '이스라엘의 선지자'], ref: '사무엘상 1–3장' },
  ];
  const FACES = [[1, '두근두근'], [3, '방긋'], [5, '활짝'], [7, '감동'], [8, '슈퍼스타 ✨']];
  /* 옷장: 슬롯마다 3단계. need = 이만큼 하면 생겨요 */
  const WEAR = [
    { slot: 'robe', ico: '👕', name: '옷', how: '찬양 STAGE 1 단어 파워 끝낸 곡', unit: '곡', items: [[1, '🧥', '채색옷', '창세기 37:3'], [4, '💙', '제자의 푸른 옷', '마가복음 1:17'], [8, '💜', '왕의 보라 옷', '요한계시록 19:16']] },
    { slot: 'head', ico: '👑', name: '머리', how: '4단계 모두 끝낸 MASTER 곡', unit: '곡', items: [[1, '🎀', '찬양 머리띠', '시편 150:6'], [3, '🌿', '기쁨의 화관', '이사야 61:3'], [6, '👑', '의의 면류관', '디모데후서 4:8']] },
    { slot: 'glow', ico: '✨', name: '빛', how: '외운 말씀', unit: '구절', items: [[1, '✨', '반짝반짝', '마태복음 5:16'], [4, 'img:lamp', '말씀 등불', '시편 119:105'], [8, '🌟', '세상의 빛', '마태복음 5:14']] },
    { slot: 'hand', ico: '🎒', name: '소품', how: '모은 바이블 포토카드', unit: '장', items: [[5, 'img:scroll', '두루마리', '누가복음 4:17'], [15, 'img:crook', '목자 지팡이', '시편 23:4'], [30, 'img:gifts', '왕께 드린 선물', '마태복음 2:11']] },
    { slot: 'feet', ico: '🩴', name: '신발', how: '연속 방문', unit: '일', items: [[2, '🩴', '나들이 샌들', '누가복음 10:1'], [5, '👟', '달리기 신발', '히브리서 12:1'], [10, '🌈', '복음의 신', '에베소서 6:15']] },
  ];
  function starStats() {
    const all = [...SONGS];
    const words = all.filter((x) => progress[`${x.no}:1`]).length;
    const master = all.filter((x) => progress[`${x.no}:complete`]).length;
    const verses = Object.keys(progress).filter((k) => /^v:/.test(k) && progress[k]).length;
    const cards = Object.keys(store.get('cards:' + who(), {})).length;
    const v = store.get('visit:' + who(), { days: [] });
    const set = new Set(v.days); let streak = 0; const d = new Date();
    while (set.has(dayKey(d))) { streak++; d.setDate(d.getDate() - 1); }
    return { robe: words, head: master, glow: verses, hand: cards, feet: streak };
  }
  const itemIco = (ic, cls = '') => (ic.startsWith('img:') ? `<img class="wi-img ${cls}" src="assets/evo/${ic.slice(4)}.webp" alt="">` : `<span class="wi-emo ${cls}">${ic}</span>`);
  function starRoomHTML(s, L) {
    const myStar = store.get('star:' + who(), null) || (STARS.find((x) => s && s.avatar === 'p:' + x.id) || STARS[0]).id;
    const C = STARS.find((x) => x.id === myStar) || STARS[0];
    const stage = Math.min(4, Math.ceil(L.lv / 2));
    const face = FACES.filter(([lv]) => L.lv >= lv).pop()[1];
    const stats = starStats();
    const wearSel = store.get('wear:' + who(), {});
    const worn = {};
    const closet = WEAR.map((w) => {
      const have = stats[w.slot];
      const got = w.items.filter(([need]) => have >= need);
      const pick = wearSel[w.slot] !== undefined ? wearSel[w.slot] : got.length - 1;
      if (pick >= 0 && got[pick]) worn[w.slot] = got[pick];
      const nextIt = w.items.find(([need]) => have < need);
      return `<div class="wr-slot"><p class="wr-h"><span>${w.ico} ${w.name}</span><small>${w.how} <b>${have}${w.unit}</b>${nextIt ? ` · 다음까지 ${nextIt[0] - have}${w.unit}` : ' · 모두 모았어요!'}</small></p>
        <div class="wr-items">${w.items.map(([need, ic, nm, ref], i) => {
          const ok = have >= need;
          const on = ok && worn[w.slot] && worn[w.slot][2] === nm;
          return `<button type="button" class="wr-it ${ok ? 'ok' : 'lock'} ${on ? 'on' : ''}" ${ok ? `data-wear="${w.slot}:${i}"` : 'disabled'} title="${esc(ref)}">
            ${itemIco(ic)}<b>${esc(nm)}</b><small>${ok ? esc(ref) : `🔒 ${need}${w.unit}`}</small></button>`;
        }).join('')}</div></div>`;
    }).join('');
    const path = C.st.map((nm, i) => `<li class="${i + 1 < stage ? 'done' : i + 1 === stage ? 'now' : 'lock'}"><span class="evo-img"><img src="assets/evo/${C.id}-${i + 1}.webp" onerror="this.onerror=null;this.src='assets/people/img/${C.id}.webp'" alt=""></span><b>${i + 1}단계</b><small>${esc(nm)}</small><em>Lv.${i * 2 + 1}~</em></li>`).join('');
    const wornHTML = Object.entries(worn).map(([slot, it]) => `<span class="wo wo-${slot}" title="${esc(it[2])}">${itemIco(it[1])}</span>`).join('');
    return `
      <h2 class="menu-sec">🌟 나의 슈퍼스타 캐릭터</h2>
      <section class="star-room">
        <div class="sr-stage">
          <div class="sr-char ${worn.glow ? 'glow' + (WEAR[2].items.findIndex((x) => x[2] === worn.glow[2]) + 1) : ''}">
            <img class="sr-img" src="assets/evo/${C.id}-${stage}.webp" onerror="this.onerror=null;this.src='assets/people/img/${C.id}.webp'" alt="${esc(C.name)} ${stage}단계">
            ${wornHTML}
            <span class="sr-lv">Lv.${L.lv}</span>
          </div>
          <span class="sr-globe" aria-hidden="true"></span>
        </div>
        <div class="sr-info">
          <p class="sr-k">${esc(L.title)} · 표정 <b>${face}</b></p>
          <h3>${s ? esc(s.name) + '의 ' : ''}${esc(C.name)} <em>${stage}단계 · ${esc(C.st[stage - 1])}</em></h3>
          <p class="sr-fun">${esc(C.fun)} · ${esc(C.ref)}</p>
          <div class="me-bar"><i style="width:${L.pct}%"></i></div>
          <p class="me-xp">누적 <b>${xp} XP</b> · ${L.max ? '최고 레벨이에요! 🎉' : `다음 레벨까지 <b>${L.next} XP</b>`}${stage < 4 ? ` · <b>${stage + 1}단계 진화</b>는 Lv.${stage * 2 + 1}` : ''}</p>
          <ol class="evo-path">${path}</ol>
          <details class="sr-pick"><summary>캐릭터 바꾸기 · 6명 중에서 골라요</summary>
            <div class="sr-picks">${STARS.map((x) => `<button type="button" class="sr-p ${x.id === C.id ? 'on' : ''}" data-star="${x.id}"><img src="assets/people/img/${x.id}.webp" alt=""><b>${esc(x.name)}</b><small>${esc(x.fun)}</small></button>`).join('')}</div></details>
        </div>
      </section>
      <section class="wardrobe">
        <div class="wr-top"><h3>👗 나의 옷장</h3><p>공부할수록 성경 속 아이템이 생겨요. 생긴 아이템을 누르면 입혀 볼 수 있어요.</p></div>
        ${closet}
        <details class="me-how"><summary>경험치 얻는 법</summary><ul>
          <li>찬양 한 곡의 단계 하나 끝내기 <b>+10</b></li><li>찬양 한 곡 4단계 모두 끝내기 <b>+50</b></li>
          <li>말씀 한 구절 외우기 <b>+20</b></li><li>스토리북에서 새 포토카드 얻기 <b>+5</b></li><li>칭찬하는 말 외우기 <b>+5</b></li></ul></details>
      </section>`;
  }
  document.addEventListener('click', (e) => {
    const st = e.target.closest('[data-star]');
    if (st) { store.set('star:' + who(), st.dataset.star); if ((location.hash || '').startsWith('#me')) route(); return; }
    const w = e.target.closest('[data-wear]');
    if (w) {
      const [slot, i] = w.dataset.wear.split(':');
      const sel = store.get('wear:' + who(), {});
      sel[slot] = sel[slot] === Number(i) ? -1 : Number(i);
      store.set('wear:' + who(), sel);
      const y = window.scrollY; route(); window.scrollTo(0, y);
    }
  });

  /* ---------- 내 공부방 ---------- */
  function renderMe() {
    const s = curStudent();
    const L = levelOf(xp);
    const avatar = s ? s.avatar : AVATARS[0];
    const cur = currentSetFor();
    const set = cur.set || SETS[0];
    const nextNo = set.songs.find((no) => !STAGES.every((st) => isDone(no, st.id))) || set.songs[0];
    const doneCount = set.songs.filter((no) => STAGES.every((st) => isDone(no, st.id))).length;
    const SB = window.STORYBOOKS || { books: {} };
    const lastBook = store.get('lastBook:' + who(), null);
    const lb = lastBook && SB.books[lastBook.bk];
    const firstBook = Object.values(SB.books)[0];
    const cardsGot = Object.keys(store.get('cards:' + who(), {})).length;
    const cardsAll = window.BOOKS_UI ? BOOKS_UI.collectCount() : 0;
    const today = new Date().toISOString().slice(0, 10);
    const notices = (window.YEM_NOTICE || []).filter((n) => !n.until || n.until >= today);
    const A = adventState();
    const songPct = Math.round((doneCount / set.songs.length) * 100);
    const cardPct = cardsAll ? Math.round((cardsGot / cardsAll) * 100) : 0;
    const bk = lb || firstBook;
    const vdays = new Set(store.get('visit:' + who(), { days: [] }).days);
    const dk = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    let streak = 0;
    for (const d = new Date(); vdays.has(dk(d)); d.setDate(d.getDate() - 1)) streak++;
    const week = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - 6 + i); return d; });
    const DN = ['일', '월', '화', '수', '목', '금', '토'];
    const dots = set.songs.map((no) => `<i class="dot s${STAGES.filter((st) => isDone(no, st.id)).length}" title="#${no}"></i>`).join('');
    const todo = !A.over && A.next ? A.next : { label: `#${nextNo} ${esc(songOf(nextNo).title)} 불러 보기`, href: `#listen/${set.id}/${nextNo}` };
    $('#app').innerHTML = `
      ${window.yemBanner({ img: 'me', alt: '어린 예수님이 어린양과 함께 즐겁게 뛰어가는 그림', kicker: 'MY STUDY ROOM', q: 'Jesus grew in wisdom and stature.', ko: '“예수는 지혜와 키가 자라가며”', ref: '누가복음 2:52', big: `${s ? esc(s.name) + '의' : '내'}<br><em>공부방</em>`, title: '🌱 오늘도 한 뼘 자라요 · 라운지 · 기록 · 카드' })}
      <div class="ld-root ld-me-slot" id="me-lounge"></div>

      <section class="dash" aria-label="나의 성장 그래프">
        <div class="dash-hero">
          <div class="dash-ring big" style="--p:${L.pct}"><img src="${art(avatar)}" alt=""><em>Lv.${L.lv}</em></div>
          <div class="dash-who"><small>MY GROWTH · 나의 성장</small><b>${s ? esc(s.name) : '친구'} · ${esc(L.title)}</b>
            <div class="dash-xp"><i style="width:${L.pct}%"></i><span>⭐ ${xp} XP</span></div>
            <p>${L.max ? '최고 레벨이에요! 정말 멋져요' : `다음 레벨까지 <b>${L.next} XP</b> 남았어요`}</p></div>
          <button type="button" class="dash-sw" id="me-who">${s ? '친구 바꾸기' : '내 이름 등록'}</button>
        </div>
        <a class="dash-go" href="${todo.href}" ${todo.act ? `data-adv="${todo.act}"` : ''}><small>오늘 할 일</small><b>${todo.label}</b><span aria-hidden="true">▶</span></a>
        <div class="dash-grid">
          <a class="dash-t" href="#listen/${set.id}/${nextNo}"><span class="dash-ring" style="--p:${songPct}"><b>${doneCount}<small>/${set.songs.length}</small></b></span>
            <b>${cur.month}월 찬양 완주</b><small>다음 곡 #${nextNo}</small><span class="dash-dots">${dots}</span></a>
          <a class="dash-t" href="#board"><span class="dash-ring c2" style="--p:${cardPct}"><b>${cardsGot}<small>/${cardsAll}</small></b></span>
            <b>바이블 포토카드</b><small>${cardPct}% 모았어요</small></a>
          <a class="dash-t" href="${lb ? `#book/${lb.bk}/${lastBook.page}` : bk ? `#book/${bk.bk}` : '#books'}">${bk && bk.cover ? `<img class="dash-cover" src="${bk.cover}" alt="" loading="lazy">` : ''}
            <b>${lb ? `Book ${lb.bk} 이어 읽기` : '스토리북 시작'}</b><small>${lb ? `${lastBook.page}쪽부터` : '예수님 탄생 이야기'}</small></a>
          <div class="dash-t"><span class="dash-big">${streak}<small>일</small></span><b>연속 방문</b>
            <ol class="dash-week">${week.map((d) => `<li class="${vdays.has(dk(d)) ? 'on' : ''}"><i></i><small>${DN[d.getDay()]}</small></li>`).join('')}</ol></div>
        </div>
      </section>

      ${resumeHTML()}
      ${adventHTML(false, true)}
      ${starRoomHTML(s, L)}

      ${notices.length ? `<h2 class="menu-sec">📢 공지사항</h2>
      <section class="me-notice">${notices.map((n) => `<article><span class="me-tag">${esc(n.tag || '공지')}</span><b>${esc(n.title)}</b><p>${esc(n.body || '')}</p></article>`).join('')}</section>` : ''}
      <p class="dash-links"><a href="#people">성경 인물 카드</a><a href="#addhome">홈 화면에 YEM 앱 만들기</a><span>기록은 이 기기에만 저장돼요</span></p>`;
    $('#app').onclick = (e) => { if (e.target.closest('#me-who')) openStudents(); };
    if (window.LEADERS && LEADERS.meCard) LEADERS.meCard($('#me-lounge'));
  }

  function renderHome() {
    const cur = currentSetFor();
    const curSet = cur.set || SETS[0];
    const SB = window.STORYBOOKS || { series: [], books: {} };
    const sbReady = SB.series.filter((s) => s.ready).length;
    const card = (m) => `<a class="menu-card" href="${m.href}">${m.pic ? `<span class="menu-art menu-crowd">${m.pic}</span>` : m.art ? `<img class="menu-art" src="${art(m.art)}" alt="">` : `<span class="menu-ico">${m.ico}</span>`}<b>${m.t}</b><small>${m.d}</small></a>`;
    const praise = [
      { href: '#songs', art: 'p:david', ico: '📁', t: '한 곡씩 불러요', d: '1번부터 22번까지 곡을 골라 듣고 따라 불러요' },
      { href: '#months', art: 'p:miriam', ico: '📁', t: '월별로 불러요', d: `이번 달은 ${cur.month}월 찬양이에요` },
      { href: '#words', art: 'p:isaiah', ico: '📁', t: '단어를 배워요', d: '찬양 단어 · 하나님·예수님 · 성경 인물 · 성경 책' },
      { href: '#sentences', art: 'p:peter', ico: '📁', t: '문장을 배워요', d: '가사 한 줄마다 원어민 발음 듣기' },
      { href: '#verses', art: 'p:samuel', ico: '📖', t: '말씀 암송', d: '찬양마다 한 구절씩 외워요' },
    ].map(card).join('');
    const story = [
      { href: '#books', ico: '📚', t: 'YEM 바이블 스토리북', d: `그림책 ${sbReady}권 · 원어민이 영어로 읽어 줘요`,
        pic: SB.books['1'] ? `<span class="crowd-books">${Object.values(SB.books).slice(0, 3).map((b) => `<img src="${b.cover}" alt="" loading="lazy">`).join('')}</span>` : '' },
      { href: '#people', art: '', ico: '🙋', t: '성경 인물 카드', d: `구약·신약 ${window.PEOPLE.length}명 · 이름 듣기 · 그림 속 이야기`, pic: PEOPLE_ART.crowd(['noah', 'moses', 'jesus', 'esther', 'paul']) },
      { href: '#board', ico: '📒', t: '내 기록 · 카드첩', d: `스토리북 바이블 포토카드 모으기 · 찬양 기록`,
        pic: `<span class="crowd-cards">${['mary-mother', 'jesus', 'gabriel'].map((id) => `<img src="assets/people/img/${id}.webp" alt="" loading="lazy">`).join('')}</span>` },
    ].map(card).join('');
    const menu = `
      <h2 class="ab-sec" id="learn">🎧 찬양 배우기 <small>THE 20 JOURNEY · 20 Songs of Faith &amp; Praise</small></h2>
      <section class="ab-ccm">
        <p>매달 네 곡씩 20곡의 영어 찬양(해외 CCM)을 마음에 새겨요. 11월 #13-16 · 12월 예배 찬양 4곡(#17 · #24 특송 · #18 · #23) · 1월 #1-4 · 2월 #5-8 · 3월 #9-12 · 4월 #13-16 · 5월 #17-20, 6월에는 베스트 찬양을 불러요.
          1 · 2주차에는 화면을 보며 함께 부르고, 3 · 4주차에는 가사를 외워 회중을 바라보며 담대히 찬양해요. 집에서도 듣고, 따라 부르고, 단어와 문장까지 익혀 보세요!</p>
        <a class="btn" href="#listen/${curSet.id}/${curSet.songs[0]}">🎤 ${cur.month}월 찬양 시작</a>
      </section>
      <div class="menu-grid">${praise}</div>
      <h2 class="ab-sec">📖 성경 이야기 <small>BIBLE STORIES · 그림 속으로 들어가요</small></h2>
      <div class="sp-grid">${storyPosters(SB, sbReady)}</div>`;
    $('#app').innerHTML = `
      ${window.YH_SCENES ? YH_SCENES.slider() : ''}
      ${window.ADDHOME ? ADDHOME.homeHTML() : ''}
      ${window.SHORTS ? '<a class="shorts-cta" href="#shorts"><span class="play">▶</span><span><b>예수님 쇼츠 틀기</b><small>한 번 누르면 예수님 이야기가 쭉~ 이어져요</small></span></a>' : ''}
      ${window.GIFT ? GIFT.html() : ''}
      <a class="tk-home" href="#tuksong"><img src="assets/tuksong/v1.webp" alt=""><span><b>🎤 YEM 특송 · Mary, Did You Know?</b><small>12/25 크리스마스 봉헌송 · 연습 영상 · 가사 · 연습 도장판</small></span><em>연습하기 ▶</em></a>
      ${resumeHTML('pill')}
      ${window.BOOKS_UI && BOOKS_UI.homeTop ? BOOKS_UI.homeTop() : ''}
      ${window.ABOUT ? ABOUT.html({ set: cur.set || curSet, month: cur.month }) : ''}
      ${stageHTML()}`;
  }

  /* 홈 · 성경 이야기: 우리 그림 배경 위에 캐릭터가 올라선 포스터 카드 */
  function storyPosters(SB, sbReady) {
    const ppl = (ids) => ids.map((id) => `<img src="assets/people/img/${id}.webp" alt="" loading="lazy">`).join('');
    const books = Object.values(SB.books || {}).slice(0, 3).map((b) => `<img src="${(b.ebook && b.ebook[0]) || b.cover}" alt="" loading="lazy">`).join('');
    const P = [
      { href: '#books', bg: 'cover-sky', cls: 'books', art: `<span class="sp-books">${books}</span>`, k: 'BIBLE STORY BOOKS',
        t: 'YEM 바이블 스토리북', d: `그림책 ${sbReady}권 · 원어민이 영어로 읽어 줘요`, go: '책 펼치기' },
      { href: '#people', bg: 'glory-sky', cls: 'people', art: `<span class="sp-ppl">${ppl(['noah', 'moses', 'jesus', 'esther', 'paul'])}</span>`, k: 'PEOPLE OF FAITH',
        t: '성경 인물 카드', d: `구약 · 신약 ${window.PEOPLE.length}명 · 이름 듣기 · 그림 속 이야기`, go: '인물 만나기' },
      { href: '#board', bg: 'bethlehem-town', cls: 'cards', art: `<span class="sp-cards">${ppl(['mary-mother', 'jesus', 'gabriel'])}</span>`, k: 'MY CARD ALBUM',
        t: '내 기록 · 카드첩', d: '스토리북 바이블 포토카드 모으기 · 찬양 기록', go: '카드첩 열기' },
    ];
    return P.map((p) => `
      <a class="sp-card ${p.cls}" href="${p.href}">
        <span class="sp-scene" style="background-image:url(assets/bg/${p.bg}.webp)">${p.art}</span>
        <span class="sp-body"><small>${p.k}</small><b>${p.t}</b><span>${p.d}</span><i>${p.go} →</i></span>
      </a>`).join('');
  }

  /* 홈 맨 아래: 너의 무대는 세계야! */
  function stageHTML() {
    const L = [['moses', -3], ['esther', -2], ['david', -1], ['mary-mother', 1], ['peter', 2], ['paul', 3]];
    const ppl = L.map(([id, x]) => `<img class="w-friend" src="assets/people/img/${id}.webp" alt="" loading="lazy" style="--x:${x}">`).join('');
    const hello = [['Hello!', 8, 22], ['Olá!', 84, 18], ['안녕!', 16, 58], ['Hola!', 88, 52], ['Bonjour!', 6, 86], ['こんにちは!', 80, 84]]
      .map(([t, x, y], i) => `<span class="w-hi" style="left:${x}%;top:${y}%;--d:${i * .6}s">${t}</span>`).join('');
    return `
      <section class="world" aria-label="너의 무대는 세계야">
        <div class="world-sky" aria-hidden="true">${hello}</div>
        <div class="world-in">
          <p class="world-k">✦ YOUR STAGE IS THE WORLD ✦</p>
          <h2>너의 무대는 <em>세계</em>야!</h2>
          <p class="world-v" lang="en">“I can do all this through him who gives me strength.”</p>
          <p class="world-ko">주님이 함께하시니, 우리는 할 수 있어요 · 빌립보서 4:13</p>
          <div class="world-btns"><a class="hud-go" href="#songs">🎤 오늘의 찬양 부르기</a><a class="world-ghost" href="#books">📖 스토리북 읽기</a><a class="world-ghost" href="#addhome">📲 홈 화면에 앱 만들기</a></div>
        </div>
        <div class="world-ground" aria-hidden="true">
          <span class="globe"></span>
          ${ppl}
          <img class="w-yh" src="assets/yunhee/guide/mic.webp" alt="" loading="lazy">
        </div>
        <div class="world-info">
          <span>🕑 매주 주일 오후 2시</span><span>📍 인천영락교회 2층 다윗홀</span><span>💬 담당 · 문새럴 목사님</span>
        </div>
      </section>`;
  }

  /* 한 곡씩 듣기: 1~22번 목차 */
  function renderSongs() {
    const toc = [...SONGS, PRAYER].map((x) => {
      const s = setOfSong(x.no);
      const c = conceptOf(s.id);
      return `<a class="toc-item" href="#listen/${s.id}/${x.no}" style="--c:${c.c}">
        <span class="toc-no">${x.no === 0 ? '🕊️' : x.no}</span>
        <span class="toc-t"><b>${esc(x.title)}</b><small>${esc(x.ko)}</small></span></a>`;
    }).join('');
    $('#app').innerHTML = `
      ${window.yemBanner({ img: 'songs', alt: '언덕 위 무대에서 성경 인물들과 천사들이 함께 찬양하는 그림', kicker: 'YEM PRAISE SONGS', q: 'Sing to the LORD a new song!', ko: '“새 노래로 여호와께 노래하라”', ref: '시편 96:1', big: '찬양<br><em>한 곡씩 듣기</em>', title: '🎧 <em>22곡</em> · 곡을 누르면 바로 들어요' })}
      ${songRadioHTML()}
      <div class="toc toc-big">${toc}</div>`;
  }

  /* 찬양 전체 연속 듣기: 올린 곡을 차례로 (아래 막대에 지금 나오는 곡의 작은 배너) */
  function songRadioList(nos) {
    return nos.map((no) => {
      const x = songOf(no);
      const st = setOfSong(no);
      return x && !x.pending && { src: encodeURI(audioOf(no)), label: `${no ? '#' + no + ' ' : ''}${x.title}`, sub: x.ko, thumb: `assets/banner/song-${no}.webp`, href: `#listen/${st.id}/${no}` };
    }).filter(Boolean);
  }
  function songRadioHTML() {
    if (!window.AUDIO_ENABLED) return '';
    const cur = currentSetFor();
    const set = cur.set || SETS[0];
    return `
      <section class="radio-box song" aria-label="찬양 전체 연속 듣기">
        <div class="radio-h"><p class="radio-k">🎧 PLAY ALL · 연속 듣기</p>
          <h3>찬양을 <em>쭉~</em> 이어서 들어요</h3>
          <p>한 번 틀어 두면 다음 곡으로 저절로 넘어가요. 아래 막대에 지금 나오는 곡의 그림과 제목이 보여요.</p></div>
        <div class="radio-btns">
          <button type="button" class="radio-go both" data-song-radio="all"><span>🎶</span><b>전체 ${SONGS.length + 1}곡</b><small>#1부터 주기도문까지</small></button>
          <button type="button" class="radio-go" data-song-radio="month"><span>📅</span><b>${cur.month}월 찬양</b><small>이번 달 ${set.songs.length}곡 (${esc(set.tag || set.name)})</small></button>
          <button type="button" class="radio-go" data-song-radio="shuffle"><span>🔀</span><b>섞어 듣기</b><small>순서를 바꿔 새롭게</small></button>
        </div>
      </section>`;
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-song-radio]');
    if (!b || !window.YEM_RADIO) return;
    const all = [...SONGS.map((x) => x.no), 0];
    const cur = currentSetFor();
    const kind = b.dataset.songRadio;
    let nos = all;
    if (kind === 'month') nos = (cur.set || SETS[0]).songs;
    if (kind === 'shuffle') nos = [...all].sort(() => Math.random() - 0.5);
    if (kind === 'from') { const i = all.indexOf(Number(b.dataset.from)); nos = i > 0 ? [...all.slice(i), ...all.slice(0, i)] : all; }
    if (kind === 'set') nos = (ALL_SETS.find((x) => x.id === b.dataset.set) || SETS[0]).songs;
    const pa = document.querySelector('#app #song-audio'); if (pa && !pa.paused) pa.pause();
    YEM_RADIO.start(songRadioList(nos), kind === 'month' ? `🎧 ${cur.month}월 찬양 연속 듣기` : kind === 'shuffle' ? '🔀 찬양 섞어 듣기' : kind === 'set' ? '🔁 이 묶음 이어 듣기' : '🎧 찬양 전곡 이어 듣기', 1500);
  });

  /* 월별로 듣기: 묶음 카드 */
  function renderMonths() {
    const cur = currentSetFor();
    const nxt = nextSetFor();
    const ORDER = [...new Set([...SONG_PLAN.filter(([ym]) => ym >= ymOf(new Date())).map(([, id]) => id), ...ALL_SETS.map((s) => s.id)])];
    const sets = ORDER.map((id) => {
      if (id === 'best') {
        const mm = monthsOfSet('best');
        return `<div class="card set-card best-card"><div class="set-top"><span class="tag">BEST</span></div>
          <div class="month-chips">${mm.map((x) => `<span>${x}</span>`).join('')}</div>
          <h3>베스트 찬양</h3><div class="concept">1년 동안 부른 찬양 중 가장 사랑한 곡</div><p class="ph">🗳️ 5월 첫째 주에 다 함께 투표로 정해요!</p></div>`;
      }
      const s = ALL_SETS.find((x) => x.id === id); if (!s) return '';
      const p = setProgress(s); const c = conceptOf(s.id);
      const isNow = cur.set && s.id === cur.set.id;
      const isNext = !isNow && nxt.set && s.id === nxt.set.id;
      const mm = monthsOfSet(s.id);
      const list = s.songs.map((no) => `<li>${esc(songOf(no).title)}</li>`).join('');
      return `<a class="card set-card ${isNow ? 'now' : ''}" href="#set/${s.id}" style="--c:${c.c}">
        <img class="mascot" src="${art(c.mascot)}" alt="">
        <div class="set-top"><span class="tag">${s.tag}</span><span class="pct">${p}%</span></div>
        ${isNow ? '<span class="now-badge">이번 달</span>' : isNext ? '<span class="now-badge next">다음 달</span>' : ''}
        ${mm.length ? `<div class="month-chips">${mm.map((x) => `<span>${x}</span>`).join('')}</div>` : ''}
        <h3>${s.name}</h3><div class="concept">${c.title}</div><ul>${list}</ul>
        <div class="bar"><i style="width:${p}%"></i></div></a>`;
    }).join('');
    const hero = (lab, x, isNext) => (x.set ? `<a class="month-hero ${isNext ? 'next' : ''}" href="#set/${x.set.id}" style="--c:${conceptOf(x.set.id).c}">
        <span class="mh-k">${lab}</span><b>${x.month}월 ${x.set.id === 'bonus' ? '예배 찬양' : '찬양'} <em>${x.set.tag}</em></b>
        <small>${x.set.songs.map((no) => esc(songOf(no).title)).join(' · ')}</small><span class="mh-go">${isNext ? '미리 듣기 →' : '바로 듣기 →'}</span></a>`
      : `<div class="month-hero best"><span class="mh-k">${lab}</span><b>${x.month}월 · 베스트 찬양</b><small>1년 동안 가장 사랑한 곡을 다시 불러요</small></div>`);
    $('#app').innerHTML = `
      ${window.yemBanner({ img: 'songs', alt: '언덕 위 무대에서 성경 인물들과 천사들이 함께 찬양하는 그림', kicker: 'YEM PRAISE SONGS · MONTHLY', q: 'Praise the LORD, my soul!', ko: '“내 영혼아 여호와를 송축하라”', ref: '시편 103:1', big: '찬양<br><em>월별로 듣기</em>', title: '🎼 한 달 <em>4곡</em> · 4주 동안 익혀요' })}
      <div class="month-heroes">${hero('이번 달 찬양', cur, false)}${hero('다음 달 찬양', nxt, true)}</div>
      <p class="month-plan">📅 11월 #13-16 · 12월 예배 찬양 4곡(#17 · #24 특송 · #18 · #23) · 1월 #1-4 · 2월 #5-8 · 3월 #9-12 · 4월 #13-16 · 5월 #17-20 · 6월 베스트 찬양 · 7월부터 다시 #1-4</p>
      ${songRadioHTML()}
      <div class="grid sets">${sets}</div>`;
  }

  /* ---------- 묶음 페이지 ---------- */
  function renderSet(id) {
    const s = setOf(id);
    if (!s) { location.hash = '#home'; return; }
    const c = conceptOf(s.id);
    const songs = s.songs.map(songOf);
    const weeks = STAGES.map((st) => {
      const done = s.songs.filter((no) => isDone(no, st.id)).length;
      const pct = Math.round((done / s.songs.length) * 100);
      const chips = songs.map((x) => `<span class="chip ${isDone(x.no, st.id) ? 'on' : ''}">${x.no === 0 ? '주기도문' : '#' + x.no}</span>`).join('');
      return `<a class="card week-card" href="#play/${s.id}/${st.id}/${s.songs[0]}" style="--c:${c.c}">
        <div class="week-top"><span class="week-no">${st.week}</span><span class="week-ico">${st.icon}</span></div>
        <h3>${st.name}</h3><p>${st.desc}</p>
        <div class="chips">${chips}</div>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <small>${done}/${s.songs.length} 곡 완료</small></a>`;
    }).join('');
    const list = songs.map((x) => `<li><a href="#listen/${s.id}/${x.no}"><b>${x.no === 0 ? '' : x.no + '.'}</b>${esc(x.title)}<span>${esc(x.ko)}</span></a></li>`).join('');
    $('#app').innerHTML = `
      <a class="back sb-back" href="#months">← 찬양 목록</a>
      ${xmasTvHTML(s)}
      ${s.id === 'bonus' && pvSongs(s) ? '' : window.yemBanner({ img: `song-${s.songs[0]}`, kicker: `YEM PRAISE SONGS · ${esc(s.tag || '')}`, q: 'Sing to the LORD a new song!', ko: '“새 노래로 여호와께 노래하라”', ref: '시편 96:1', big: `찬양<br><em>${esc(s.name)}</em>`, title: `${monthsOfSet(s.id).length ? `📅 ${monthsOfSet(s.id).join(' · ')} 찬양 · ` : ''}🎧 ${s.songs.length}곡 · 곡을 누르면 1단계부터 배워요` })}
      <section class="set-head" style="--c:${c.c}">
        ${s.id === 'bonus' && pvSongs(s) ? '<h2 class="xl-h">찬양 배우기 <small>곡을 누르면 1단계부터 차근차근 배워요</small></h2>' : ''}
        <div class="concept-banner"><img src="${art(c.mascot)}" alt=""><div><span class="tag">${s.tag}</span><b>${c.title}</b><p>${c.sub}</p></div></div>
        <div class="set-actions">
          <a class="btn big-btn" href="#listen/${s.id}/${s.songs[0]}">🎧 1단계부터 배우기</a>
          ${pvSongs(s) ? `<a class="btn big-btn pv-btn" href="#pv/${s.id}">🎬 영상 전체보기</a>` : ''}
          ${window.AUDIO_ENABLED ? `<button type="button" class="btn big-btn" data-song-radio="set" data-set="${s.id}">▶ ${s.songs.length}곡 이어 듣기</button>` : ''}
        </div>
        <ol class="song-list">${list}</ol>
      </section>
      <h2 class="weeks-h">🎮 게임으로 복습해요 <small>곡을 배운 뒤, 4가지 게임으로 한 번 더 익혀요</small></h2>
      <section class="weeks" style="--c:${c.c}">${weeks}</section>`;
    xmasTvInit(s);
  }

  /* ---------- 출석표 ---------- */
  function renderBoard() {
    const album = window.BOOKS_UI ? BOOKS_UI.albumHTML() : '';
    if (!students.length) {
      $('#app').innerHTML = `${album}<section class="card"><h2>📋 찬양 기록</h2><p>아직 등록된 친구가 없어요. 상단의 “친구 선택”에서 이름을 등록하면 찬양 기록도 남아요.</p></section>`;
      return;
    }
    const cols = ALL_SETS.flatMap((s) => s.songs.map((no) => ({ no, set: s })));
    const head = `<tr><th>친구</th>${cols.map((c) => `<th title="${esc(songOf(c.no).title)}" style="--c:${conceptOf(c.set.id).c}">${c.no === 0 ? '주기도문' : '#' + c.no}</th>`).join('')}<th>마지막 참여</th></tr>`;
    const rows = students.map((s) => {
      const pr = store.get('p:' + s.id, {});
      const cells = cols.map((c) => {
        const n = STAGES.filter((st) => pr[`${c.no}:${st.id}`]).length;
        return `<td><span class="dot s${n}" title="${n}/4 단계"></span></td>`;
      }).join('');
      const xpv = store.get('xp:' + s.id, 0);
      const last = store.get('last:' + s.id, '아직 없음');
      return `<tr><td class="name"><img src="${art(s.avatar)}" alt="">${esc(s.name)} <small>⭐${xpv}</small></td>${cells}<td>${esc(last)}</td></tr>`;
    }).join('');
    $('#app').innerHTML = `<a class="back sb-back" href="#me">← 내 공부방</a>
      ${window.yemBanner({ img: 'me', kicker: 'MY RECORDS · 내 기록', q: 'Jesus grew in wisdom and stature.', ko: '“예수는 지혜와 키가 자라가며”', ref: '누가복음 2:52', big: '내 기록<br><em>카드첩</em>', title: '📒 포토카드 · 찬양 기록' })}
      ${album}
      <section class="section-head"><div><h1>📋 찬양 기록</h1><p>한 칸은 한 곡, 점의 색이 진할수록 많은 단계를 끝낸 거예요 (●1 ●2 ●3 ●4 단계)</p></div></section>
      <div class="board-wrap card" style="padding:0"><table class="board"><thead>${head}</thead><tbody>${rows}</tbody></table></div>
      <p style="margin-top:14px">※ 기록은 이 기기(브라우저)에만 저장돼요. 다른 기기에서 공부한 친구의 기록은 여기에 보이지 않아요.</p>`;
  }

  /* ---------- 학습 페이지 ---------- */
  let lastGreetKey = '';
  let currentNo = null;
  /* ---------- 곡 배우기 (#play): 찬양 듣기 하나 · 곡 퀘스트 · 고른 주차 활동만 ---------- */
  const BADGES = [
    { ico: '🌱', name: '도전 시작' }, { ico: '🥉', name: '브론즈' }, { ico: '🥈', name: '실버' }, { ico: '🥇', name: '골드' }, { ico: '👑', name: '마스터' },
  ];
  const songStars = (no) => STAGES.filter((st) => isDone(no, st.id)).length;
  const badgeOf = (no) => BADGES[Math.min(songStars(no), BADGES.length - 1)];
  let curPlay = null; // { s, song, st }

  const TIERS = ['ROOKIE', 'BRONZE', 'SILVER', 'GOLD', 'MASTER'];
  const segsHTML = (no) => STAGES.map((x) => `<i class="${isDone(no, x.id) ? 'on' : ''}"></i>`).join('');
  function questHTML(s, song, st) {
    const n = songStars(song.no);
    const all = n === STAGES.length;
    const tiles = STAGES.map((x) => {
      const done = isDone(song.no, x.id);
      const here = x.id === st.id;
      const state = done ? 'done' : here ? 'now' : 'todo';
      return `<li class="qnode ${state} ${here ? 'here' : ''}"><a href="#play/${s.id}/${x.id}/${song.no}" ${here ? 'aria-current="step"' : ''}>
        <span class="q-lv">STAGE ${x.id}</span>
        <b class="q-name">${esc(x.name)}</b>
        <span class="q-week">${x.week}</span>
        <span class="q-pill">${done ? 'CLEAR' : here ? 'PLAYING' : '+10 XP'}</span></a></li>`;
    }).join('');
    return `
      <div class="hud-top">
        <span class="medal t${n}" aria-hidden="true"><b>${n}</b><small>/4</small></span>
        <div class="hud-title">
          <p class="hud-kicker">SONG QUEST · <span class="tier t${n}">${TIERS[n]}</span></p>
          <h2>${all ? '이 곡 마스터 완료!' : `마스터까지 <em>${STAGES.length - n}단계</em> 남았어요`}</h2>
        </div>
        <div class="hud-xp"><small>XP</small><b>${n * 10 + (all ? 50 : 0)}</b><small>/ 90</small></div>
      </div>
      <div class="hud-bar" role="img" aria-label="${n}/4 단계 완료">${segsHTML(song.no)}</div>
      <ol class="quest-path">${tiles}</ol>
      <div class="hud-foot">
        <span class="hud-bonus">${all ? '★ MASTER 배지 획득 · 보너스 +50 XP 받았어요' : '★ 4단계 ALL CLEAR 보너스 <b>+50 XP</b> · MASTER 배지'}</span>
        ${isDone(song.no, st.id) ? '' : `<button type="button" class="hud-go" data-go-activity>STAGE ${st.id} 시작 ▶</button>`}
      </div>`;
  }

  function songHeroHTML(s, song) {
    // 줄 번호(i)는 음원 시간표와 맞아야 해서 원래 순서를 그대로 쓰고, 표시만 깔끔하게 (악보 표시 줄은 숨김)
    const all = flatPairs(song);
    const audioOk = !!window.AUDIO_ENABLED && !song.pending; // pending = 곡은 정해졌고 음원은 준비 중
    const karaoke = `<div class="karaoke" id="karaoke">${all.map((p, i) => (isJunkLine(p) ? '' : `
        <div class="kline" data-li="${i}"><span class="ken">${wordSpans(cleanLyric(p[0]))}</span><span class="kko">${esc(cleanKo(p[1]))}</span></div>`)).join('')}</div>`;
    return `
      <section class="card player song-hero" style="--c:${conceptOf(s.id).c}">
        <div class="sh-main">
          ${audioOk ? `<button type="button" class="sh-play" data-bigplay aria-label="찬양 듣기">${PLAY_ICON}</button>` : ''}
          <div class="sh-info">
            <p class="kicker">${song.no === 0 ? '주기도문' : '#' + song.no} · 찬양 듣기</p>
            <h1>${esc(song.title)}</h1>
            <p class="sh-ko">${esc(song.ko)}</p>
            ${audioOk ? `<div class="sh-bar"><span id="sh-cur">0:00</span><div class="sh-track" id="sh-track" role="slider" aria-label="재생 위치" tabindex="0"><i id="sh-fill"></i></div><span id="sh-dur">--:--</span></div>` : '<p class="ph">🎵 음원은 준비 중이에요.</p>'}
          </div>
        </div>
        ${audioOk ? `<audio id="song-audio" preload="metadata" src="${encodeURI(audioOf(song.no))}"></audio>` : ''}
        <details class="sh-more"><summary>🎤 가사 보며 듣기 · 속도 · 구간 반복</summary>
          <p class="ph">줄을 누르면 그 부분부터 찬양이 나와요.</p>
          ${karaoke}
          ${audioOk ? `<div class="speed"><small>속도</small>${[0.75, 1, 1.25].map((r) => `<button class="ghost sm ${r === 1 ? 'on' : ''}" data-rate="${r}">${r}x</button>`).join('')}
            <button class="ghost sm" data-seek="-5">⏪ 5초</button><button class="ghost sm" data-seek="5">5초 ⏩</button></div>
          <div class="range-tools"><small>구간</small>
            <button class="ghost sm" data-mark="a">A 찍기 <b id="pa">--:--</b></button><button class="ghost sm" data-mark="b">B 찍기 <b id="pb">--:--</b></button>
            <button class="btn sm" data-range="ab">A→B 재생</button><label class="loopchk"><input type="checkbox" id="loop"> 반복</label>
            <input id="seg-name" placeholder="구간 이름 (예: 후렴)" maxlength="20"><button class="ghost sm" data-seg-save>구간 저장</button></div>
          <div class="seg-list" id="seg-list">${segListHTML(store.get('seg:' + song.no, []))}</div>` : ''}
        </details>
      </section>`;
  }

  function renderPlay(setId, stageId, no) {
    const s = setOf(setId);
    const st = STAGES.find((x) => x.id === stageId);
    if (!s || !st) { location.hash = '#home'; return; }
    const song = songOf(no) || songOf(s.songs[0]);
    const c = conceptOf(s.id);
    curPlay = { s, song, st };
    const tabs = s.songs.map((n, i) => {
      const x = songOf(n);
      const m = songStars(n) === STAGES.length;
      return `<a class="track ${n === song.no ? 'active' : ''} ${m ? 'mastered' : ''}" href="#play/${s.id}/${st.id}/${n}" ${n === song.no ? 'aria-current="page"' : ''}>
        <span class="tr-no">${String(i + 1).padStart(2, '0')}</span>
        <span class="tr-t"><b>${n === 0 ? '주기도문' : esc(x.title)}</b><small>${n === 0 ? 'Lord’s Prayer' : 'SONG #' + n}${m ? ' · MASTER' : ''}</small></span>
        <span class="tr-seg">${segsHTML(n)}</span></a>`;
    }).join('');
    const nxt = nextSong(s, song.no);
    const foot = nxt !== null
      ? `<a class="btn" href="#play/${s.id}/${st.id}/${nxt}">다음 곡 →</a>`
      : (STAGES[st.id] ? `<a class="btn" href="#play/${s.id}/${st.id + 1}/${s.songs[0]}">다음 주차 →</a>` : `<a class="btn" href="#set/${s.id}">묶음으로 돌아가기</a>`);

    $('#app').innerHTML = `
      <div class="play-top"><a class="back" href="#set/${s.id}">← ${esc(s.name)}</a><a class="back" href="#listen/${s.id}/${song.no}">🎧 곡 배우기 단계로</a></div>
      ${songBanner(song.no, song, s)}
      <nav class="tracks" aria-label="이번 묶음 곡">${tabs}</nav>
      <section class="quest" id="quest">${questHTML(s, song, st)}</section>
      ${songHeroHTML(s, song)}
      <section class="card activity" id="activity" style="--c:${c.c}"></section>
      <div class="play-foot"><a class="back" href="#set/${s.id}">← 묶음 목록</a>${foot}</div>`;

    const key = `${setId}/${stageId}/${no}`;
    if (lastGreetKey !== key) { lastGreetKey = key; pilsa(STAGE_GREET[st.id]); }

    currentNo = song.no;
    wirePlayer(song);
    wireHeroBar();
    const renderers = { 1: stageWords, 2: stageSentence, 3: stageDictation, 4: stageRecall };
    renderers[st.id](song, s, st);
  }

  /* 큰 재생 버튼 옆 진행 막대 */
  function wireHeroBar() {
    adoptFloatAudio();
    const a = $('#song-audio');
    const tr = $('#sh-track');
    if (!a || !tr) return;
    const upd = () => {
      if (!a.duration || isNaN(a.duration) || !$('#sh-fill')) return;
      $('#sh-fill').style.width = `${(a.currentTime / a.duration) * 100}%`;
      $('#sh-cur').textContent = fmt(a.currentTime);
      $('#sh-dur').textContent = fmt(a.duration);
    };
    a.addEventListener('timeupdate', upd);
    a.addEventListener('loadedmetadata', upd);
    const seekTo = (x) => { const r = tr.getBoundingClientRect(); if (a.duration) a.currentTime = Math.max(0, Math.min(1, (x - r.left) / r.width)) * a.duration; };
    tr.addEventListener('click', (e) => seekTo(e.clientX));
    tr.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') a.currentTime += 5; if (e.key === 'ArrowLeft') a.currentTime -= 5; });
  }

  /* 단계를 끝내면 퀘스트 · 배지를 바로 새로 그리고 축하해요 */
  document.addEventListener('yem:stage-done', (e) => {
    if (!curPlay || !$('#quest') || e.detail.no !== curPlay.song.no) return;
    const { s, song, st } = curPlay;
    $('#quest').innerHTML = questHTML(s, song, st);
    const node = $$('#quest .qnode')[e.detail.stageId - 1];
    if (node) node.classList.add('celebrate');
    const md = $('#quest .medal');
    if (md) md.classList.add('celebrate');
    const tr = $('.track.active');
    if (tr) {
      const seg = tr.querySelector('.tr-seg');
      if (seg) seg.innerHTML = segsHTML(song.no);
      if (songStars(song.no) === STAGES.length) tr.classList.add('mastered');
    }
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-go-activity]')) return;
    const act = $('#activity');
    if (act) act.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  /* 곡마다 맨 위 배너: 영어 곡 제목 크게 + 한국말 뜻 (그림은 스토리북 장면) */
  const SONG_KO = {
    0: '하늘에 계신 우리 아버지', 1: '주는 나의 모든 것', 2: '주님, 주의 이름을 높이 올려요', 3: '주님께 외쳐라', 4: '놀라운 은혜',
    5: '하나님의 선하심', 6: '오직 한 길', 7: '잠잠히 (주님 안에)', 8: '바다 (발이 빠질지라도)', 9: '길을 만드시는 분',
    10: '위엄의 왕', 11: '구원하기에 능하신 주', 12: '주님이 살아 계시기에', 13: '사슴이 시냇물을 찾듯이', 14: '주님이 행하신 모든 일',
    15: '우리 하나님', 16: '나의 모든 것으로', 17: '내 마음의 눈을 여소서', 18: '예배하러 내가 왔어요', 19: '왕 중의 왕',
    20: '오, 그 이름을 찬양하라 (부활)', 21: '오 거룩한 밤', 22: '오라, 모든 신실한 자들아',
  };
  function songBanner(no, song, s) {
    const tr = SONG_KO[no] || song.ko;
    return `
      <section class="sb-banner big song" aria-label="${esc(song.title)}">
        <img class="sb-banner-img" src="assets/banner/song-${no}.webp" alt="" width="900" height="768" fetchpriority="high">
        <div class="sb-banner-t">
          <p class="sb-banner-k">${no === 0 ? 'YEM PRAISE · PRAYER' : `YEM PRAISE SONG · #${no}`}<span class="k-set"> · ${esc(s.name)}</span></p>
          <h1 class="sb-banner-big" lang="en">${esc(song.title)}</h1>
          <p class="sb-banner-tr">“${esc(tr)}”</p>
          <p class="sb-banner-pill">🎵 ${tr === song.ko ? '곡 들어보기' : `우리말 찬양 · <em>${esc(song.ko)}</em>`}</p>
        </div>
      </section>`;
  }

  /* 곡 들어보기 페이지: 큰 재생 버튼 · 찬양 가사 · 다음 곡 / 찬양 연습 시작 */
  /* ---------- 🎬 찬양 가사 영상 (곡별 · 묶음 전체보기) — data.js SONG_VIDEOS ---------- */
  const SONG_VIDEOS_ = window.SONG_VIDEOS || (typeof SONG_VIDEOS !== 'undefined' ? SONG_VIDEOS : {});
  // 영상이 있는 곡만 예배 순서대로 (아직 영상이 없는 곡은 건너뛰어요 · 2곡 이상일 때)
  const pvSongs = (s) => { const l = s ? s.songs.filter((n) => SONG_VIDEOS_[n]) : []; return l.length >= 2 ? l : null; };
  function songVideoHTML(no, s) {
    const src = SONG_VIDEOS_[no];
    if (!src) return '';
    return `<section class="pv-song"><h3>🎬 가사 영상 <small>예배 때 함께 보는 영상이에요</small></h3>
      <div class="pv-frame"><video src="${src}" poster="${src.replace(/\.mp4$/, '.jpg')}" controls playsinline preload="none"></video></div>
      ${pvSongs(s) ? `<a class="ghost pv-all-link" href="#pv/${s.id}">🎬 ${esc(s.name)} 영상 전체보기 →</a>` : ''}</section>`;
  }
  /* 🎄 12월 성탄 찬양 TV (2026-12-07 윤희쌤: "들어가면 바로 성탄 찬양 분위기로 · 온종일 집에서 캐롤이 끊이지 않게")
     들어오자마자 소리 없이 바로 재생(브라우저 규칙) → '소리 켜기' 한 번 누르면 4곡이 끝없이 이어져요 */
  const XTV_KEY = 'yem:xtv:sound';
  function xmasTvHTML(s) {
    const list = pvSongs(s);
    if (!list || s.id !== 'bonus') return '';
    return `<section class="xtv" aria-label="성탄 찬양 영상">
      <div class="xtv-lights" aria-hidden="true">${'<i></i>'.repeat(22)}</div>
      <div class="xtv-snow" aria-hidden="true">${'<i></i>'.repeat(26)}</div>
      <div class="xtv-head"><p class="xtv-k" lang="en">Merry Christmas</p><h1 class="xtv-title">YEM 성탄 찬양</h1>
        <p class="xtv-now"><i lang="en">NOW</i><span id="xtvNow"></span></p></div>
      <div class="xtv-frame"><video id="xtvVideo" playsinline muted autoplay preload="auto" controls></video>
        <button type="button" class="xtv-sound" id="xtvSound"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg><span>소리 켜고 함께 불러요</span></button></div>
      <div class="xtv-list">${list.map((n, i) => `<button type="button" data-xtv="${i}"><b>${i + 1}</b><span>${esc(songOf(n).title)}<small>${esc(songOf(n).ko)}</small></span></button>`).join('')}</div>
      <p class="xtv-sub"><span>마지막 곡이 끝나면 처음부터 다시 이어져요</span><span>아기 예수님 오시는 날까지, 우리 집을 찬양으로 채워요</span></p>
    </section>`;
  }
  function xmasTvInit(s) {
    const v = document.getElementById('xtvVideo');
    if (!v) return;
    const list = pvSongs(s), btn = document.getElementById('xtvSound');
    let cur = 0;
    const sync = () => { btn.hidden = !v.muted; };
    const play = () => v.play().catch((e) => { if (e && e.name === 'NotAllowedError') { v.muted = true; sync(); v.play().catch(() => {}); } }); // 소리 자동 재생이 막힐 때만 소리 없이
    const go = (i) => {
      cur = (i + list.length) % list.length; const n = list[cur];
      v.src = SONG_VIDEOS_[n]; v.poster = SONG_VIDEOS_[n].replace(/\.mp4$/, '.jpg');
      document.getElementById('xtvNow').textContent = `${cur + 1} / ${list.length} · ${songOf(n).title}`;
      document.querySelectorAll('.xtv-list button').forEach((b) => b.classList.toggle('on', Number(b.dataset.xtv) === cur));
      play();
    };
    try { if (localStorage.getItem(XTV_KEY) === '1') v.muted = false; } catch (_) { /* */ }
    v.addEventListener('ended', () => go(cur + 1));
    v.addEventListener('volumechange', () => { sync(); if (!v.muted) try { localStorage.setItem(XTV_KEY, '1'); } catch (_) { /* */ } });
    btn.onclick = () => { v.muted = false; v.volume = 1; sync(); v.play().catch(() => {}); };
    document.querySelector('.xtv-list').onclick = (e) => { const b = e.target.closest('[data-xtv]'); if (b) { v.muted = false; go(Number(b.dataset.xtv)); } };
    sync(); go(0);
  }
  function renderPraiseVideo(setId) {
    const s = setOf(setId);
    const list = pvSongs(s);
    if (!list) { location.hash = '#months'; return; }
    $('#app').innerHTML = `
      <a class="back sb-back" href="#set/${s.id}">← ${esc(s.name)}</a>
      <section class="pv-page">
        <h1>🎬 ${esc(s.name)} <em>영상 전체보기</em></h1>
        <p class="pv-sub">예배 순서대로 ${list.length}곡이 이어서 나와요 · 곡을 누르면 그 곡부터 봐요</p>
        <div class="pv-frame big"><video id="pvVideo" controls playsinline preload="metadata"></video></div>
        <div class="pv-now" id="pvNow"></div>
        <ol class="pv-list">${list.map((n, i) => { const x = songOf(n); return `<li><button type="button" data-pv="${i}"><img src="${SONG_VIDEOS_[n].replace(/\.mp4$/, '.jpg')}" alt=""><span><b>${i + 1}. ${esc(x.title)}</b><small>${esc(x.ko)}</small></span></button></li>`; }).join('')}</ol>
      </section>`;
    const v = $('#pvVideo');
    let cur = 0;
    const go = (i, play) => {
      cur = i; const n = list[i];
      v.src = SONG_VIDEOS_[n]; v.poster = SONG_VIDEOS_[n].replace(/\.mp4$/, '.jpg');
      $('#pvNow').innerHTML = `▶ 지금 ${i + 1} / ${list.length} · <b>${esc(songOf(n).title)}</b>`;
      document.querySelectorAll('.pv-list button').forEach((b) => b.classList.toggle('on', Number(b.dataset.pv) === i));
      if (play) v.play().catch(() => {});
    };
    v.addEventListener('ended', () => { if (cur + 1 < list.length) go(cur + 1, true); else $('#pvNow').innerHTML = `🎉 ${list.length}곡 모두 불렀어요! 아멘!`; });
    $('#app').querySelector('.pv-list').onclick = (e) => { const b = e.target.closest('[data-pv]'); if (b) { go(Number(b.dataset.pv), true); v.scrollIntoView({ behavior: 'smooth', block: 'center' }); } };
    go(0, false);
  }

  function renderListen(setId, no) {
    const s = setOf(setId) || setOfSong(no);
    const song = songOf(no);
    if (!song || !s) { location.hash = '#home'; return; }
    const c = conceptOf(s.id);
    const i = s.songs.indexOf(no);
    const prev = i > 0 ? s.songs[i - 1] : null;
    const nxt = nextSong(s, no);
    currentNo = no;
    $('#app').innerHTML = `
      <a class="back sb-back" href="#set/${s.id}">← ${esc(s.name)}</a>
      ${songBanner(no, song, s)}
      ${window.AUDIO_ENABLED ? `<div class="play-all-row"><button type="button" class="btn play-all" data-song-radio="from" data-from="${no}">▶ 전곡 이어 듣기 <small>${no ? `#${no}부터 끝까지` : '처음부터'}</small></button><button type="button" class="ghost play-all" data-song-radio="set" data-set="${s.id}">🔁 이 묶음만 이어 듣기</button></div>` : ''}
      <div class="tabs song-pick" aria-label="이번 묶음 곡 고르기">${s.songs.map((n) => { const x2 = songOf(n); return `<a class="tab ${n === no ? 'active' : ''}" href="#listen/${s.id}/${n}">${n === 0 ? '주기도문' : '#' + n + ' ' + esc(x2.title)}</a>`; }).join('')}</div>
      ${PRACTICE.stepper(s.id, no, 1)}
      ${songVideoHTML(no, s)}
      ${playerHTML(song)}
      <div class="play-foot">
        ${prev !== null ? `<a class="ghost" href="#listen/${s.id}/${prev}">← 이전 곡</a>` : '<span></span>'}
        <a class="btn alt big-btn pulse" href="#practice/${s.id}/${no}">🎤 찬양연습시작!</a>
        ${nxt !== null ? `<a class="ghost" href="#listen/${s.id}/${nxt}">다음 곡 →</a>` : '<span></span>'}
      </div>
      <div class="row"><a class="ghost" href="#sheet/${no}">📄 가사지 보기</a></div>`;
    wirePlayer(song);
  }

  /* [영어, 한글] 쌍 목록 — 노래방 가사와 전체 가사가 같은 순서를 씁니다 */
  /* 배우기용 가사: 악보 표시(Tag …, 빈칸 ____, 괄호로만 된 줄)와 해석 없는 줄은 빼요 */
  const lineKey = (en) => String(en).toLowerCase().replace(/[^a-z]+/g, ' ').trim();
  function isJunkLine(l) {
    const en = String(l[0] || '').trim();
    // 괄호가 한쪽만 있는 줄 = 앞줄에서 이어진 설명 (예: …원곡 가사 기준: The Lord has promised good to me)
    const unbalanced = (en.match(/\(/g) || []).length !== (en.match(/\)/g) || []).length;
    return !en || !String(l[1] || '').trim() || /^tag\b/i.test(en) || /_{3,}/.test(en) || /^\(.*\)$/.test(en) || unbalanced;
  }
  /* 해석 끝에 닫히지 않은 설명 괄호는 잘라요 (예: … (원곡 가사 기준: ) */
  const cleanKo = (ko) => String(ko || '').replace(/\s*\([^)]*$/, '').trim();
  /* 괄호 정리: (So~) 같은 소리는 빼고, (Your)처럼 가사 단어는 괄호만 빼요 */
  const cleanLyric = (en) => String(en).replace(/\((?:so|oh|ooh|oh oh|yeah|hey|whoa)[~!.\s]*\)\s*/gi, '').replace(/[()]/g, '').replace(/\s+/g, ' ').trim();
  /* 문장 배우기: 위 줄을 빼고, 같은 문장은 한 번만. [깔끔한 영어, 해석, 원래 줄(음성용)] */
  function lessonPairs(song) {
    const seen = new Set();
    return flatPairs(song).filter((l) => {
      if (isJunkLine(l)) return false;
      const k = lineKey(cleanLyric(l[0]));
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    }).map((l) => [cleanLyric(l[0]), cleanKo(l[1]), l[0]]);
  }

  function flatPairs(song) {
    const src = (window.LYRICS || {})[song.no];
    if (!src) return song.lines.filter((l) => l[0]).map((l) => [l[0], l[1] || '']);
    const out = [];
    src.forEach((s) => s.lines.forEach((l) => { if (l[0]) out.push([l[0], l[1] || '']); }));
    return out;
  }

  function playerHTML(song) {
    if (!window.AUDIO_ENABLED) return `<section class="card player"><p class="ph">🎵 음원은 준비 중이에요. 가사를 보며 따라 읽고 외워 보세요.</p></section>`;
    const segs = store.get('seg:' + song.no, []);
    const t = timingOf(song.no);
    const pairs = flatPairs(song);
    const karaoke = `
      <div class="karaoke-head">
        <span class="kicker">🎤 찬양 가사</span>
        <span class="ph">가사를 묵상하며 찬양을 불러보아요.</span>
      </div>
      <div class="karaoke" id="karaoke">${pairs.map((p, i) => `
        <div class="kline" data-li="${i}">
          <span class="ken">${wordSpans(p[0])}</span>
          <span class="kko">${esc(p[1])}</span>
          <button type="button" class="listen-btn kline-say" data-say-text="${esc(p[0])}" aria-label="이 줄 듣기"><span>🔊</span>듣기</button>
          <span class="ktime">${t && t[i] != null ? fmt(t[i]) : ''}</span>
        </div>`).join('')}
      </div>`;
    return `
      <section class="card player">
        <div class="play-row">
          <div><b class="now-title">${esc(song.title)}</b><small>${esc(song.ko)} · 아래 ▶ 버튼을 누르면 찬양이 시작돼요</small></div>
        </div>
        ${song.pending ? '<p class="ph">🎵 음원은 준비 중이에요. 가사를 먼저 읽어 봐요!</p>' : `<audio id="song-audio" controls preload="metadata" src="${encodeURI(audioOf(song.no))}"></audio>`}
        ${karaoke}
        <div class="speed">
          <small>속도</small>
          ${[0.75, 1, 1.25].map((r) => `<button class="ghost ${r === 1 ? 'on' : ''}" data-rate="${r}">${r}x</button>`).join('')}
          <button class="ghost" data-seek="-5">⏪ 5초</button>
          <button class="ghost" data-seek="5">5초 ⏩</button>
        </div>
        <div class="range-tools">
          <small>구간</small>
          <button class="ghost" data-mark="a">A 찍기 <b id="pa">--:--</b></button>
          <button class="ghost" data-mark="b">B 찍기 <b id="pb">--:--</b></button>
          <button class="btn sm" data-range="ab">A→B 재생</button>
          <label class="loopchk"><input type="checkbox" id="loop"> 반복</label>
          <input id="seg-name" placeholder="구간 이름 (예: 후렴)" maxlength="20">
          <button class="ghost" data-seg-save>구간 저장</button>
        </div>
        <div class="seg-list" id="seg-list">${segListHTML(segs)}</div>
      </section>`;
  }

  function segListHTML(segs) {
    if (!segs.length) return '<small>저장된 구간이 없어요. A와 B를 찍고 이름을 붙여 저장하면 여기서 바로 반복 재생할 수 있어요.</small>';
    return segs.map((s, i) => `<span class="seg"><button data-seg-play="${i}">▶ ${esc(s.name)} <small>${fmt(s.a)}~${fmt(s.b)}</small></button><button data-seg-del="${i}" aria-label="구간 삭제">×</button></span>`).join('');
  }

  function wirePlayer(song) {
    adoptFloatAudio();
    const a = $('#song-audio');
    const box = document.querySelector('.player');
    if (!a || !box) return;
    let A = null, B = null, range = null;
    const play = (s, e, loop) => { range = { s, e, loop }; a.currentTime = s; a.play().catch(() => {}); };
    a.playRange = play;
    a.addEventListener('timeupdate', () => {
      syncLyricsToTime(a.currentTime);
      if (!range || a.currentTime < range.e) return;
      if (range.loop) a.currentTime = range.s;
      else { a.pause(); range = null; }
    });
    a.addEventListener('pause', () => { $$('.kline.now, .lline.now').forEach((x) => x.classList.remove('now')); });
    const big = box.querySelector('[data-bigplay]');
    const showPlayState = () => { if (big) big.innerHTML = a.paused ? PLAY_ICON : PAUSE_ICON; };
    a.addEventListener('play', showPlayState);
    a.addEventListener('pause', showPlayState);

    /* 노래방 가사: 줄 누르면 그 줄부터 재생 · 싱크 모드에서는 현재 위치를 줄 시작으로 기록 */
    let syncMode = false;
    const stampLine = (i) => {
      const arr = (store.get('timing:' + song.no, null) || ((window.TIMINGS || {})[song.no]) || []).slice();
      arr[i] = Math.round(a.currentTime * 10) / 10;
      store.set('timing:' + song.no, arr);
      const kl = box.querySelector(`.kline[data-li="${i}"] .ktime`);
      if (kl) kl.textContent = fmt(arr[i]);
    };
    box.addEventListener('click', (ev) => {
      if (ev.target.closest('[data-bigplay]')) {
        if (a.paused) a.play().catch(() => {}); else a.pause();
        return;
      }
      const ks = ev.target.closest('[data-say-text]');
      if (ks) { TTS.speak(ks.dataset.sayText, { el: ks.closest('.kline') }); return; }
      const kl = ev.target.closest('.kline');
      if (kl) {
        const i = Number(kl.dataset.li);
        if (syncMode) stampLine(i);
        else playLine(i, $$('.kline').length);
        return;
      }
      const sy = ev.target.closest('[data-sync]');
      if (sy) {
        syncMode = !syncMode;
        sy.classList.toggle('on', syncMode);
        sy.textContent = syncMode ? '✔ 싱크 맞추는 중 (줄을 누르면 기록)' : '⏱ 싱크 맞추기';
        return;
      }
      const b = ev.target.closest('button');
      if (!b) return;
      if (b.dataset.rate) {
        a.playbackRate = Number(b.dataset.rate);
        box.querySelectorAll('[data-rate]').forEach((x) => x.classList.toggle('on', x === b));
      }
      if (b.dataset.seek) a.currentTime = Math.max(0, a.currentTime + Number(b.dataset.seek));
      if (b.dataset.mark === 'a') { A = a.currentTime; $('#pa').textContent = fmt(A); }
      if (b.dataset.mark === 'b') { B = a.currentTime; $('#pb').textContent = fmt(B); }
      if (b.dataset.range === 'ab') {
        if (A == null || B == null || B <= A) { $('#seg-name').placeholder = 'A가 B보다 앞이어야 해요'; return; }
        play(A, B, $('#loop').checked);
      }
      if (b.hasAttribute('data-seg-save')) {
        if (A == null || B == null || B <= A) { $('#seg-name').placeholder = '먼저 A와 B를 찍어 주세요'; return; }
        const segs = store.get('seg:' + song.no, []);
        const name = ($('#seg-name').value || '').trim() || `구간 ${segs.length + 1}`;
        segs.push({ name, a: A, b: B });
        store.set('seg:' + song.no, segs);
        $('#seg-list').innerHTML = segListHTML(segs);
        $('#seg-name').value = '';
      }
      if (b.dataset.segPlay !== undefined) {
        const s = store.get('seg:' + song.no, [])[Number(b.dataset.segPlay)];
        if (s) { A = s.a; B = s.b; $('#pa').textContent = fmt(A); $('#pb').textContent = fmt(B); play(s.a, s.b, $('#loop').checked); }
      }
      if (b.dataset.segDel !== undefined) {
        const segs = store.get('seg:' + song.no, []);
        segs.splice(Number(b.dataset.segDel), 1);
        store.set('seg:' + song.no, segs);
        $('#seg-list').innerHTML = segListHTML(segs);
      }
    });
  }

  /* 한 줄 재생: 해당 줄 시작 ~ 다음 줄 시작 */
  function playLine(idx, flatLen) {
    const a = $('#song-audio');
    const t = timingOf(currentNo);
    if (!a || !t || t[idx] == null) return false;
    let end = null;
    for (let j = idx + 1; j < flatLen; j++) { if (t[j] != null) { end = t[j]; break; } }
    if (end == null) end = (a.duration && !isNaN(a.duration)) ? a.duration : t[idx] + 8;
    a.playRange(t[idx], end, false);
    return true;
  }

  /* 단어를 칸 단위 span으로 */
  const wordSpans = (text) => text.split(/\s+/).filter(Boolean).map((w, i) => `<span class="w" data-wi="${i}">${esc(w)}</span>`).join(' ');

  /* ===== 1주차 준비 · 전체 가사 먼저 읽기 ===== */
  const isRead = (no) => !!progress[`${no}:read`];
  function markRead(no) {
    if (progress[`${no}:read`]) return;
    progress[`${no}:read`] = true;
    saveProgress();
    pilsa('가사를 읽었어요! 이제 단어를 하나씩 익혀 볼까요? 🎵');
  }

  function lyricsPanel(song) {
    const secs = ((window.LYRICS || {})[song.no] || [{ label: '', lines: song.lines }]).filter((s) => s.lines.some((l) => l[0]));
    const read = isRead(song.no);
    const t = timingOf(song.no);
    let idx = 0;
    const flatLen = secs.reduce((n, s) => n + s.lines.filter((l) => l[0]).length, 0);
    const seen = new Set(); // 같은 줄은 한 번만 (번호 i는 음원 시간과 맞춰야 해서 그대로 셈)
    const body = secs.map((s) => {
      const rows = s.lines.filter((l) => l[0]).map((l) => {
          const i = idx++;
          const k = lineKey(cleanLyric(l[0]));
          if (isJunkLine(l) || seen.has(k)) return '';
          seen.add(k);
          const has = t && t[i] != null;
          return `
          <div class="lline" data-li="${i}">
            <span class="len">${wordSpans(cleanLyric(l[0]))}</span>
            ${l[1] ? `<span class="lko ${level === 'high' ? 'blur' : ''}">${esc(cleanKo(l[1]))}</span>` : '<span></span>'}
            <span class="lctl"><button type="button" class="spk" data-say-line="${i}" aria-label="이 줄을 원어민 음성으로 두 번 듣기">🔊</button></span>
          </div>`;
        }).join('');
      if (!rows.trim()) return '';
      return `
      <div class="lsec">
        ${s.label ? `<span class="lsec-label">${esc(s.label)}</span>` : ''}
        ${rows}
      </div>`;
    }).join('');
    return `
      <div class="lyrics-first">
        <div class="act-head"><span class="kicker">준비 · 가사 먼저 읽기</span><h2>${esc(song.title)} 전체 가사</h2>
          <p>처음부터 끝까지 읽어 보세요. 🔊을 누르면 원어민 음성으로 그 줄을 읽어 주고, 지나가는 단어가 색으로 보여요.${level === 'high' ? ' 뜻은 줄을 눌러 확인해요.' : ''}</p></div>
        <div class="lyrics-box">${body}</div>
        <div class="row"><button class="btn" data-read ${read ? 'disabled' : ''}>${read ? '✔ 가사를 읽었어요' : '가사를 한 번 읽었어요'}</button></div>
      </div>`;
  }

  /* 줄별 시간 기록 · 재생 · 음성 */
  function handleLyricTiming(e, song) {
    const say = e.target.closest('[data-say-line]');
    if (say) {
      const i = Number(say.dataset.sayLine);
      const lineEl = $('#activity').querySelector(`.lline[data-li="${i}"]`);
      const text = flatLyrics(song.no)[i] || (song.lines[i] || [''])[0];
      speakLine(lineEl, text);
      return true;
    }
    return false;
  }
  function flatLyrics(no) {
    const out = [];
    ((window.LYRICS || {})[no] || []).forEach((s) => s.lines.forEach((l) => { if (l[0]) out.push(l[0]); }));
    return out;
  }

  /* 메모리 게임 짝 색깔 [바탕, 글자] */
  const PAIR_COLORS = [['#ffd6e0', '#b0154f'], ['#ffe6a8', '#8a5200'], ['#cdeec9', '#23692b'], ['#cfe6ff', '#1557a8'],
    ['#e3d8ff', '#53309f'], ['#ffd9c4', '#b13d10'], ['#c4eeea', '#00695f'], ['#f6d0f2', '#86207f']];
  /* 짝을 찾았을 때 '뾰로롱' (파일 없이 소리를 직접 만들어요) */
  let sparkCtx = null;
  function sparkle() {
    try {
      sparkCtx = sparkCtx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = sparkCtx.currentTime;
      [1046.5, 1318.5, 1568, 2093].forEach((f, i) => {
        const o = sparkCtx.createOscillator(), g = sparkCtx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        const t = t0 + i * 0.07;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.18, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
        o.connect(g).connect(sparkCtx.destination);
        o.start(t); o.stop(t + 0.4);
      });
    } catch (e) { /* 소리를 못 내는 기기면 그냥 넘어가요 */ }
  }

  /* ===== 1주차 · 단어 파워 ===== */
  function stageWords(song, set, st) {
    const el = $('#activity');
    const cards = song.words.map((w, i) => `
      <div class="flip" data-i="${i}" role="button" tabindex="0" aria-label="${esc(w[0])} 뒤집기">
        <span class="flip-in">
          <span class="face front"><em>${w[2]}</em><b>${esc(w[0])}</b>${level === 'kids' ? `<small>${esc(w[1])}</small>` : ''}<button type="button" class="spk" data-say="${esc(w[0])}" aria-label="발음 듣기">🔊</button></span>
          <span class="face back"><b>${esc(w[1])}</b><small>${esc(w[0])}</small></span>
        </span>
      </div>`).join('');
    el.innerHTML = `
      <div class="act-head"><span class="kicker">${st.week} · ${st.name}</span><h2>핵심 단어 ${song.words.length}개</h2><p>클래스 카드처럼 넘기며 단어를 익혀요. ✓ 알아요를 누르면 쌓여요.</p></div>
      ${PRACTICE.deckHTML(song)}
      <div class="divider"></div>
      <div class="act-head"><span class="kicker">미니 게임</span><h2>단어 메모리 게임</h2><p>영어 카드와 뜻 카드를 짝 맞춰 보세요. 가사 읽기와 모든 짝 맞히기를 끝내면 1주차가 완료돼요.</p></div>
      <div class="memory" id="memory"></div>
      <div class="mem-status" id="mem-status"></div>`;

    let memDone = false;
    const tryStage1 = () => {
      if (memDone && isRead(song.no)) {
        completeStage(song.no, st.id);
        $('#mem-status').textContent = '🎉 1주차 완료! 가사를 읽고 단어까지 모두 익혔어요.';
      }
    };

    PRACTICE.bindDeck(song);
    el.onclick = (e) => {
      if (PRACTICE.handleClick(e)) return;
      const say = e.target.closest('[data-say]');
      if (say) { e.stopPropagation(); speakPlain(say.dataset.say); return; }
      if (e.target.closest('[data-read]')) {
        markRead(song.no); tryStage1();
        const b = el.querySelector('[data-read]');
        if (b) { b.disabled = true; b.textContent = '✔ 가사를 읽었어요'; }
        return;
      }
      const lk = e.target.closest('.lko.blur');
      if (lk) { lk.classList.toggle('shown'); return; }
      const f = e.target.closest('.flip');
      if (f) f.classList.toggle('turned');
    };

    /* 메모리 게임: 짝끼리 같은 색 (단어를 몰라도 색으로 찾을 수 있게)
       영어 카드 → 남자 목소리로 한 번 · 뜻 카드 → 그 영어 단어를 여자 목소리로 한 번
       짝을 찾으면 뾰로롱 + 여자 → 남자 두 번 */
    const pairs = song.words.slice(0, 8);
    const deck = shuffle(pairs.flatMap((w, i) => [{ k: i, label: w[0], en: w[0], t: 'en' }, { k: i, label: w[1], en: w[0], t: 'ko' }]));
    let open = [], moves = 0, matched = 0, lock = false;
    const mem = $('#memory');
    mem.innerHTML = deck.map((c, j) => `<button class="mem ${c.t === 'ko' ? 'ko' : ''}" data-j="${j}" style="--pc:${PAIR_COLORS[c.k % PAIR_COLORS.length][0]};--pc-ink:${PAIR_COLORS[c.k % PAIR_COLORS.length][1]}" aria-label="카드 ${j + 1}"><span class="mtxt" hidden>${esc(c.label)}</span>?</button>`).join('');
    const status = () => { $('#mem-status').textContent = `시도 ${moves}회 · 맞춘 짝 ${matched}/${pairs.length}`; };
    const say = (text, seq) => { if (window.TTS) TTS.speak(text, { seq }); else speakPlain(text); };
    status();
    mem.onclick = (e) => {
      const b = e.target.closest('.mem');
      if (!b || lock || b.classList.contains('open') || b.classList.contains('matched')) return;
      const c = deck[Number(b.dataset.j)];
      b.classList.add('open'); b.firstElementChild.hidden = false; b.lastChild.textContent = '';
      open.push({ b, c });
      const isMatch = open.length === 2 && open[0].c.k === open[1].c.k && open[0].c.t !== open[1].c.t;
      if (!isMatch) say(c.en, c.t === 'en' ? ['m'] : ['f']);
      if (open.length < 2) return;
      moves++; lock = true;
      const [x, y] = open;
      if (isMatch) {
        x.b.classList.replace('open', 'matched'); y.b.classList.replace('open', 'matched');
        matched++; open = []; lock = false; status();
        sparkle();
        setTimeout(() => say(x.c.en, ['f', 'm']), 450);
        if (matched === pairs.length) {
          memDone = true;
          $('#mem-status').textContent = isRead(song.no) ? `🎉 ${moves}회 만에 전부 맞혔어요!` : `🎉 ${moves}회 만에 전부 맞혔어요! ② 가사 읽기 단계도 끝내야 1주차가 완료돼요.`;
          tryStage1();
        }
      } else {
        setTimeout(() => {
          [x, y].forEach((o) => { o.b.classList.remove('open'); o.b.firstElementChild.hidden = true; o.b.lastChild.textContent = '?'; });
          open = []; lock = false;
        }, 1300); // 두 번째 카드 발음을 들을 시간
      }
    };
    if (isDone(song.no, 1)) $('#mem-status').textContent = '✅ 이 곡의 1주차를 완료했어요. 다시 맞혀 복습할 수 있어요.';
  }

  /* ===== 2주차 · 문장 조립 ===== */
  function stageSentence(song, set, st) {
    const el = $('#activity');
    const lines = song.lines;
    let idx = 0, pool = [], picked = [], showKo = level === 'kids';

    if (isDone(song.no, st.id)) {
      el.innerHTML = `<div class="done-banner">✅ 2주차 문장 조립 완료 <button class="ghost sm" id="redo">다시 연습</button></div>`;
      $('#redo').onclick = () => { progress[`${song.no}:2`] = false; saveProgress(); stageSentence(song, set, st); };
      return;
    }
    const setup = () => {
      const toks = lines[idx][0].split(/\s+/);
      pool = shuffle(toks.map((t, i) => ({ t, i })));
      picked = [];
      showKo = level === 'kids';
    };
    const draw = () => {
      const [en, ko] = lines[idx];
      const kr = showKo ? `<span>${esc(ko)}</span>` : (level === 'high' ? '' : '<button class="ghost sm" data-ko>한글 뜻 보기</button>');
      el.innerHTML = `
        <div class="act-head"><span class="kicker">${st.week} · ${st.name}</span><h2>문장 조립 ${idx + 1}/${lines.length}</h2><p>단어를 눌러 올바른 순서로 문장을 완성하세요.</p></div>
        <div class="ko-hint">${kr}</div>
        <div class="build-slot" id="slot">${picked.length ? picked.map((p, j) => `<button class="chip-w on" data-back="${j}">${esc(p.t)}</button>`).join('') : '<span class="ph">단어를 차례로 눌러 보세요</span>'}</div>
        <div class="pool">${pool.map((p, j) => `<button class="chip-w ${picked.includes(p) ? 'gone' : ''}" data-pick="${j}">${esc(p.t)}</button>`).join('')}</div>
        <div class="row"><button class="ghost" data-reset>다시</button><button class="btn" data-check ${picked.length ? '' : 'disabled'}>확인</button><button type="button" class="spk" data-speak aria-label="문장 듣기">🔊</button></div>
        <div class="feedback" id="fb"></div>`;
    };
    setup(); draw();

    el.onclick = (e) => {
      const t = e.target;
      if (t.closest('[data-ko]')) { showKo = true; draw(); return; }
      if (t.closest('[data-speak]')) { speakPlain(lines[idx][0]); return; }
      const p = t.closest('[data-pick]');
      if (p) { picked.push(pool[Number(p.dataset.pick)]); draw(); return; }
      const bk = t.closest('[data-back]');
      if (bk) { picked.splice(Number(bk.dataset.back), 1); draw(); return; }
      if (t.closest('[data-reset]')) { picked = []; draw(); return; }
      if (t.closest('[data-check]')) {
        const want = lines[idx][0].split(/\s+/).map(norm);
        const got = picked.map((p) => norm(p.t));
        const fb = $('#fb');
        if (got.length === want.length && got.every((g, i) => g === want[i])) {
          speakPlain(lines[idx][0]);
          fb.className = 'feedback ok'; fb.textContent = '정답! 🙌';
          setTimeout(() => {
            idx++;
            if (idx >= lines.length) { completeStage(song.no, st.id); stageSentence(song, set, st); return; }
            setup(); draw();
          }, 700);
        } else {
          fb.className = 'feedback bad'; fb.textContent = '순서나 단어를 다시 확인해 보세요';
          el.querySelector('#slot').classList.add('shake');
          setTimeout(() => el.querySelector('#slot') && el.querySelector('#slot').classList.remove('shake'), 500);
        }
      }
    };
  }

  /* ===== 3주차 · 듣고 받아쓰기 ===== */
  function stageDictation(song, set, st) {
    const el = $('#activity');
    const k = blanksFor();
    const items = song.lines.map(([en, ko]) => {
      const toks = en.split(/\s+/);
      const cand = toks.map((t, i) => ({ t, i })).filter((o) => norm(o.t).length >= 3);
      const n = Math.min(k, cand.length);
      const chosen = new Set();
      for (let j = 0; j < n; j++) chosen.add(cand[Math.floor(((j + 0.5) * cand.length) / n)].i);
      return { toks, chosen, ko };
    });
    const lines = items.map((it, li) => `
      <div class="dline">
        <span class="ln">${String(li + 1).padStart(2, '0')}</span>
        <div>
          <div class="dwords">${it.toks.map((t, i) => it.chosen.has(i)
            ? `<input data-li="${li}" data-i="${i}" data-ans="${esc(norm(t))}" data-full="${esc(t.replace(/[^A-Za-z']/g, ''))}" size="${Math.max(3, norm(t).length)}" autocomplete="off" spellcheck="false" aria-label="빈칸 ${li + 1}-${i + 1}">`
            : `<span>${esc(t)}</span>`).join(' ')}</div>
          ${level === 'high' ? `<button class="hidden-ko" data-ko="${li}">한글 뜻 보기</button>` : `<small>${esc(it.ko)}</small>`}
        </div>
      </div>`).join('');
    el.innerHTML = `
      <div class="act-head"><span class="kicker">${st.week} · ${st.name}</span><h2>빈칸 받아쓰기</h2>
        <p>위 재생기로 찬양을 들으며 빈칸을 채워 보세요. 한 줄씩 멈추고, 다 쓴 뒤 <b>채점</b>을 눌러요.</p></div>
      <div class="dlines">${lines}</div>
      <div class="row"><button class="btn" data-grade>채점하기</button><button class="ghost" data-reveal>정답 보기</button></div>
      <div class="feedback" id="fb"></div>`;
    const inputs = () => [...el.querySelectorAll('input[data-ans]')];
    const grade = () => {
      let ok = 0;
      inputs().forEach((inp) => {
        const good = norm(inp.value) === inp.dataset.ans && inp.value.trim() !== '';
        inp.classList.toggle('ok', good); inp.classList.toggle('bad', !good);
        if (good) ok++; else inp.title = '정답: ' + inp.dataset.full;
      });
      const total = inputs().length;
      const fb = $('#fb');
      if (ok === total) { fb.className = 'feedback ok'; fb.textContent = `🎧 완벽해요! ${total}/${total} 정답`; completeStage(song.no, st.id); }
      else { fb.className = 'feedback bad'; fb.textContent = `${ok}/${total} 정답 · 빨간 칸을 다시 들어 보세요 (칸에 마우스를 올리면 정답이 보여요)`; }
    };
    el.onclick = (e) => {
      if (e.target.closest('[data-grade]')) return grade();
      if (e.target.closest('[data-reveal]')) {
        inputs().forEach((inp) => { inp.value = inp.dataset.full; inp.classList.add('bad'); });
        $('#fb').className = 'feedback'; $('#fb').textContent = '정답을 확인하고 한 번 더 받아 적어 보세요';
        return;
      }
      const ko = e.target.closest('[data-ko]');
      if (ko) { const li = Number(ko.dataset.ko); ko.outerHTML = `<small>${esc(items[li].ko)}</small>`; }
    };
    el.onkeydown = (e) => {
      if (e.key !== 'Enter' || !e.target.matches('input[data-ans]')) return;
      const list = inputs(); const i = list.indexOf(e.target);
      if (i >= 0 && i < list.length - 1) list[i + 1].focus(); else grade();
    };
  }

  /* ===== 4주차 · 암송 & 묵상 =====
     가사 한 줄을 뜻 덩어리(누가 · 무엇을 하다 · 어디/어떻게 …)로 나눠 섞어 두고, 차례대로 눌러 문장을 완성해요 (2026-11-30)
     맞으면 덩어리가 문장 칸으로 쏙 · 반짝 소리 · 줄이 다 맞으면 노랗게 칠해지고 원어민이 읽어 준 뒤 다음 줄로 */
  const CH_BREAK = new Set(['and', 'but', 'or', 'that', 'when', 'where', 'while', 'as', 'for', 'to', 'with', 'in', 'on', 'of', 'from', 'by', 'at', 'into', 'over', 'through', 'like', 'will', 'would', 'has', 'have', 'had', 'is', 'are', 'was', 'were', 'can', 'shall', 'who', 'which', 'let', 'oh', 'o']);
  const CH_VERB = new Set(['will', 'would', 'has', 'have', 'had', 'is', 'are', 'was', 'were', 'can', 'shall', 'let', 'do', 'did', 'does']);
  const CH_PREP = new Set(['for', 'to', 'with', 'in', 'on', 'of', 'from', 'by', 'at', 'into', 'over', 'through', 'like']);
  const CH_LINK = new Set(['and', 'but', 'or', 'that', 'when', 'where', 'while', 'as', 'who', 'which']);
  const CH_NOUN = new Set(['i', 'you', 'we', 'he', 'she', 'they', 'it', 'my', 'your', 'our', 'his', 'her', 'their', 'the', 'a', 'an', 'this', 'all', 'so', 'jesus', 'god', 'lord', 'christ']);
  function chunksOf(line) {
    const words = String(line).trim().split(/\s+/).filter(Boolean);
    const out = [];
    let cur = [];
    words.forEach((w, i) => {
      const k = w.toLowerCase().replace(/[^a-z']/g, '');
      if (cur.length && CH_BREAK.has(k)) { out.push(cur); cur = []; }
      cur.push(w);
      if (/[,;:!?]$/.test(w) && i < words.length - 1) { out.push(cur); cur = []; }
    });
    if (cur.length) out.push(cur);
    // 너무 긴 덩어리는 반으로, 너무 많으면 짧은 것끼리 합쳐요 (2~5개)
    for (let i = 0; i < out.length; i++) if (out[i].length > 4) { const h = Math.ceil(out[i].length / 2); out.splice(i, 1, out[i].slice(0, h), out[i].slice(h)); }
    while (out.length > 5) {
      let best = 0, bl = 1e9;
      for (let i = 0; i < out.length - 1; i++) { const l = out[i].length + out[i + 1].length; if (l < bl) { bl = l; best = i; } }
      out.splice(best, 2, out[best].concat(out[best + 1]));
    }
    if (out.length === 1 && out[0].length > 1) { const h = Math.ceil(out[0].length / 2); out.splice(0, 1, out[0].slice(0, h), out[0].slice(h)); }
    // 첫 낱말로 품사 짐작: 조동사·be → 하다, 전치사 → 어디·어떻게, 접속사 → 이어 주기, 대명사·관사 → 누가·무엇, 누가 다음 덩어리 → 하다
    let prev = '';
    return out.map((ws) => {
      const k = ws[0].toLowerCase().replace(/[^a-z']/g, '');
      const kind = CH_VERB.has(k) ? 'v' : CH_PREP.has(k) ? 'p' : CH_LINK.has(k) || ((k === 'oh' || k === 'o') && ws.length === 1) ? 'l' : CH_NOUN.has(k) ? 'n' : prev === 'n' ? 'v' : 'n';
      prev = /,$/.test(ws[ws.length - 1]) ? '' : kind;
      return { text: ws.join(' '), kind };
    });
  }
  const CH_LABEL = { n: '누가 · 무엇', v: '하다', p: '어디 · 어떻게', l: '이어 주기' };

  function stageRecall(song, set, st) {
    const el = $('#activity');
    const noteKey = `note:${who()}:${song.no}`;
    const note = store.get(noteKey, '');
    const recallDone = { v: false };
    const lines = song.lines.map(([en, ko]) => ({ en, ko, ch: chunksOf(en) }));
    let li = 0, step = 0, miss = 0, order = [];
    el.innerHTML = `
      <div class="act-head"><span class="kicker">${st.week} · ${st.name}</span><h2>가사 암송 게임</h2>
        <p>한글 뜻을 보고, 섞인 덩어리를 <b>순서대로 톡톡</b> 눌러 영어 가사를 완성해요. 맞으면 반짝, 틀리면 흔들려요!</p></div>
      <div class="rc-game">
        <div class="rc-top"><b class="rc-no"></b><span class="rc-dots"></span></div>
        <p class="rc-ko"></p>
        <div class="rc-slot" aria-live="polite"></div>
        <div class="rc-pool"></div>
        <div class="rc-msg"></div>
        <div class="row rc-ctl"><button class="ghost sm" data-rc-hint>💡 다음 덩어리 힌트</button><button class="ghost sm" data-rc-say>🔊 원어민 듣기</button><button class="ghost sm" data-rc-skip>다음 줄 →</button></div>
      </div>
      <div class="pray">
        <h3>🙏 말씀 묵상</h3>
        <p>${esc(song.faith)}</p>
        <textarea id="note" placeholder="이 찬양을 부르며 주님이 주신 마음을 한두 문장으로 적어 보세요">${esc(note)}</textarea>
        <div class="row"><button class="ghost" data-note>묵상 저장</button><span class="ph" id="note-fb"></span></div>
      </div>
      <div class="feedback" id="fb"></div>`;
    const done = new Set();
    const g = (s) => el.querySelector(s);
    function draw() {
      const L = lines[li];
      g('.rc-no').textContent = `${li + 1} / ${lines.length}줄`;
      g('.rc-dots').innerHTML = lines.map((_, i) => `<i class="${done.has(i) ? 'on' : ''} ${i === li ? 'now' : ''}"></i>`).join('');
      g('.rc-ko').textContent = L.ko;
      g('.rc-slot').innerHTML = L.ch.map((c, i) => (i < step ? `<span class="rc-c in k-${c.kind}">${esc(c.text)}</span>` : `<span class="rc-c empty">${i === step ? '?' : ''}</span>`)).join('');
      g('.rc-pool').innerHTML = order.map((ci) => `<button type="button" class="rc-c k-${L.ch[ci].kind} ${ci < step ? 'used' : ''}" data-rc="${ci}" ${ci < step ? 'disabled' : ''}><small>${CH_LABEL[L.ch[ci].kind]}</small>${esc(L.ch[ci].text)}</button>`).join('');
      g('.rc-game').classList.toggle('lined', step >= L.ch.length);
    }
    function load(i) {
      li = i; step = 0; miss = 0;
      const n = lines[li].ch.length;
      do { order = shuffle([...Array(n).keys()]); } while (n > 1 && order.every((v, k) => v === k));
      g('.rc-msg').textContent = '';
      draw();
    }
    function lineDone() {
      done.add(li);
      draw();
      g('.rc-msg').innerHTML = miss ? `✔ 완성! (${miss}번 다시 했어요)` : '🌟 한 번에 완성! 최고예요';
      speakPlain(lines[li].en);
      if (done.size === lines.length) return finish();
      const next = lines.findIndex((_, i) => i > li && !done.has(i));
      const to = next >= 0 ? next : lines.findIndex((_, i) => !done.has(i));
      setTimeout(() => { if (to >= 0) load(to); }, 1600);
    }
    function finish() {
      recallDone.v = true;
      const fb = $('#fb');
      const curNote = (el.querySelector('#note').value || '').trim();
      fb.className = 'feedback ok';
      fb.textContent = curNote ? '🙏 모든 줄을 완성했어요! 완료 처리됩니다.' : '🙏 모든 줄을 완성했어요! 아래에 묵상을 한 줄 적고 저장하면 4주차가 완료돼요.';
      if (curNote) { store.set(noteKey, curNote); completeStage(song.no, st.id); }
    }
    el.onclick = (e) => {
      const b = e.target.closest('[data-rc]');
      if (b) {
        const ci = Number(b.dataset.rc);
        if (ci === step) {
          step++; sparkle(); draw();
          if (step >= lines[li].ch.length) lineDone();
        } else {
          miss++;
          b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
          g('.rc-msg').textContent = '앗, 그 다음 덩어리가 아니에요. 한글 뜻을 다시 보고 골라 봐요!';
        }
        return;
      }
      if (e.target.closest('[data-rc-hint]')) {
        const nb = el.querySelector(`[data-rc="${step}"]`);
        if (nb) { nb.classList.remove('hint'); void nb.offsetWidth; nb.classList.add('hint'); }
        return;
      }
      if (e.target.closest('[data-rc-say]')) { speakPlain(lines[li].en); return; }
      if (e.target.closest('[data-rc-skip]')) { load((li + 1) % lines.length); return; }
      if (e.target.closest('[data-note]')) {
        const text = (el.querySelector('#note').value || '').trim();
        if (!text) { $('#note-fb').textContent = '한 줄이라도 적어 주세요'; return; }
        store.set(noteKey, text);
        $('#note-fb').textContent = '저장했어요 ✔';
        if (recallDone.v) completeStage(song.no, st.id);
      }
    };
    el.onkeydown = null;
    load(0);
    if (isDone(song.no, st.id)) {
      const banner = document.createElement('div');
      banner.className = 'done-banner';
      banner.innerHTML = '✅ 4주차 암송 완료 · 이 곡을 외웠어요! <button class="ghost sm" data-again>다시 복습</button>';
      el.prepend(banner);
      banner.querySelector('[data-again]').onclick = () => banner.remove();
    }
  }

  /* ---------- 자기긍정 영어표현 (찬양팀 아이들) ---------- */
  function speakAt(text, rate, onEnd) {
    if (!('speechSynthesis' in window)) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US'; u.rate = rate;
    if (onEnd) u.onend = onEnd;
    speechSynthesis.speak(u);
  }

  function renderAffirm(g, i) {
    const groups = window.AFFIRM_GROUPS || [];
    const AF = window.AFFIRM || [];
    const G = groups[g - 1] || groups[0];
    if (!G) return;
    g = groups.indexOf(G) + 1;
    const items = AF.slice(G.from - 1, G.to);
    i = Math.min(Math.max(1, i), items.length);
    const it = items[i - 1];
    const n = G.from + i - 1;
    const doneCount = items.filter((_, k) => progress['af:' + (G.from + k)]).length;
    const isDone = !!progress['af:' + n];
    const grammar = `
      <section class="card af-grammar">
        <div class="act-head"><span class="kicker">함께 익혀요</span><h2>사람을 가리키는 말 (인칭대명사)</h2>
          <p>문장 속에서 누구를 말하는지 바꿔 보면 쉽게 외워져요.</p></div>
        <div class="board-wrap"><table class="pron">
          <tr><th></th><th>나</th><th>너</th><th>우리</th><th>그</th><th>그녀</th><th>그들</th><th>그것</th></tr>
          <tr><th>주격 (~는, ~가)</th><td>I</td><td>you</td><td>we</td><td>he</td><td>she</td><td>they</td><td>it</td></tr>
          <tr><th>목적격 (~를, ~에게)</th><td>me</td><td>you</td><td>us</td><td>him</td><td>her</td><td>them</td><td>it</td></tr>
          <tr><th>소유격 (~의)</th><td>my</td><td>your</td><td>our</td><td>his</td><td>her</td><td>their</td><td>its</td></tr>
          <tr><th>소유대명사 (~의 것)</th><td>mine</td><td>yours</td><td>ours</td><td>his</td><td>hers</td><td>theirs</td><td>-</td></tr>
        </table></div>
        <p class="ph" style="margin-top:10px">예) I love myself. (나는 나 자신을 사랑해) → Many people like me. (많은 사람들은 나를 좋아해)</p>
      </section>`;
    $('#app').innerHTML = `
      <section class="play-head"><a class="back" href="#home">← 처음으로</a>
        <h1>💖 자기긍정 표현<span>영어로 나를 칭찬하고 믿어요</span></h1></section>
      <div class="af-groups">${groups.map((x, k) => `<a class="af-pill ${k + 1 === g ? 'on' : ''}" href="#affirm/${k + 1}/1">${esc(x.title)}</a>`).join('')}</div>
      <section class="card af-card">
        <div class="af-top"><span class="tag">${n} / 100</span><span class="ph">이 묶음에서 외운 문장 ${doneCount}/${items.length}</span></div>
        <p class="af-en">${esc(it[0])}</p>
        <p class="af-ko">${esc(it[1])}</p>
        <div class="af-btns">
          <button type="button" class="spk big" data-af="say" aria-label="듣기">🔊</button>
          <button type="button" class="ghost" data-af="slow">🐢 천천히 듣기</button>
          <button type="button" class="ghost" data-af="speak">🎤 따라 말해보기</button>
        </div>
        <p class="feedback" id="af-fb"></p>
        <div class="af-nav">
          <a class="ghost" href="#affirm/${g}/${Math.max(1, i - 1)}">← 이전</a>
          <button type="button" class="btn ${isDone ? 'alt' : ''}" data-af="done">${isDone ? '✓ 외웠어요' : '외웠어요!'}</button>
          <a class="btn" href="#affirm/${g}/${Math.min(items.length, i + 1)}">다음 →</a>
        </div>
      </section>
      ${grammar}`;
    $('#app').onclick = (e) => {
      const b = e.target.closest('[data-af]'); if (!b) return;
      const fb = $('#af-fb');
      if (b.dataset.af === 'say') speakAt(it[0], 0.95);
      if (b.dataset.af === 'slow') speakAt(it[0], 0.55);
      if (b.dataset.af === 'done') {
        if (!progress['af:' + n]) { progress['af:' + n] = true; saveProgress(); addXp(5); pilsa('좋아요! 나를 칭찬하는 말을 외웠어요 💖'); }
        renderAffirm(g, i);
      }
      if (b.dataset.af === 'speak') {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SR) { fb.textContent = 'Chrome에서 열면 말한 내용을 확인할 수 있어요.'; return; }
        const rec = new SR(); rec.lang = 'en-US'; rec.interimResults = false;
        fb.textContent = '🎤 말해 보세요…';
        rec.onresult = (ev) => {
          const said = ev.results[0][0].transcript;
          const want = it[0].toLowerCase().replace(/[^a-z ]/g, '').split(/\s+/).filter(Boolean);
          const got = said.toLowerCase().replace(/[^a-z ]/g, '').split(/\s+/).filter(Boolean);
          const hit = want.filter((w) => got.includes(w)).length;
          const score = Math.round((hit / want.length) * 100);
          fb.textContent = `들린 말: “${said}” · ${score >= 80 ? '좋아요! 🎉' : '한 번 더 천천히 말해 봐요'}`;
        };
        rec.onerror = () => { fb.textContent = '소리를 듣지 못했어요. 다시 눌러 주세요.'; };
        rec.start();
      }
    };
  }

  /* 가사지: 송폼 순서대로 영어 · 한글 (인쇄용) */
  function renderSheet(no) {
    const song = songOf(no);
    if (!song) { location.hash = '#songs'; return; }
    const secs = (window.LYRICS || {})[no] || [{ label: '', lines: song.lines }];
    const body = secs.map((s) => `
      <div class="sheet-sec">
        ${s.label ? `<h3>${esc(s.label)}</h3>` : ''}
        ${s.lines.filter((l) => l[0]).map((l) => `<div class="sheet-line"><p class="se">${esc(l[0])}</p><p class="sk">${esc(l[1] || '')}</p></div>`).join('')}
      </div>`).join('');
    $('#app').innerHTML = `
      <a class="back sb-back no-print" href="#listen/${setOfSong(no).id}/${no}">← 곡 듣기로</a>
      <div class="sheet-page">
        ${songBanner(no, song, setOfSong(no))}
        <section class="card sheet">
          ${body}
        </section>
        <p class="sheet-foot">YEM 영어예배부 · Incheon Younglak Church English Ministry · yem-brown.vercel.app</p>
      </div>
      <div class="row no-print"><button class="btn" data-print>🖨️ 인쇄하기 · A4 한 장</button><span class="ph">배너와 가사가 A4 한 장에 딱 맞게 들어가요</span></div>`;
    $('#app').onclick = (e) => { if (e.target.closest('[data-print]')) { fitSheet(); window.print(); } };
  }

  /* 가사지 인쇄: 배너 + 가사를 A4 한 장에. 두 단으로 나누고 글자 크기를 줄여 가며 딱 맞춰요 */
  function fitSheet() {
    const sh = document.querySelector('.sheet-page .sheet');
    if (!sh) return;
    const m = document.createElement('div');
    m.className = 'sheet sheet-measure';
    m.innerHTML = sh.innerHTML;
    document.body.appendChild(m);
    let fs = 22;
    const set = () => m.style.setProperty('--pfs', fs + 'px');
    set();
    while (m.offsetHeight > 800 && fs > 6.5) { fs -= 0.25; set(); }
    m.remove();
    sh.style.setProperty('--pfs', fs + 'px');
  }
  window.addEventListener('beforeprint', fitSheet);

  /* ---------- 말씀 암송 (초등 암송 메뉴) ---------- */
  const verseOf = (no) => VERSES.find((v) => v.no === no);
  const setOfSong = (no) => ALL_SETS.find((s) => s.songs.includes(no)) || ALL_SETS[ALL_SETS.length - 1];
  const verseDone = (no) => !!progress['v:' + no];
  function completeVerse(no) {
    if (progress['v:' + no]) return;
    progress['v:' + no] = true;
    saveProgress();
    addXp(20);
    const { set, wv, ym } = weekInfo();
    if (set && set.songs.includes(no) && set.songs.every((n) => progress['v:' + n]) && !progress['mv:' + ym]) {
      progress['mv:' + ym] = true; saveProgress(); addXp(30);
      pilsa('이번 달 말씀 4개를 모두 모았어요! 👑 왕관 보너스 +30 XP', 'big');
    } else if (wv && wv.no === no && !progress['wv:' + ym + ':' + wv.wk]) {
      progress['wv:' + ym + ':' + wv.wk] = true; saveProgress(); addXp(10);
      pilsa('이번 주 미션 클리어! 🎁 보너스 +10 XP', 'big');
    } else {
      pilsa('말씀을 외웠어요! 🙏 오늘도 하나님 말씀을 마음에 담았어요');
    }
  }

  /* 이번 주 · 이번 달 말씀 (홈 화면과 같은 규칙) */
  function weekInfo() {
    const cur = currentSetFor();
    const set = cur.set || SETS[0];
    const wv = window.ABOUT && ABOUT.weekVerse ? ABOUT.weekVerse(set) : null;
    const t = new Date();
    const ym = `${t.getFullYear()}-${t.getMonth() + 1}`;
    return { cur, set, wv, ym };
  }
  function verseCardsHTML(nos, c) {
    return nos.map((no) => {
      const v = verseOf(no);
      if (!v) return '';
      const songName = no === 0 ? '주기도문' : `#${no} ${songOf(no).title}`;
      return `<a class="card vcard" href="#verse/${no}" style="--c:${c.c}">
          <div class="vtop"><span class="tag">${esc(v.ref)}</span>${verseDone(no) ? '<span class="vdone">✓ 외움</span>' : '<span class="vxp">+20 XP</span>'}</div>
          <p class="ven">${esc(v.en)}</p>
          <p class="vko">${esc(v.ko)}</p>
          <p class="vref">— ${esc(v.refEn)} · ${esc(v.ref)}</p>
          <small>${esc(songName)}</small></a>`;
    }).join('');
  }
  function renderVerses() {
    const { cur, set, wv } = weekInfo();
    const groups = ALL_SETS.map((s) => {
      const c = conceptOf(s.id);
      const done = s.songs.filter((no) => verseDone(no)).length;
      return `<section class="section"><div class="section-head"><h2>${c.title}</h2><p>${s.name} · ${done}/${s.songs.length}</p></div><div class="grid vgrid">${verseCardsHTML(s.songs, c)}</div></section>`;
    }).join('');
    const allDone = VERSES.filter((v) => verseDone(v.no)).length;
    let hero = '';
    if (wv) {
      const wDone = verseDone(wv.no);
      const slots = set.songs.map((no, i) => `<li class="${verseDone(no) ? 'on' : ''} ${no === wv.no ? 'now' : ''}"><a href="#verse/${no}"><b>${i + 1}주</b><span>${verseDone(no) ? '✓' : no === wv.no ? 'NOW' : '?'}</span></a></li>`).join('');
      const mDone = set.songs.filter((no) => verseDone(no)).length;
      hero = `
      <section class="vw-hero">
        <p class="vw-kicker">🎄 THIS WEEK · ${cur.month}월 ${wv.wk}주차 암송 말씀</p>
        <p class="vw-en" lang="en">“${esc(wv.en)}”</p>
        <p class="vw-ref">${esc(wv.refEn)} · ${esc(wv.ref)}</p>
        <p class="vw-ko">${esc(wv.ko)}</p>
        <div class="vw-act">
          ${wDone ? `<span class="vw-clear">WEEK CLEAR ✓</span><a class="ghost" href="#verse/${wv.no}">한 번 더 연습하기</a>`
            : `<a class="hud-go" href="#verse/${wv.no}">이 말씀 외우기 ▶</a><span class="vw-reward">+20 XP · 이번 주 보너스 <b>+10 XP</b></span>`}
        </div>
        <div class="vw-month">
          <p><b>${cur.month}월 말씀 모으기 ${mDone}/${set.songs.length}</b><span>4개를 모두 모으면 👑 <b>+30 XP</b></span></p>
          <ol>${slots}</ol>
        </div>
      </section>`;
    }
    $('#app').innerHTML = `
      ${window.yemBanner({ img: 'verses', alt: '베들레헴 하늘에 빛나는 큰 별', kicker: 'BIBLE VERSE', q: 'I have hidden your word in my heart.', ko: '“주의 말씀을 내 마음에 두었나이다”', ref: '시편 119:11', big: '말씀<br><em>암송</em>', title: `✍️ 지금까지 <em>${allDone}개</em> 외웠어요` })}
      <p class="ph page-note">듣고 → 빈칸 → 처음부터 외워 쓰기 순서예요.</p>
      ${hero}
      <details class="vw-more">
        <summary><span class="vw-q"><b>${wv && verseDone(wv.no) ? '이번 주 말씀 완료! 더 외워 볼까요?' : '더 외워 보시겠어요?'}</b><small>다른 찬양의 말씀도 도전해요 · 한 구절마다 +20 XP</small></span><span class="vw-yes">네, 더 할래요!</span></summary>
        ${groups}
      </details>`;
  }

  function renderVerse(no) {
    const v = verseOf(no);
    if (!v) { location.hash = '#verses'; return; }
    const set = setOfSong(no);
    const c = conceptOf(set.id);
    const words = v.en.split(/\s+/);
    const every = level === 'kids' ? 4 : level === 'mid' ? 3 : 2;
    const blanks = new Set();
    words.forEach((w, i) => { if (i > 0 && (i % every) === every - 1 && norm(w).length >= 2) blanks.add(i); });
    const nxtNo = (() => { const list = VERSES.map((x) => x.no); const i = list.indexOf(no); return i >= 0 && i < list.length - 1 ? list[i + 1] : null; })();
    $('#app').innerHTML = `
      <section class="play-head" style="--c:${c.c}">
        <a class="back" href="#verses">← 말씀 암송 목록</a>
        <h1>${esc(v.ref)} <small>${esc(v.refEn)}</small><span>${no === 0 ? '주기도문' : '#' + no + ' ' + esc(songOf(no).title)} ${verseDone(no) ? '· ✅ 외웠어요' : ''}</span></h1>
      </section>
      <section class="card activity vpage" style="--c:${c.c}">
        <div class="vsteps"><span>① 듣고 따라 읽기</span><span>② 빈칸 채우기</span><span>③ 처음부터 외워 쓰기</span></div>
        <div class="act-head"><span class="kicker">① 듣고 따라 읽기</span><h2>말씀 소리 내어 읽기</h2><p>🔊을 누르면 읽어 줘요. 지나가는 단어가 색으로 보여요.</p></div>
        <div class="verse-card">
          <p class="verse-en" id="ven">${words.map((w, i) => `<span class="w" data-wi="${i}">${esc(w)}</span>`).join(' ')}</p>
          ${level === 'high' ? '<button class="hidden-ko" data-vko>한글 뜻 보기</button>' : `<p class="verse-ko">${esc(v.ko)}</p>`}
          <p class="vref">— ${esc(v.refEn)} · ${esc(v.ref)}</p>
          <div class="row"><button type="button" class="spk big" data-vsay aria-label="말씀 듣기">🔊</button><span class="ph">누르고 따라 읽어요</span></div>
        </div>
        <div class="divider"></div>
        <div class="act-head"><span class="kicker">② 빈칸 채우기</span><h2>빈칸에 알맞은 단어를 써요</h2></div>
        <div class="dwords verse-blank" id="vblank">${words.map((w, i) => blanks.has(i)
          ? `<input data-bi="${i}" data-ans="${esc(norm(w))}" size="${Math.max(3, norm(w).length)}" autocomplete="off" spellcheck="false" aria-label="빈칸">`
          : `<span>${esc(w)}</span>`).join(' ')}</div>
        <div class="row"><button class="btn" data-bcheck>확인</button></div>
        <div class="feedback" id="vfb"></div>
        <div class="divider"></div>
        <div class="act-head"><span class="kicker">③ 처음부터 외워 쓰기</span><h2>보지 않고 적어 보세요</h2><p>80% 이상 맞으면 말씀을 외운 거예요!</p></div>
        <div class="vfull-wrap"><textarea id="vfull" class="vfull" placeholder="말씀을 보지 않고 영어로 적어 보세요"></textarea><div class="red-stamp" id="vstamp" hidden aria-hidden="true"></div></div>
        <p class="vfull-auto">다 적고 잠깐 기다리면 저절로 채점해 줘요 ✍️</p>
        <div class="vmarks" id="vmarks" aria-live="polite"></div>
        <div class="row"><button class="ghost" data-vhint>첫 글자 힌트</button><button class="btn" data-vfull>외워 쓴 것 확인</button><button class="ghost" data-vreveal>정답 보기</button></div>
        <div class="feedback" id="vfull-fb"></div>
      </section>
      <div class="play-foot"><a class="back" href="#verses">← 목록</a>${nxtNo !== null ? `<a class="btn" href="#verse/${nxtNo}">다음 말씀 →</a>` : ''}</div>`;

    const el = $('.vpage');
    el.onclick = (e) => {
      if (e.target.closest('[data-vsay]')) { speakLine($('#ven'), v.en); return; }
      if (e.target.closest('[data-vko]')) { e.target.outerHTML = `<p class="verse-ko">${esc(v.ko)}</p>`; return; }
      if (e.target.closest('[data-bcheck]')) {
        let ok = 0, total = 0;
        $$('#vblank input').forEach((inp) => {
          total++;
          const good = norm(inp.value) === inp.dataset.ans && inp.value.trim() !== '';
          inp.classList.toggle('ok', good); inp.classList.toggle('bad', !good);
          if (good) ok++;
        });
        const fb = $('#vfb');
        if (ok === total) {
          fb.className = 'feedback ok'; fb.textContent = `🎉 ${total}/${total} 정답! 정말 잘했어요! 원어민 목소리로 한 번 더 들어 봐요.`;
          sparkle(); pilsa(['빈칸을 모두 맞혔어요! 최고예요 👏', '말씀이 마음에 쏙 들어왔어요 💛', '와! 하나도 안 틀렸어요 ✨'][Math.floor(Math.random() * 3)]);
          setTimeout(() => speakLine($('#ven'), v.en), 600);
        }
        else { fb.className = 'feedback bad'; fb.textContent = `${ok}/${total} 정답 · 빨간 칸을 다시 생각해 보세요`; }
        return;
      }
      if (e.target.closest('[data-vhint]')) {
        $('#vfull-fb').className = 'feedback';
        $('#vfull-fb').textContent = '힌트: ' + words.map((w) => w[0] + '_'.repeat(Math.max(0, w.replace(/[^A-Za-z]/g, '').length - 1))).join(' ');
        return;
      }
      if (e.target.closest('[data-vfull]')) { gradeFull(true); return; }
      if (e.target.closest('[data-vreveal]')) { $('#vfull-fb').className = 'feedback'; $('#vfull-fb').textContent = '정답: ' + v.en; }
    };

    /* 보지 않고 쓰기 채점: 순서대로 단어를 맞춰 보고 (철자 하나 틀린 건 '거의!'), 80% 이상이면 빨간 동그라미 */
    let lastGraded = '';
    function gradeFull(byButton) {
      const typed = $('#vfull').value;
      if (!typed.trim()) { if (byButton) { $('#vfull-fb').className = 'feedback bad'; $('#vfull-fb').textContent = '먼저 말씀을 적어 보세요'; } return; }
      if (!byButton && typed === lastGraded) return;
      lastGraded = typed;
      const want = words.map((w) => ({ raw: w, n: norm(w) })).filter((x) => x.n);
      const got = typed.split(/\s+/).map(norm).filter(Boolean);
      const marks = alignWords(want.map((x) => x.n), got);
      const score = marks.filter((m) => m !== 'miss').length; // 철자 한 글자 차이는 맞은 걸로 (따로 알려 줘요)
      const nears = marks.filter((m) => m === 'near').length;
      const ratio = want.length ? score / want.length : 0;
      const pct = Math.round(ratio * 100);
      $('#vmarks').innerHTML = want.map((x, i) => `<span class="vm ${marks[i]}">${esc(x.raw)}${marks[i] === 'near' ? '<small>거의!</small>' : ''}</span>`).join(' ');
      const fb = $('#vfull-fb');
      const stamp = $('#vstamp');
      if (ratio >= 0.8) {
        fb.className = 'feedback ok';
        fb.textContent = `🙏 ${pct}% 맞았어요! ${pct === 100 && !nears ? '완벽해요!' : pct === 100 ? `노란 단어 철자 ${nears}개만 고치면 완벽해요!` : '거의 다 외웠어요!'} 말씀을 마음에 새겼어요.`;
        stamp.hidden = false;
        stamp.innerHTML = `<svg viewBox="0 0 200 200"><path d="M100 18 C 150 16, 184 52, 182 100 C 180 150, 146 184, 98 182 C 48 180, 16 146, 18 98 C 20 54, 52 22, 106 20" /></svg><b>참 잘했어요!</b><small>${pct}%</small>`;
        stamp.classList.remove('draw'); void stamp.offsetWidth; stamp.classList.add('draw');
        sparkle();
        completeVerse(no);
        pilsa(['말씀을 다 외웠어요! 하나님이 기뻐하세요 🙏', '보지 않고 썼어요! 정말 대단해요 🌟', '말씀 챔피언이에요! 👑'][Math.floor(Math.random() * 3)]);
        setTimeout(() => speakLine($('#ven'), v.en), 900);
      } else {
        stamp.hidden = true;
        fb.className = 'feedback bad';
        fb.textContent = `${pct}% 맞았어요 · 빨간 단어를 다시 떠올려 보세요. 힌트를 봐도 괜찮아요!`;
      }
    }
    let autoT = null;
    $('#vfull').addEventListener('input', () => {
      clearTimeout(autoT);
      $('#vstamp').hidden = true;
      const n = $('#vfull').value.split(/\s+/).filter(Boolean).length;
      if (n >= Math.ceil(words.length * 0.6)) autoT = setTimeout(() => gradeFull(false), 1500);
    });
  }

  /* 단어 맞추기: 순서대로 가장 많이 맞는 짝을 찾아요 (철자 한 글자 차이는 'near') */
  function editDist(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    return d[a.length][b.length];
  }
  function alignWords(want, got) {
    const sim = (a, b) => (a === b ? 2 : (a.length >= 4 && editDist(a, b) <= 1) ? 1 : 0);
    const n = want.length, m = got.length;
    const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
      const s2 = sim(want[i], got[j]);
      dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1], s2 ? s2 + dp[i + 1][j + 1] : 0);
    }
    const out = new Array(n).fill('miss');
    let i = 0, j = 0;
    while (i < n && j < m) {
      const s2 = sim(want[i], got[j]);
      if (s2 && dp[i][j] === s2 + dp[i + 1][j + 1]) { out[i] = s2 === 2 ? 'ok' : 'near'; i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) i++;
      else j++;
    }
    return out;
  }

  /* ---------- 외부 모듈(practice.js)과 공유 ---------- */
  window.YEM = {
    route,
    $, $$, esc, norm, store, STAGES, songOf, setOf, setOfSong, conceptOf, flatPairs, lessonPairs, wordSpans, fmt, nextSong,
    flatLyrics, speakPlain, pilsa, markRead, isRead, completeStage, stageWords,
  };
  PRACTICE.init(window.YEM);
  LEARN.init(window.YEM);

  /* ---------- 시작 ---------- */
  loadStudent();
  renderTop();
  route();
  // 처음 들어올 때는 친구 선택 창을 띄우지 않아요 (위의 '친구 선택'을 누를 때만)
})();
