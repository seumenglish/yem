/* YEM 리더 (#challenge 아이 화면 · #admin 관리자 화면)
   기록은 비공개 서버(Supabase 함수 "yem")에만 있어요. 이 파일에는 이름 · 사진이 들어 있지 않아요.
   서버가 매번 권한을 검사해요: 아이 열쇠 = 자기 기록만, 관리자 열쇠 = 역할별(리더 대표 · 임명 리더 · 목사님 · 운영진). */
window.LEADERS = (() => {
  const API = 'https://wtfeoakjzzjkcpstultn.supabase.co/functions/v1/yem';
  const RACE_API = 'https://wtfeoakjzzjkcpstultn.supabase.co/functions/v1/yem-race';
  const SITE = 'https://yem-brown.vercel.app';
  const DEPTS = [['유치부', '🧸', 'Kindergarten'], ['초등부', '🎒', 'Elementary'], ['중고등부', '🎧', 'Youth'], ['성인부', '🙏', 'Adults']];
  const DOW = ['일', '월', '화', '수', '목', '금', '토'];
  const DOW_EN = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const ROLE = { leader_admin: '리더 대표', pastor: '목사님', exec_staff: '최고 운영진', leader: '임명 리더' };
  const IDLE_MIN = 20; // 관리자 화면: 20분 동안 안 쓰면 자동으로 잠겨요
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const br = (s) => esc(s).replace(/\n/g, '<br>');
  const ls = {
    get(k, d) { try { const v = localStorage.getItem('yem.lead.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('yem.lead.' + k, JSON.stringify(v)); } catch (e) { /* 무시 */ } },
    del(k) { try { localStorage.removeItem('yem.lead.' + k); } catch (e) { /* 무시 */ } },
  };
  const ss = {
    get(k) { try { return sessionStorage.getItem('yem.lead.' + k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem('yem.lead.' + k, v); } catch (e) { /* 무시 */ } },
    del(k) { try { sessionStorage.removeItem('yem.lead.' + k); } catch (e) { /* 무시 */ } },
  };
  const MSG = {
    bad_code: '코드가 맞지 않아요. 선생님께 YEM 코드를 물어봐요. (Wrong code)',
    bad_password: '비밀번호가 맞지 않아요.',
    bad_setup_key: '처음 설정 열쇠가 맞지 않아요.',
    weak: '빈칸을 채워 주세요. (비밀번호 6자 이상, 코드 4자 이상)',
    not_open: '지금은 챌린지 기간이 아니에요.',
    auth: '다시 들어와 주세요.',
    forbidden: '이 기능은 볼 수 있는 권한이 없어요.',
    too_big: '사진이 너무 커요. 다른 사진으로 해 주세요.',
    bad_image: '사진 파일만 올릴 수 있어요.',
    already: '이미 저장되어 있어요.',
    dup_name: '출석부에 같은 이름이 벌써 있어요. ← 부서 고르기로 가서 내 이름을 눌러요.',
    bad_pin: '비밀번호가 달라요. 아래 “비밀번호를 잊어버렸어요”를 눌러 봐요.',
    need_pin: '이 이름은 비밀번호가 있어요. 비밀번호 4자리를 넣어요.',
    network: '인터넷 연결을 확인하고 다시 해 주세요.',
  };
  async function api(a, body = {}) {
    // 관리자 열쇠 하나를 여러 선생님이 함께 써도, 지금 쓰는 사람 이름(이 기기)을 함께 보내요
    if (body.at && !body.by_name) { const bn = byName(); if (bn) body = { ...body, by_name: bn }; }
    let r;
    try { r = await fetch(API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ a, ...body }) }); }
    catch (e) { throw new Error('network'); }
    const j = await r.json().catch(() => ({ error: 'server' }));
    if (!r.ok || j.error) throw new Error(j.error || 'server');
    return j;
  }
  const errText = (e) => MSG[e.message] || `잠시 후 다시 해 주세요. (${esc(e.message)})`;
  function shrink(file) {
    return new Promise((res, rej) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const k = Math.min(1, 1280 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        res(c.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('bad_image')); };
      img.src = url;
    });
  }
  const dayList = (ch) => Array.from({ length: ch.days }, (_, i) => {
    const d = new Date(Date.parse(ch.start) + i * 864e5);
    return { iso: d.toISOString().slice(0, 10), dow: d.getUTCDay(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), i };
  });
  const md = (iso) => `${Number(iso.slice(5, 7))}/${Number(iso.slice(8, 10))}`;
  // 이 기기의 "내 이름 · 캐릭터"(공부방)와 XP, 찬양 완주 곡 수
  function localFor(sid) {
    try {
      const st = JSON.parse(localStorage.getItem('yem.students') || '[]');
      const cur = sid !== undefined ? sid : JSON.parse(localStorage.getItem('yem.cur') || 'null');
      const who = cur || 'guest';
      const p = JSON.parse(localStorage.getItem('yem.p:' + who) || '{}');
      const keys = Object.keys(p);
      return { sid: cur, name: (st.find((x) => x.id === cur) || {}).name || '', xp: Number(localStorage.getItem('yem.xp:' + who) || 0),
        songs: keys.filter((k) => /:complete$/.test(k)).length, stages: keys.filter((k) => !/:complete$/.test(k)).length };
    } catch (e) { return { sid: null, name: '', xp: 0, songs: 0, stages: 0 }; }
  }
  const local = () => localFor();
  const banner = (big, title) => (window.yemBanner ? window.yemBanner({
    img: 'me', alt: '어린 예수님이 어린양과 함께 즐겁게 뛰어가는 그림', kicker: 'YEM LEADER LOUNGE · 리더 라운지',
    q: 'Give thanks to the LORD, for he is good.', ko: '“여호와께 감사하라 그는 선하시며”', ref: '시편 107:1', big, title,
  }) : `<h1>${big}</h1>`);
  // 창(모달)도 뒤로 가기에 들어가요: 휴대폰 ← 뒤로 가기 = 창만 닫기 (홈페이지 처음으로 가지 않게)
  const mStack = [];
  let mSkip = 0;
  const mWait = [];
  window.addEventListener('popstate', () => {
    if (mSkip) { mSkip--; if (!mSkip) mWait.splice(0).forEach((f) => f()); return; }
    const top = mStack.pop();
    if (top) top.kill();
  });
  function modal(html) {
    const el = document.createElement('div');
    el.className = 'ld-modal';
    el.innerHTML = `<div class="ld-modal-in" role="dialog" aria-modal="true"><div class="ld-x-bar"><button type="button" class="ld-x" data-ld-close aria-label="닫기">✕</button></div>${html}<button type="button" class="ld-x-bottom" data-ld-close>닫기</button></div>`;
    // 안에 '알겠어요' 같은 닫기 버튼이 이미 있으면 아래 '닫기'는 빼요
    if (el.querySelectorAll('[data-ld-close]').length > 2) el.querySelector('.ld-x-bottom').remove();
    const realRemove = Element.prototype.remove.bind(el);
    const entry = { kill: () => { realRemove(); document.body.classList.toggle('ld-modal-open', mStack.length > 0); } };
    el.remove = () => {
      const i = mStack.indexOf(entry);
      realRemove();
      if (i < 0) return;
      mStack.splice(i, 1);
      document.body.classList.toggle('ld-modal-open', mStack.length > 0);
      mSkip++; history.back();
    };
    el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-ld-close]')) el.remove(); });
    document.body.appendChild(el);
    document.body.classList.add('ld-modal-open');
    const push = () => { if (!el.isConnected) return; try { history.pushState({ ldm: 1 }, ''); mStack.push(entry); } catch (e) { /* 무시 */ } };
    if (mSkip) mWait.push(push); else push();
    return el;
  }
  // 📷 사진 크게 보기: ◀ ▶ 로 넘겨 봐요 (list = [{url, label}])
  function photoViewer(list, i) {
    if (!list.length) return;
    const el = modal('<div class="ld-pv"></div>');
    el.classList.add('ld-pv-modal');
    const box = el.querySelector('.ld-pv');
    const draw = () => {
      const x = list[i];
      box.innerHTML = `<p class="ld-pv-label"><b>${esc(x.label || '')}</b>${list.length > 1 ? ` <small>${i + 1} / ${list.length}</small>` : ''}</p>
        <div class="ld-pv-img">${x.url ? `<img src="${esc(x.url)}" alt="${esc(x.label || '인증 사진')}">` : '<p class="ld-muted">사진 없이 인증했어요 ✅</p>'}</div>
        ${list.length > 1 ? `<div class="ld-pv-nav"><button type="button" class="ld-big" data-pv="-1" ${i ? '' : 'disabled'}>◀ 앞</button><button type="button" class="ld-big" data-pv="1" ${i < list.length - 1 ? '' : 'disabled'}>뒤 ▶</button></div>` : ''}`;
    };
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-pv]'); if (b) { i = Math.max(0, Math.min(list.length - 1, i + Number(b.dataset.pv))); draw(); } });
    draw();
    return el;
  }
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (x) { /* 무시 */ }
      ta.remove(); return ok;
    }
  }

  /* ---------- 배지 모양 (그림은 나중에 GPT로 바꿔요) ---------- */
  const BADGE_LOOK = {
    sprout: ['🌱', 'white'], bronze: ['🥉', 'bronze'], silver: ['🥈', 'silver'], gold: ['👑', 'gold'],
    challenge: ['🙏', 'rainbow'], serve: ['🤲', 'rainbow'], welcome: ['🤝', 'rainbow'], journal7: ['✏️', 'rainbow'], attend4: ['⛪', 'rainbow'], birthday: ['🎂', 'rainbow'],
  };
  const BADGE_ALL = [
    ['sprout', '새싹 배지', '처음 YEM 리더가 되면'], ['bronze', '브론즈 배지', '찬양 5곡 완주'], ['silver', '실버 배지', '찬양 10곡 완주'], ['gold', '골드 리더 배지', '찬양 20곡 완주'],
    ['challenge', '챌린지 수료 배지', '챌린지를 끝까지'], ['serve', '섬김 배지', '숨은 섬김을 하면'], ['welcome', '환영 배지', '새 친구 짝꿍이 되면'], ['journal7', '감사 일기 배지', '감사 일기 7번'],
    ['attend4', '예배 개근 배지', '주일 예배 4번'], ['birthday', '생일 축하 배지', '생일 주간에'],
  ];
  const badgeIcon = (key, on = true) => { const [e, c] = BADGE_LOOK[key.split(':')[0]] || ['🏅', 'rainbow']; return `<span class="ld-badge ${c} ${on ? '' : 'off'}"><i>${e}</i></span>`; };

  /* =====================================================================
     아이 화면 (#challenge)
     ===================================================================== */
  const kid = { root: null, data: null, view: 'home', busy: false };
  const profiles = () => ls.get('profiles', []);
  const curProfile = () => { const ps = profiles(); return ps.find((p) => p.mid === ls.get('cur', null)) || ps[0] || null; };
  const shell = (inner, title = '🙏 감사기도 · 배지 · 감사 일기 · 메시지') => {
    kid.root.innerHTML = `${banner('리더<br><em>라운지</em>', title)}<section class="ld-wrap">${inner}</section><p class="ld-staff"><a href="#admin">🔑 선생님 · 관리자 페이지 들어가기</a></p>`;
    setTimeout(() => raceFill(), 0);
  };



  // 라운지 이름을 이 기기의 "나의 공부방" 이름과 하나로 묶어요 (두 번 등록하지 않게)
  function linkStudent(p, makeCur) {
    if (!p) return;
    try {
      const before = (localStorage.getItem('yem.students') || '') + (localStorage.getItem('yem.cur') || '');
      const st = JSON.parse(localStorage.getItem('yem.students') || '[]');
      let s = (p.sid && st.find((x) => x.id === p.sid)) || st.find((x) => x.lead === p.mid) || st.find((x) => !x.lead && x.name === p.label);
      if (!s) { s = { id: 's' + Date.now().toString(36), name: p.label }; st.push(s); }
      s.lead = p.mid;
      localStorage.setItem('yem.students', JSON.stringify(st));
      if (makeCur || !JSON.parse(localStorage.getItem('yem.cur') || 'null')) localStorage.setItem('yem.cur', JSON.stringify(s.id));
      if (p.sid !== s.id) ls.set('profiles', profiles().map((x) => (x.mid === p.mid ? { ...x, sid: s.id } : x)));
      const after = (localStorage.getItem('yem.students') || '') + (localStorage.getItem('yem.cur') || '');
      if (before !== after && window.YEM_STUDENTS) window.YEM_STUDENTS.reload();
    } catch (e) { /* 저장 불가 무시 */ }
  }
  // 한 휴대폰을 가족이 같이 써요 (2026-12-07 윤희쌤): 공부방 이름 하나 = 라운지 이름 하나.
  // 예전에는 '＋ 가족'으로 둘째를 넣으면 지금 쓰던 사람의 공부방 이름에 같이 붙어서 위쪽 이름과 라운지 이름이 달라졌어요 → 저절로 바로잡아요 (기록은 그대로)
  const sameName = (n, me) => { const k = (v) => String(v || '').replace(/\s+/g, '').toLowerCase(); return !!n && [me.char_name, me.name_en, me.name_ko].some((v) => v && k(v) === k(n)); };
  // 위쪽 이름표와 라운지 이름이 다른 사람이면 나눠요: 라운지 사람은 자기 이름(예: Stella)으로 새 공부방
  function splitFromStudent(p, me) {
    try {
      const st = studentsLS(); const so = st.find((x) => x.id === p.sid);
      if (so && so.lead === p.mid) delete so.lead;
      localStorage.setItem('yem.students', JSON.stringify(st));
    } catch (e) { /* */ }
    const label = me.name_en || me.char_name || me.name_ko;
    ls.set('profiles', profiles().map((x) => (x.mid === p.mid ? { ...x, sid: null, label } : x)));
    linkStudent(profiles().find((x) => x.mid === p.mid), true);
  }
  // 이름은 라운지 기록 그대로 (2026-12-07 윤희쌤: "Lucy는 전윤희 하나야. 아이마다 영어 이름 · 한국 이름이 그대로")
  // 위쪽 이름표 = 그 사람의 영어 이름(없으면 한국 이름). 예전에 다른 사람 이름(Lucy)이 붙은 것도 저절로 고쳐요.
  const nim = (n) => (/님$/.test(n || '') ? n : `${n}님`);
  function syncName(p, me) {
    if (!p || !me) return;
    const en = me.name_en || ''; // char_name은 가입할 때 그 휴대폰의 다른 이름(예: Lucy)이 들어간 경우가 많아서 안 써요
    const want = en || me.name_ko || '';
    if (!want) return;
    const x = profiles().find((y) => y.mid === p.mid);
    if (x && (x.en2 !== en || x.nm !== me.name_ko || x.label !== want)) ls.set('profiles', profiles().map((y) => (y.mid === p.mid ? { ...y, en2: en, nm: me.name_ko, label: want } : y)));
    try {
      const st = studentsLS(); const so = x && x.sid && st.find((y) => y.id === x.sid);
      if (so && so.name !== want) { so.name = want; localStorage.setItem('yem.students', JSON.stringify(st)); if (window.YEM_STUDENTS) window.YEM_STUDENTS.reload(); }
    } catch (e) { /* */ }
  }
  // 같은 휴대폰의 다른 가족 이름도 한 번씩 라운지 기록으로 맞춰요
  async function syncFamily(cur) {
    for (const x of profiles()) {
      if (x.mid === cur.mid || 'en2' in x) continue;
      try { const r = await api('home', { mt: x.mt, songs: localFor(x.sid).songs }); syncName(x, r.me); } catch (e) { /* */ }
    }
  }
  function nameCheck(p, D) {
    if (!p || p.ok || kid.asked === p.mid) return;
    const so = p.sid && studentsLS().find((x) => x.id === p.sid);
    if (!so || sameName(so.name, D.me)) return;
    kid.asked = p.mid;
    const who = D.me.name_ko || D.me.name_en || D.me.char_name;
    const en = D.me.name_en || D.me.char_name;
    const el = modal(`<div class="ld-center ld-namechk"><h3>잠깐! 확인해요</h3>
      <p>위쪽 이름표는 <b>${esc(so.name)}</b>인데,<br>리더 라운지는 <b>${esc(who)}${en && en !== who ? ` (${esc(en)})` : ''}</b>님이에요.</p>
      <p class="ld-muted">두 이름이 같은 사람인가요?</p>
      <div class="ld-row ld-center-row"><button type="button" class="ld-big" data-nc="split">아니에요, 따로 나눠 주세요</button><button type="button" class="ld-chip" data-nc="same">네, 같은 사람이에요</button></div></div>`);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-nc]'); if (!b) return;
      if (b.dataset.nc === 'same') ls.set('profiles', profiles().map((x) => (x.mid === p.mid ? { ...x, ok: 1 } : x)));
      else splitFromStudent(p, D.me);
      el.remove(); kidDraw();
    });
  }
  const studentsLS = () => { try { return JSON.parse(localStorage.getItem('yem.students') || '[]'); } catch (e) { return []; } };
  const curSid = () => { try { return JSON.parse(localStorage.getItem('yem.cur') || 'null'); } catch (e) { return null; } };
  function healLinks() {
    try {
      const st = studentsLS(); const ps = profiles(); let ch = false;
      const bySid = {};
      ps.forEach((x) => { if (x.sid) (bySid[x.sid] = bySid[x.sid] || []).push(x); });
      Object.keys(bySid).forEach((sid) => {
        const arr = bySid[sid]; const so = st.find((x) => x.id === sid);
        if (!so) { arr.forEach((x) => { x.sid = null; }); ch = true; return; }
        if (arr.length < 2) return;
        const owner = arr.find((x) => x.label === so.name) || arr[0]; // 이름이 같은 사람 → 아니면 먼저 들어온 사람이 주인
        arr.forEach((x) => { if (x !== owner) { x.sid = null; ch = true; } });
        if (so.lead !== owner.mid) { so.lead = owner.mid; ch = true; }
      });
      st.forEach((so) => { if (so.lead) { const x = ps.find((y) => y.mid === so.lead); if (!x || (x.sid && x.sid !== so.id)) { delete so.lead; ch = true; } } });
      if (!ch) return;
      localStorage.setItem('yem.students', JSON.stringify(st));
      ls.set('profiles', ps);
      ps.filter((x) => !x.sid).forEach((x) => linkStudent(profiles().find((y) => y.mid === x.mid), false));
      if (window.YEM_STUDENTS) window.YEM_STUDENTS.reload();
    } catch (e) { /* 무시 */ }
  }
  // 보이는 이름: 공부방 이름(예: Kai) + 진짜 이름(예: 김도빈)
  const nameOf = (x) => { if (!x) return ''; const so = x.sid && studentsLS().find((y) => y.id === x.sid); return (so && so.name) || x.label || x.nm || ''; };
  const realOf = (x) => (x && x.nm && x.nm !== nameOf(x) ? x.nm : '');
  const whoTxt = (x) => `${esc(nameOf(x))}${realOf(x) ? ` <small>${esc(realOf(x))}</small>` : ''}`;
  // 사진 올리는 곳 바로 위: 지금 누구 이름으로 올리는지 크게
  const whoBar = () => {
    const x = curProfile();
    if (!x) return '';
    return `<div class="ld-whobar"><span class="ld-whobar-ava">${esc(nameOf(x).slice(0, 1))}</span><p><small>지금 이 이름으로 올려요</small><b>${whoTxt(x)}</b></p>${profiles().length > 1 ? '<button type="button" class="ld-whobar-sw" data-ld-family>가족 바꾸기</button>' : ''}</div>`;
  };
  // 가족 바꾸기 창 (한 휴대폰 · 여러 가족)
  function familyModal() {
    const cur = curProfile();
    const el = modal(`<h3>지금 누가 쓰고 있나요?</h3>
      <p class="ld-muted ld-small">고른 사람 이름으로 공부방 · 리더 라운지 · 챌린지 사진이 모두 저장돼요.</p>
      <div class="ld-fam-list">${profiles().map((x) => `<button type="button" class="ld-fam-btn ${cur && x.mid === cur.mid ? 'on' : ''}" ${cur && x.mid === cur.mid ? 'data-ld-close' : `data-ld-switch="${x.mid}"`}><span class="ld-fam-ava">${esc(nameOf(x).slice(0, 1))}</span><span><b>${esc(nameOf(x))}</b>${realOf(x) ? `<small>${esc(realOf(x))}</small>` : ''}</span>${cur && x.mid === cur.mid ? '<em>지금</em>' : ''}</button>`).join('')}</div>
      <button type="button" class="ld-link" data-ld-add>＋ 가족 한 명 더 추가하기</button>`);
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-ld-switch],[data-ld-add]'); if (!b) return; el.remove(); kid.root.dispatchEvent(new CustomEvent('ld-family', { detail: b.dataset.ldSwitch || 'add' })); });
  }
  // 공부방에서 지금 고른 이름에 맞는 라운지 이름
  const profileForStudy = () => {
    const sid = (() => { try { return JSON.parse(localStorage.getItem('yem.cur') || 'null'); } catch (e) { return null; } })();
    return profiles().find((x) => x.sid && x.sid === sid) || null;
  };

  // 지금 무슨 챌린지인지 · 언제부터 언제까지인지 한눈에
  function chStrip(D, full) {
    const ch = D.challenge;
    if (!ch) return '';
    const days = dayList(ch);
    const got = new Set(D.entries.map((e) => e.day));
    const ti = days.findIndex((d) => d.iso === D.today);
    const f = days[0];
    const l = days[days.length - 1];
    const state = D.today < ch.start ? `${f.m}/${f.d}에 시작해요` : D.today > ch.end ? '이번 챌린지는 끝났어요' : `지금 진행 중 · DAY ${ti + 1} / ${ch.days}`;
    return `<div class="ld-chinfo">
      <img class="ld-chinfo-pic" src="assets/yh/pray.webp" alt="">
      <span class="ld-chinfo-k">${state}</span>
      <b class="ld-chinfo-t">${esc(ch.title)}</b>
      <p class="ld-chinfo-d"><strong>${f.m}/${f.d}(${DOW[f.dow]}) – ${l.m}/${l.d}(${DOW[l.dow]})</strong> · ${ch.days}일 동안</p>
      ${full ? '<p class="ld-chinfo-how">매일 그날의 감사 문장을 읽고 기도한 다음, <b>사진 한 장</b>을 올려요. 사진을 올리면 예수님 칭찬 스티커가 붙어요.</p>' : ''}
      <ol class="ld-mini-week">${days.map((d) => `<li class="${got.has(d.iso) ? 'ok' : ''} ${d.iso === D.today ? 'now' : ''}"><small>${DOW[d.dow]}</small><i></i></li>`).join('')}</ol>
      <small class="ld-chinfo-n">${got.size}일 성공 · ${ch.days}일을 모두 채우면 <b>수료증</b>이 나와요</small>
    </div>`;
  }

  /* ===== 🎄 대림절 크리스마스 식사기도 챌린지 (주간 챌린지 · 2026-11-29~) =====
     한 주(일~토)에 1번 이상 인증 → 그 주 스티커팩 🎁 · 5번 이상 → 수료증 🎓 · 인증할 때마다 다른 스티커 1개씩 (5개)
     스티커 그림 = 스티커팩 Vol.1~5 그림 그대로 (christmas/스티커팩/build_stickers.py) */
  const ADV = [
    { vol: 1, en: 'Promise of Hope', ko: '약속의 소망', col: '#7E5BB5', st: [['gabriel', 'Do not be afraid!'], ['zechariah', 'Pray!'], ['elizabeth', 'Joy!'], ['mary-mother', 'Yes, Lord!'], ['prop/p01_star-of-bethlehem', 'Hope']] },
    { vol: 2, en: 'Road to Bethlehem', ko: '베들레헴으로', col: '#4E7FD0', mat: 'assets/xmas/pack/tablemat-week2.webp', pdf: 'assets/xmas/pdf/yem-christmas-tablemat-week2.pdf', matName: 'Off to Bethlehem', pray2: true, st: [['scene/s03_road-to-bethlehem', 'Off to Bethlehem!'], ['prop/p03_donkey', 'Clip-clop!'], ['joseph-nt', 'Brave!'], ['scene/s06_no-room', 'Room for Jesus'], ['prop/p01_star-of-bethlehem', 'Peace']] },
    { vol: 3, en: 'Good News of Joy', ko: '큰 기쁨의 소식', col: '#E2709A', st: [['scene/s04_angel-choir', 'Glory to God!'], ['prop/p05_sheep-flock', 'Baa!'], ['shepherds', 'Good news!'], ['gabriel', 'Fear not!'], ['prop/p01_star-of-bethlehem', 'Joy']] },
    { vol: 4, en: 'Gifts for the King', ko: '왕께 드린 선물', col: '#C8463F', st: [['wise-men', 'We worship Him!'], ['prop/p07_gifts', 'Gifts'], ['prop/p06_camels', 'Long way!'], ['prop/p12_gift-heart', 'Love'], ['jesus', 'Jesus loves you']] },
    { vol: 5, en: 'Merry Christmas', ko: '메리 크리스마스', col: '#D9A93E', st: [['scene/s02_holy-family', 'Merry Christmas!'], ['simeon', 'I saw Jesus!'], ['anna', 'Thank You!'], ['jesus', 'Happy birthday, Jesus!'], ['mary-mother', 'Jesus is born!']] },
  ];
  const PRAY_EN = ['Dear God,', 'Thank You for sending baby Jesus.', 'Thank You for this food and my family.', 'Help me share Your love with my friends.', 'Happy birthday, Jesus!', "In Jesus' name I pray. Amen!"];
  const PRAY_KO_L = ['사랑의 하나님,', '아기 예수님을 보내 주셔서 감사해요.', '이 음식과 우리 가족을 주셔서 감사해요.', '친구들에게 주님의 사랑을 나누게 도와주세요.', '예수님, 생일 축하해요!', '예수님의 이름으로 기도해요. 아멘!'];
  const PRAY_KO = '사랑의 하나님, 아기 예수님을 보내 주셔서 감사해요. 이 음식과 우리 가족을 주셔서 감사해요. 친구들에게 주님의 사랑을 나누게 도와주세요. 예수님, 생일 축하해요! 예수님의 이름으로 기도해요. 아멘!';
  // 2주차부터: Level 2 기도문 (요셉처럼 순종 · 마음에 예수님 자리)
  const PRAY2_EN = ['Dear God,', 'Thank You for sending baby Jesus to save us.', 'Thank You for this food and for my family.', 'Like Joseph, help me listen and obey You.', 'Please make room for Jesus in my heart.', 'Bless my friends and my YEM family.', "In Jesus' name I pray. Amen!"];
  const PRAY2_KO_L = ['사랑의 하나님,', '우리를 구원하시려고 아기 예수님을 보내 주셔서 감사해요.', '이 음식과 우리 가족을 주셔서 감사해요.', '요셉처럼 하나님 말씀을 듣고 순종하게 도와주세요.', '제 마음에 예수님 자리를 만들게 해 주세요.', '친구들과 YEM 가족을 축복해 주세요.', '예수님의 이름으로 기도해요. 아멘!'];
  const MAT1 = { mat: 'assets/xmas/pack/tablemat-1.webp', pdf: 'assets/xmas/pdf/yem-christmas-tablemat.pdf' };
  const matOf = (w) => (w && w.theme.mat ? w.theme : MAT1);
  const stImg = (id) => (id.includes('/') ? `assets/people/${id}.webp` : `assets/people/img/${id}.webp`);
  const addD = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
  // 이번 주(또는 k주차) 정보: 몇 번 했는지, 오늘 했는지, 스티커 테마
  function wk(D) {
    const ch = D && D.challenge;
    if (!ch || !ch.weekly) return null;
    const goal = ch.goal || 5;
    const nW = Math.ceil(ch.days / 7);
    const i = Math.max(0, Math.min(nW - 1, Math.floor((Date.parse(D.today) - Date.parse(ch.start)) / (7 * 864e5))));
    const weeks = Array.from({ length: nW }, (_, k) => {
      const s0 = addD(ch.start, k * 7), e0 = addD(ch.start, Math.min(k * 7 + 6, ch.days - 1));
      const mine = D.entries.filter((e) => e.day >= s0 && e.day <= e0).map((e) => e.day).sort();
      return { k, no: k + 1, s: s0, e: e0, n: mine.length, mine, cert: mine.length >= goal, theme: ADV[k % ADV.length] };
    });
    const w = weeks[i];
    const got = new Set(D.entries.map((e) => e.day));
    // 인증은 월~토 (주일은 시상식 날)
    const days = Array.from({ length: 6 }, (_, j) => {
      const iso = addD(w.s, j + 1); const dt = new Date(Date.parse(iso));
      return { iso, label: DOW[j + 1], m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), done: got.has(iso), today: iso === D.today, future: iso > D.today };
    });
    let streak = 0;
    for (const x of weeks) { if (x.cert) streak++; else if (x.e < D.today) break; else break; }
    const isSun = new Date(Date.parse(D.today)).getUTCDay() === 0;
    return { ch, goal, i, no: w.no, start: w.s, end: w.e, n: w.n, mine: w.mine, weeks, theme: w.theme, todayDone: D.entries.some((e) => e.day === D.today),
      open: D.today >= ch.start && D.today <= ch.end, before: D.today < ch.start, days, streak, isSun, prev: i > 0 ? weeks[i - 1] : null,
      certs: weeks.filter((x) => x.cert).length };
  }
  const CHEER = (n, g) => (n <= 0 ? ['오늘 첫 스티커를 받아 봐요! 🙏', 'You can do it!']
    : n === 1 ? [`스티커팩 확정! 🎁 이제 ${g}번까지 으쌰으쌰!`, 'Great start!']
    : n < g - 1 ? [`${n}번 성공! ${g - n}번만 더 하면 수료증 🎓`, 'Keep going!']
    : n === g - 1 ? ['딱 1번 남았어요! 수료증이 코앞이에요 🔥', 'Almost there!']
    : [`${g}번 성공! 예수님 스티커와 수료증 확정 🎓`, 'You are a CHAMPION!']);
  // 스티커 칸: 채운 칸(1~5)을 누르면 그날 올린 사진이 크게 떠요
  const advSlots = (w) => w.theme.st.slice(0, w.goal).map(([id, en], k) => `<li class="${k < w.n ? 'on' : ''}" ${k < w.n && w.mine[k] ? `data-ld-myday="${w.mine[k]}" role="button" tabindex="0" title="${md(w.mine[k])} 사진 보기"` : ''}><span class="ld-st-img">${k < w.n ? `<img src="${stImg(id)}" alt="">` : `<b>${k + 1}</b>`}</span><small>${k < w.n ? esc(en) : k === 0 ? '🎁 스티커팩' : k === w.goal - 1 ? '🎓 수료증' : '?'}</small></li>`).join('');
  // 라운지 · 공부방 맨 위: 눈에 확 띄는 YEM 챌린지 카드
  function advHero(D, mode) {
    const w = wk(D);
    if (!w) return '';
    const [ko, en] = CHEER(w.n, w.goal);
    const tagOpen = mode === 'link' ? '<a href="#challenge/challenge"' : '<button type="button" data-ld-view="challenge"';
    const tagClose = mode === 'link' ? '</a>' : '</button>';
    const btn = mode === 'view' ? '' : w.before ? `<span class="ld-adv-go off">${md(w.ch.start)}에 시작해요</span>`
      : !w.open ? '<span class="ld-adv-go off">챌린지가 끝났어요. 수고했어요! 💛</span>'
      : w.isSun ? '<span class="ld-adv-go off">🏆 오늘은 주일 시상식 날! 월요일부터 다시 인증해요</span>'
      : w.todayDone ? `${tagOpen} class="ld-adv-go done">✅ 오늘 인증 완료! 내 스티커 보기${tagClose}`
      : `${tagOpen} class="ld-adv-go">📸 지금 기도하고 사진 올리기${tagClose}`;
    return `<section class="ld-adv" style="--c:${w.theme.col}">
      <div class="ld-adv-top"><span class="ld-adv-k">🎄 YEM 챌린지 · ${w.no}주차 ${md(w.start)}~${md(w.end)}</span>
        <b class="ld-adv-t">크리스마스 식사기도 챌린지</b><small>테이블매트를 깔고 영어로 식사기도 → 사진 올리기</small></div>
      <figure class="ld-adv-matfull"><a href="${matOf(w).mat}" target="_blank" rel="noopener" title="크게 보기"><img src="${matOf(w).mat}" alt="${w.no}주차 크리스마스 테이블매트 · 기도문"></a>
        <figcaption><b>${w.no}주차 테이블매트${w.theme.matName ? ` · ${esc(w.theme.matName)}` : ''}</b>
          <span><button type="button" class="ld-chip" data-ld-print="${matOf(w).pdf}">🖨️ 바로 인쇄</button><a class="ld-chip" href="${matOf(w).pdf}" target="_blank" rel="noopener" download="YEM_${w.no}주차_테이블매트.pdf" data-dl-free>📥 PDF</a>${mode === 'view' ? '' : '<a class="ld-chip" href="#challenge/challenge">🙏 기도문 읽기</a>'}</span></figcaption></figure>
      <div class="ld-adv-body">
        <div class="ld-adv-me"><div class="ld-adv-n">이번 주 <b>${w.n}</b><span>/ ${w.goal}번</span></div>
          <ol class="ld-adv-st">${advSlots(w)}</ol>
          <div class="ld-adv-bar"><i style="width:${Math.min(100, (w.n / w.goal) * 100)}%"></i></div></div>
      </div>
      ${advWeekBox(w)}
      <div class="ld-adv-cheer"><img src="assets/yunhee/guide/cheer.webp" alt="슈퍼스타 윤희쌤"><p><b lang="en">CHEER UP! ${esc(en)}</b>${esc(ko)}</p></div>
      ${btn}</section>`;
  }
  // 이번 주 월~토 칸 · 받을 선물 · 5주 연속 수료증 (주일은 시상식)
  function advWeekBox(w) {
    const left = Math.max(0, w.goal - w.n);
    const sun = w.isSun && w.prev ? `<div class="ld-adv-sun">🏆 <b>오늘은 주일 시상식!</b> 지난주 ${w.prev.n}번 성공 → ${w.prev.cert ? '예수님 스티커 + 수료증 + 스티커팩' : w.prev.n ? `Vol.${w.prev.theme.vol} 스티커팩` : '이번 주에 도전해요!'}</div>` : '';
    return `<div class="ld-adv-week">${sun}
      <div class="ld-adv-wh"><b>${w.no}주차 인증 칸</b><small>월~토 · 주일은 시상식${w.n ? ' · 색칠된 칸을 누르면 사진이 보여요' : ''}</small></div>
      <ol class="ld-adv-days">${w.days.map((x) => `<li class="${x.done ? 'on' : ''} ${x.today ? 'now' : ''} ${x.future ? 'fut' : ''}" ${x.done ? `data-ld-myday="${x.iso}" role="button" tabindex="0" title="${x.m}/${x.d} 사진 보기"` : ''}><small>${x.label}</small><b>${x.done ? '✓' : ''}</b><em>${x.m}/${x.d}</em></li>`).join('')}<li class="sun"><small>일</small><b>🏆</b><em>시상식</em></li></ol>
      <ul class="ld-adv-gifts">
        <li class="${w.n >= 1 ? 'on' : ''}"><span>🎁</span><div><b>1번 이상</b><small>${w.no}주차 크리스마스 스티커팩 (Vol.${w.theme.vol})</small></div><em>${w.n >= 1 ? '받아요!' : '1번이면 받아요'}</em></li>
        <li class="${w.n >= w.goal ? 'on' : ''}"><span>🎓</span><div><b>${w.goal}번 성공</b><small>예수님 스티커 + 수료증</small></div><em>${w.n >= w.goal ? '받아요!' : `${left}번 남았어요`}</em></li>
        <li class="${w.streak >= w.weeks.length ? 'on' : ''}"><span>🎉</span><div><b>${w.weeks.length}주 연속 수료증</b><small>서프라이즈 선물</small></div><em>${w.streak}/${w.weeks.length}주</em></li>
      </ul>
      <ol class="ld-adv-wk">${w.weeks.map((x) => `<li class="${x.k === w.i ? 'now' : ''} ${x.cert ? 'cert' : x.n ? 'ok' : ''}" style="--c:${x.theme.col}"><small>${x.no}주</small><b>${x.cert ? '🎓' : x.n ? '🎁' : x.s > w.start ? '' : '·'}</b></li>`).join('')}</ol>
    </div>`;
  }

  // 끝난 미션은 접어 두기: 몇 번 중 몇 번 · 받은 선물
  function pastBox(D) {
    const ps = D.past || [];
    if (!ps.length) return '';
    return `<details class="ld-past"><summary>📁 지난 미션 기록 <small>끝난 미션 ${ps.length}개 · 눌러서 열어 봐요</small></summary>
      ${ps.map((c) => `<div class="ld-past-i"><b>${esc(c.title)}</b> <small>${md(c.start)}~${md(c.end)} · 끝났어요</small>
        <p>🙏 <b>${c.days}번 중 ${c.n}번</b> 성공${c.days_ok && c.days_ok.length ? ` <small>(${c.days_ok.map(md).join(', ')})</small>` : ''}</p>
        <p>🎁 받은 선물: ${esc(c.prize || '예수님 칭찬 스티커')}</p>${c.cert ? '<p>🎓 수료증도 받았어요!</p>' : ''}
        ${c.video ? `<div class="ld-past-video"><b>🎬 시상식 영상</b><video controls playsinline preload="none" controlslist="nodownload" src="${esc(c.video)}"></video><small>YEM 가족만 볼 수 있는 영상이에요 🔒</small></div>` : ''}</div>`).join('')}</details>`;
  }
  // 지난 주 시상식 영상 (진행 중인 챌린지 · 비공개 저장소 · 로그인한 YEM 가족만)
  function advVideos(D) {
    const vs = (D.challenge && D.challenge.videos) || [];
    return `<div data-ld-awardbox>${vs.length ? awardHTML(vs) : ''}</div>`;
  }
  const awardHTML = (vs) => `<div class="ld-card ld-adv-award"><h3>🏆 주일 시상식 영상 · Award Ceremony <small>YEM 가족만 볼 수 있어요 🔒</small></h3>
      ${vs.map((v) => `<div class="ld-past-video"><b>🎬 ${v.week}주차 시상식 · Week ${v.week} Award Ceremony</b><video controls playsinline preload="none" controlslist="nodownload" src="${esc(v.url)}"></video></div>`).join('')}</div>`;

  /* 🏇 라운지 달리기 판 (2026-12-12 윤희쌤: "2주차에도 컬러풀한 달리기 판 · 카톡 공유 · 사진 저장 · 아이마다 눌러서 사진")
     yem-race 함수: 이번 주(고른 주) 인증한 아이 이름 · 날짜만 → 이름을 누르면 그 주 사진 */
  async function raceApi(a, body) {
    let r;
    try { r = await fetch(RACE_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ a, ...body }) }); } catch (e) { throw new Error('network'); }
    const j = await r.json().catch(() => ({ error: 'server' }));
    if (!r.ok || j.error) throw new Error(j.error || 'server');
    return j;
  }
  const raceCache = {};
  async function raceFill(week) {
    const box = kid.root && kid.root.querySelector('[data-ld-racebox]');
    const p = curProfile();
    if (!box || !p) return;
    const key = `${p.mid}|${week || 0}`;
    let R = raceCache[key] && Date.now() - raceCache[key].at < 120e3 ? raceCache[key].r : null;
    if (!R) {
      if (!box.innerHTML) box.innerHTML = '<div class="ld-race"><p class="ld-race-empty">🏇 달리기 판을 불러오는 중…</p></div>';
      try { R = await raceApi('race', { mt: p.mt, week: week || 0 }); raceCache[key] = { at: Date.now(), r: R }; }
      catch (e) { box.innerHTML = ''; return; }
    }
    if (!R.race) { box.innerHTML = ''; return; }
    kid.race = R.race;
    box.innerHTML = raceKidHTML(R.race);
    const ab = kid.root.querySelector('[data-ld-awardbox]');
    if (ab && !ab.innerHTML.trim() && (R.videos || []).length) ab.innerHTML = awardHTML(R.videos);
  }
  function raceKidHTML(R) {
    const ch = R.challenge, goal = ch.weekly ? ch.goal || 5 : ch.days;
    const list = R.list.slice().sort((a, b) => b.days.length - a.days.length || a.name_ko.localeCompare(b.name_ko));
    const wkName = ch.weekly ? `${R.week}주차` : '';
    const chips = ch.weekly && R.weeks > 1 ? `<div class="ld-race-wks">${Array.from({ length: R.weeks }, (_, k) => `<button type="button" class="ld-chip ${k + 1 === R.week ? 'on' : ''}" data-ld-raceweek="${k + 1}">${k + 1}주차</button>`).join('')}</div>` : '';
    return `<div class="ld-race ld-race-kid">
      <div class="ld-race-h"><span class="ld-race-ico">🏇</span><div><b>${wkName} 달리기 판 <small lang="en">Challenge Race</small></b><small>${md(R.from)}~${md(R.to)} · <em>${list.length}명</em>이 다그닥 다그닥 달리는 중!</small></div></div>
      ${chips}
      ${list.length ? `<div class="ld-row ld-race-btns"><button type="button" class="ld-chip ld-race-save" data-ld-raceimg-k>🖼️ 사진으로 저장 · 💬 카톡 공유</button></div>
      <ul class="ld-race-list">${list.map((m, i) => {
        const n = m.days.length, pct = Math.min(100, Math.round((n / goal) * 100)), done = n >= goal;
        return `<li class="c${i % 5} ${m.id === R.me ? 'me' : ''}">
          <button type="button" class="ld-race-name" data-ld-racepic="${m.id}" title="사진 보기">${esc(m.name_ko)}${m.name_en ? `<small>${esc(m.name_en)}</small>` : ''}<i class="ld-race-cam">📷</i></button>
          <div class="ld-track"><div class="ld-track-fill" style="width:${pct}%"></div>
            <div class="ld-track-steps">${Array.from({ length: goal }, (_, k) => `<span>${k < n ? SPROUT[Math.min(SPROUT.length - 1, Math.floor((k / Math.max(1, goal - 1)) * (SPROUT.length - 1)))] : '·'}</span>`).join('')}</div>
            <span class="ld-runner ${done ? 'won' : ''}" style="left:calc(${pct}% - ${pct ? 18 : 0}px)">${done ? '👑' : '🏇'}</span>
            ${done ? '' : '<span class="ld-finish">🏁</span>'}</div>
          <b class="ld-race-n">${n}<small>회</small>${done ? '<em>완주!</em>' : ''}</b></li>`;
      }).join('')}</ul>
      <p class="ld-race-tip">👆 이름을 누르면 그 친구의 ${wkName} 인증 사진을 볼 수 있어요 · ${goal}번이면 👑 예수님 스티커 + 수료증!</p>`
      : '<p class="ld-race-empty">첫 사진이 올라오면 여기서 출발해요! 🐴💨</p>'}
    </div>`;
  }
  async function racePics(mid) {
    const R = kid.race, p = curProfile();
    if (!R || !p) return;
    const m = R.list.find((x) => x.id === mid);
    const nm0 = m ? `${m.name_ko}${m.name_en ? ` ${m.name_en}` : ''}` : '';
    let r;
    try { r = await raceApi('race_photos', { mt: p.mt, member: mid, week: R.week }); } catch (e) { alert(errText(e)); return; }
    const list = (r.list || []).map((x) => ({ url: x.url, label: `${nm0} · ${md(x.day)} (${DOW[new Date(Date.parse(x.day)).getUTCDay()]})` }));
    if (!list.length) { alert('아직 사진이 없어요.'); return; }
    photoViewer(list, 0);
  }
  function raceShareKid() {
    const R = kid.race;
    if (!R) return;
    const c = R.challenge;
    const ch0 = { ...c };
    const goal = c.weekly ? c.goal || 5 : c.days;
    const days = dayList(ch0).slice((R.week - 1) * 7, (R.week - 1) * 7 + 7);
    const A = c.weekly ? { k: R.week - 1, w: { no: R.week, start: R.from, end: R.to }, goal, days } : null;
    const ch = A ? { ...ch0, days: goal, title: `${ch0.title} · ${R.week}주차` } : ch0;
    const list = R.list.map((m) => ({ ...m, days: m.days.map((d) => ({ day: d })) })).sort((a, b) => b.days.length - a.days.length || a.name_ko.localeCompare(b.name_ko));
    raceShare({ ch0, ch, A, list, today: R.today > R.to ? R.to : R.today });
  }
  function advView(p, D, back) {
    const w = wk(D);
    const step = (n, t, body) => `<div class="ld-step"><span class="ld-step-n">${n}</span><div class="ld-step-b"><b class="ld-step-t">${t}</b>${body}</div></div>`;
    const pics = D.entries.filter((e) => e.photo);
    const M = matOf(w);
    return `${topBar(p, D)}${back}
      <nav class="ld-jump" aria-label="바로 가기"><button type="button" data-ld-jump=".ld-shot2, .ld-adv-how .ld-step:last-child">📸 사진 올리기</button><button type="button" data-ld-jump=".ld-adv-pray2">🙏 기도문</button><button type="button" data-ld-jump=".ld-adv-weeks">🎁 내 기록 · 사진</button></nav>
      ${advHero(D, 'view')}
      ${advVideos(D)}
      <div data-ld-racebox></div>
      <div class="ld-card ld-adv-how"><h2>🙏 오늘 이렇게 해요 <small>3단계면 끝!</small></h2>
        ${step(1, `${w.no}주차 테이블매트를 식탁에 깔아요`, `<p class="ld-muted ld-small">위의 큰 매트를 인쇄하거나, 아래 기도문을 보면서 기도해요.</p>
          <div class="ld-row ld-adv-dl"><button type="button" class="ld-big ld-adv-print" data-ld-print="${M.pdf}">🖨️ ${w.no}주차 테이블매트 바로 인쇄하기</button></div>
          <div class="ld-row ld-adv-dl"><a class="ld-chip" href="${M.pdf}" target="_blank" rel="noopener" download="YEM_${w.no}주차_테이블매트.pdf" data-dl-free>📥 PDF 내려받기</a>
            <a class="ld-chip" href="${M.mat}" download="YEM_${w.no}주차_테이블매트.webp" data-dl-free>🖼️ 그림으로 저장</a>
            ${M === MAT1 ? '<a class="ld-chip" href="assets/xmas/pack/tablemat-2.webp" download="YEM_테이블매트_색칠용.webp" data-dl-free>🖍️ 색칠용 그림</a>' : `<a class="ld-chip" href="${MAT1.pdf}" target="_blank" rel="noopener" download="YEM_1주차_테이블매트.pdf" data-dl-free>📄 1주차 매트</a>`}</div>
          <p class="ld-muted ld-small">기도문 종이가 없어도 괜찮아요! 집 프린터로 바로 인쇄하거나 (A4 가로), 아래 기도문을 보면서 기도해요.</p>`)}
        ${step(2, '가족과 함께 영어로 기도해요', `<div class="ld-adv-pray2"><b class="ld-adv-pray-h">♥ Let's Pray in English! <small>줄을 누르면 원어민이 한 줄씩 읽어 줘요</small></b>
            ${M.pray2 ? '<span class="ld-adv-lv">Level 1 · 짧은 기도</span>' : ''}
            ${PRAY_EN.map((l, i) => `<button type="button" class="ld-adv-pl" data-ld-pline="${i + 1}"><span lang="en">${esc(l)}</span><small>${esc(PRAY_KO_L[i])}</small><i aria-hidden="true">🔊</i></button>`).join('')}
            ${M.pray2 ? `<span class="ld-adv-lv l2">Level 2 · ${w.no}주차 새 기도 <small>도전해 봐요!</small></span>
            ${PRAY2_EN.map((l, i) => `<button type="button" class="ld-adv-pl" data-ld-pline="l2-${i + 1}"><span lang="en">${esc(l)}</span><small>${esc(PRAY2_KO_L[i])}</small><i aria-hidden="true">🔊</i></button>`).join('')}` : ''}</div>
          <div class="ld-row ld-adv-listen"><button type="button" class="ld-big" data-ld-paud="prayer-read">▶ ${M.pray2 ? 'Level 1 ' : ''}기도문 듣기 <small>원어민 · 20초</small></button>
            ${M.pray2 ? '<button type="button" class="ld-big" data-ld-paud="prayer2-read">▶ Level 2 기도문 듣기 <small>원어민 · 29초</small></button>' : ''}
            <button type="button" class="ld-chip" data-ld-paud="prayer-full">🎵 따라 하기 + 챈트 <small>2분 30초</small></button></div>
          <p class="ld-muted ld-small">🎵 따라 하기: 한 줄 듣고 → 띵! 소리가 나면 내 차례 → 반짝! Wonderful! 마지막엔 신나는 챈트로 불러요.</p>
          <div class="ld-adv-video"><b>🎬 영상으로 따라 하기 <small>영어 + 한글 해석 · 2분 30초</small></b>
            <video controls playsinline preload="none" poster="assets/xmas/video/prayer-chant.jpg" src="assets/xmas/video/prayer-chant.mp4"></video></div>`)}
        ${step(3, '기도한 식탁을 찍어 올려요', w.open && w.isSun ? '<p class="ld-adv-sun">🏆 오늘은 주일 시상식 날이에요! 인증은 월요일부터 토요일까지 해요.</p>' : w.open ? `${w.todayDone ? '<p class="ld-shot-done">✅ 오늘 인증 완료! 사진을 바꾸고 싶으면 다시 올려요</p>' : ''}
          ${whoBar()}<div class="ld-shot2">
            <label class="ld-shot"><input type="file" accept="image/*" capture="environment" data-ld-photo hidden><span>📷 사진 찍기 <small>Take a photo</small></span></label>
            <label class="ld-shot alt"><input type="file" accept="image/*" data-ld-photo hidden><span>🖼️ 앨범에서 고르기 <small>From my photos</small></span></label>
          </div>
          <p class="ld-muted ld-small">하루에 1번 인증돼요. 얼굴이 나와도, 손과 식탁만 나와도 괜찮아요.</p><p class="ld-err" hidden></p>
          <figure class="ld-adv-sample"><img src="assets/xmas/pack/sample-photo.webp" alt="예시 사진: 테이블매트를 깔고 가족이 함께 Dear God! 하고 기도해요" loading="lazy" data-ld-zoom><figcaption>이렇게 찍어요 · 예시 사진</figcaption></figure>`
          : `<p>${w.before ? '곧 시작해요!' : '챌린지 기간이 끝났어요. 수고했어요! 💛'}</p>`)}
      </div>
      ${D.cert ? `<div class="ld-card ld-adv-cert"><b>🎓 ${w.no}주차 수료증 확정! 축하합니다 🎉</b><p>이번 주 ${w.goal}번 성공했어요. 주일 시상식에서 앞에 나와 <b>실물 수료증</b>을 받아요!</p></div>` : ''}
      <div class="ld-card"><h3>🎁 주차별 나의 기록 <small>1번 = 스티커팩 · ${w.goal}번 = 수료증</small></h3>
        <ul class="ld-adv-weeks">${w.weeks.map((x) => `<li class="${x.k === w.i ? 'now' : ''} ${x.n ? 'ok' : ''}" style="--c:${x.theme.col}"><img src="assets/xmas/pack/vol${x.theme.vol}.webp" alt="스티커팩 Vol.${x.theme.vol}" loading="lazy">
          <div><b>${x.no}주차 · Vol.${x.theme.vol} ${esc(x.theme.ko)}</b><small>${md(x.s)}~${md(x.e)}</small>
          <span>${x.n ? `${x.n}번 성공 · 🎁 스티커팩${x.cert ? ' · 🎓 수료증' : ''}` : x.s > D.today ? '곧 열려요' : x.k === w.i ? '이번 주 · 도전 중!' : '—'}</span>
          ${x.n ? `<span class="ld-wk-pics">${x.mine.map((d) => { const e = pics.find((y) => y.day === d); return `<button type="button" data-ld-myday="${d}" aria-label="${md(d)} 사진">${e ? `<img src="${esc(e.photo)}" alt="" loading="lazy">` : '✅'}<small>${md(d)}</small></button>`; }).join('')}</span>` : ''}</div></li>`).join('')}</ul>
      </div>
      <details class="ld-card ld-fold"><summary><b>🎄 이런 스티커팩을 받아요</b> <small>눌러서 보기</small></summary>
        <img class="ld-adv-packs" src="assets/xmas/pack/stickerpack-all.webp" alt="Jesus & Me 크리스마스 스티커팩 Vol.1~5 완성품" loading="lazy" data-ld-zoom>
        <p class="ld-muted ld-small">매주 주일에 앞에 나와 시상식을 해요! 한 주에 1번 이상 → 그 주 스티커팩 · ${w.goal}번 이상 → 수료증</p></details>
      ${pastBox(D)}`;
  }
  function advPopHTML(D) {
    const w = wk(D);
    const k = Math.max(0, Math.min(w.n, w.goal) - 1);
    const [id, en] = w.theme.st[k];
    const [ko, cen] = CHEER(w.n, w.goal);
    return `<div class="ld-pop-in"><img src="${stImg(id)}" alt="">${w.n >= w.goal ? '<img class="ld-pop-pastor" src="assets/pastor/cheer.webp" alt="문새럴 목사님">' : ''}
      <b>${w.n >= w.goal ? '🎓 수료증 확정! 축하합니다 🎉' : w.n === 1 ? '🎁 이번 주 스티커팩 확정!' : `스티커 ${w.n}개째 모았어요!`}</b><p lang="en">“${esc(en)}” · ${esc(cen)}</p><p>${esc(ko)}</p></div>`;
  }

  // 나의 공부방 맨 위: 리더 라운지 카드 (라운지 ↔ 공부방 연결)
  async function meCard(el) {
    if (!el) return;
    healLinks();
    const so = studentsLS().find((x) => x.id === curSid());
    const p = profileForStudy() || (so ? null : curProfile()); // 위에서 고른 이름을 따라가요 (다른 가족 라운지를 보여 주지 않게)
    if (p) linkStudent(p, false);
    if (!p && so && profiles().length) {
      el.innerHTML = `<section class="ld-mecard join"><div class="ld-mc-top"><div><span class="ld-mc-k">YEM LEADER LOUNGE · 리더 라운지</span><h2>${esc(so.name)}의 리더 라운지</h2>
        <p class="ld-muted">${esc(so.name)} 이름은 아직 리더 라운지와 연결되지 않았어요. 라운지에서 한 번만 연결하면 돼요.</p></div></div>
        <a class="ld-big" href="#challenge">리더 라운지에서 연결하기</a></section>`;
      return;
    }
    if (!p) {
      el.innerHTML = `<section class="ld-mecard join">
        <div class="ld-mc-top"><div><span class="ld-mc-k">YEM LEADER LOUNGE · 리더 라운지</span><h2>리더 라운지에 들어와요</h2>
        <p class="ld-muted">선생님께 받은 <b>YEM 입장 코드</b>를 넣고 내 이름을 고르면, 사진 챌린지 · 배지 · 감사 일기 · 메시지를 여기서 바로 볼 수 있어요.</p></div></div>
        <a class="ld-big" href="#challenge">🌟 리더 라운지 들어가기</a></section>`;
      return;
    }
    el.innerHTML = `<section class="ld-mecard"><p class="ld-muted ld-center">리더 라운지를 불러오는 중…</p></section>`;
    let D;
    try { D = await api('home', { mt: p.mt, songs: localFor(p.sid).songs }); }
    catch (e) {
      el.innerHTML = `<section class="ld-mecard"><div class="ld-mc-top"><div><span class="ld-mc-k">YEM LEADER LOUNGE · 리더 라운지</span><h2>${esc(p.label)}의 리더 라운지</h2></div><a class="ld-mc-go" href="#challenge">라운지로 가기 →</a></div></section>`;
      return;
    }
    const label = nameOf(p) || D.me.name_en || D.me.char_name || D.me.name_ko;
    const ch = D.challenge;
    const open = ch && D.today >= ch.start && D.today <= ch.end;
    const todayDone = D.entries.some((e) => e.day === D.today);
    el.innerHTML = `<section class="ld-mecard">
      <div class="ld-mc-top"><div><span class="ld-mc-k">YEM LEADER LOUNGE · 리더 라운지</span><h2>${esc(label)}의 리더 라운지</h2></div>
        <a class="ld-mc-go" href="#challenge">라운지로 가기 →</a></div>
      ${wk(D) ? advHero(D, 'link') : chStrip(D)}
      <div class="ld-four ld-four-me">
        <a class="ld-tile photo ${open && todayDone ? 'done' : ''} ${ch ? '' : 'off'}" href="#challenge/challenge"><span>${D.cert ? '🎓' : '📸'}</span><b>${!ch ? '챌린지' : D.cert ? '나의 수료증' : open ? (todayDone ? '오늘 인증 완료!' : '오늘 사진 올리기') : '챌린지 보기'}</b><small>${ch ? esc(ch.title) : '곧 시작해요'}</small></a>
        <a class="ld-tile badge" href="#challenge/badges"><span>🏅</span><b>나의 배지함</b><small>${D.badges.length}개</small></a>
        <a class="ld-tile journal" href="#challenge/journal"><span>✏️</span><b>감사 일기</b><small>${D.journalDays.includes(D.today) ? '오늘 썼어요 ✅' : '오늘 한 줄'}</small></a>
        <a class="ld-tile inbox" href="#challenge/inbox"><span>💌</span><b>받은 메시지</b><small>${D.unread ? `새 메시지 ${D.unread}개` : '메시지함'}</small>${D.unread ? '<i class="ld-dot"></i>' : ''}</a>
      </div></section>`;
  }

  function renderKid() {
    if (ls.get('pinHelp', null)) setTimeout(pinWait, 400);
    const rm = ls.get('resetMsg', null);
    if (rm) {
      ls.del('resetMsg');
      setTimeout(() => modal(`<div class="ld-center"><img class="ld-yh" src="assets/yunhee/guide/oops.webp" alt=""><h3>이름을 다시 골라 주세요 🙏</h3><p>선생님이 이 기기에서 <b>${esc(rm)}</b> 이름을 빼 두었어요.<br>부서를 누르고 <b>내 이름</b>을 다시 골라요.</p><button type="button" class="ld-big" data-ld-close>알겠어요!</button></div>`), 300);
    }
    healLinks();
    let p = profileForStudy();
    if (p) ls.set('cur', p.mid);
    else {
      const so = studentsLS().find((x) => x.id === curSid());
      if (so && profiles().length) { linkAsk(so); return; } // 위에서 고른 이름이 라운지와 아직 연결 안 됨
      p = curProfile();
      if (!p) { kidJoin(); return; }
      linkStudent(p, true);
    }
    kidLoad(p);
  }
  // 위에서 고른 이름(예: 엄마)이 아직 라운지 이름과 연결되지 않았을 때
  function linkAsk(so) {
    shell(`<div class="ld-card ld-linkask">
      <p class="ld-linkask-k">지금 쓰는 이름</p><h2>${esc(so.name)}</h2>
      <p class="ld-muted">이 이름은 아직 리더 라운지와 연결되지 않았어요.<br>리더 라운지에서는 누구인가요?</p>
      <div class="ld-fam-list">${profiles().map((x) => `<button type="button" class="ld-fam-btn" data-ld-switch="${x.mid}"><span class="ld-fam-ava">${esc(nameOf(x).slice(0, 1))}</span><span><b>${esc(nameOf(x))}</b>${realOf(x) ? `<small>${esc(realOf(x))}</small>` : ''}</span><em>이 사람으로</em></button>`).join('')}</div>
      <button type="button" class="ld-big" data-ld-add>＋ ${esc(so.name)} 이름으로 리더 라운지 들어가기</button>
      <p class="ld-muted ld-small">입장 코드 → 부서 → 내 이름을 고르면 ${esc(so.name)}의 공부방과 하나로 이어져요.</p></div>`);
  }

  /* 입장: 코드 → 부서 → 이름 (또는 처음 왔어요) */
  function kidJoin(step = ls.get('jt', null) ? 'dept' : 'code', dept = '') {
    if (step === 'code') {
      shell(`<div class="ld-card ld-center">
          <img class="ld-scene" src="assets/yh/teach.webp" alt="예수님 곁에 모여 이야기를 듣는 친구들">
          <h2>🌟 리더 라운지 입장하기 <small>Enter the Leader Code</small></h2>
          <p class="ld-muted">선생님이 알려 준 <b>YEM 입장 코드</b>를 넣어요.</p>
          <form data-ld-code class="ld-form">
            <input name="code" autocomplete="off" autocapitalize="characters" placeholder="YEM 입장 코드" aria-label="YEM 입장 코드" required>
            <button class="ld-big" type="submit">들어가기 · Enter</button>
          </form><p class="ld-err" hidden></p>
          ${profiles().length ? '<button type="button" class="ld-link" data-ld-back>← 돌아가기</button>' : ''}
        </div>`);
      return;
    }
    if (step === 'dept') {
      shell(`<div class="ld-card ld-center">
          <h2>나는 어느 부서예요? <small>Choose your group</small></h2>
          <div class="ld-depts">${DEPTS.map(([d, e, en]) => `<button type="button" class="ld-dept" data-ld-dept="${d}"><span>${e}</span><b>${d}</b><small>${en}</small></button>`).join('')}</div>
          <button type="button" class="ld-link" data-ld-new>🙋 명단에 내 이름이 없어요 · 처음 왔어요</button>
          ${profiles().length ? '<button type="button" class="ld-link" data-ld-back>← 돌아가기</button>' : ''}
        </div>`);
      return;
    }
    if (step === 'new') {
      shell(`<div class="ld-card">
          <h2>🙋 출석부에 내 이름 쓰기 <small>Welcome, new friend!</small></h2>
          <p class="ld-muted">이름을 쓰면 <b>바로 출석부에 들어가요.</b> 다음부터는 출석부에서 내 이름을 누르면 돼요.</p>
          <form class="ld-form col" data-ld-newform>
            <label>부서<select name="dept" required><option value="">고르세요</option>${DEPTS.map(([d]) => `<option ${d === dept ? 'selected' : ''}>${d}</option>`).join('')}</select></label>
            <label>한글 이름<input name="name_ko" required></label>
            <label>영어 이름 (없으면 비워 두세요)<input name="name_en"></label>
            <label>생년월일<input name="birth_date" type="date"></label>
            <label>캐릭터 이름 (공부방에서 부를 이름)<input name="char_name" value=""></label>
            <label class="ld-check2"><input type="checkbox" name="consent" required> 부모님(보호자)이 등록에 동의했어요</label>
            <label class="ld-check2"><input type="checkbox" name="photo_consent"> 챌린지 사진을 선생님이 보는 것에 동의해요</label>
            <button class="ld-big" type="submit">등록하기</button>
          </form><p class="ld-err" hidden></p>
          <p class="ld-muted ld-small">윤희쌤 관리자 화면에도 바로 보여요.</p>
          <button type="button" class="ld-link" data-ld-dept-back>← 부서 고르기</button>
        </div>`);
      return;
    }
    shell(`<div class="ld-card ld-center"><p class="ld-muted">이름을 불러오고 있어요…</p></div>`);
    api('roster', { jt: ls.get('jt', ''), dept }).then(({ list }) => {
      shell(`<div class="ld-card">
          <h2>${esc(dept)} · 내 이름을 눌러요 <small>Tap your name</small></h2>
          <div class="ld-names">${list.map((m) => `<button type="button" class="ld-name" data-ld-pick="${m.id}" data-n="${esc(m.name_ko)}" data-pin="${m.has_pin ? 1 : ''}"><b>${m.has_pin ? '🔒 ' : ''}${esc(m.name_ko)}</b>${m.name_en ? `<small>${esc(m.name_en)}</small>` : ''}</button>`).join('') || '<p class="ld-muted">이 부서에 이름이 없어요.</p>'}</div>
          <p class="ld-muted ld-small">다른 친구 이름은 누르지 않아요 🤫</p>
          <button type="button" class="ld-link" data-ld-new>🙋 내 이름이 없어요 · 처음 왔어요</button>
          <button type="button" class="ld-link" data-ld-dept-back>← 부서 다시 고르기</button>
        </div>`);
    }).catch((e) => {
      if (e.message === 'auth') { ls.del('jt'); kidJoin('code'); return; }
      shell(`<div class="ld-card ld-center"><p class="ld-err">${errText(e)}</p><button class="ld-link" data-ld-dept-back>← 다시</button></div>`);
    });
  }
  function addProfile(r) {
    const L = local();
    const taken = L.sid && (profiles().some((x) => x.sid === L.sid && x.mid !== r.me.id) // 지금 이름은 이미 다른 가족 것
      || (L.name && !sameName(L.name, r.me))); // 위쪽 이름(예: Lucy)이 들어온 사람(예: Stella)과 다르면 따로 (2026-12-07)
    const label = r.me.name_en || r.me.char_name || r.me.name_ko; // 이름은 라운지 기록 그대로
    ls.set('profiles', [...profiles().filter((x) => x.mid !== r.me.id), { mid: r.me.id, mt: r.mt, label, nm: r.me.name_ko, sid: taken ? null : L.sid }]);
    ls.set('cur', r.me.id);
    linkStudent(curProfile(), true);
    ls.del('pinged'); setTimeout(() => pingAll('challenge'), 500);
    kid.data = r; kid.view = 'home';
    kidDraw();
  }


  /* ---------- 이름을 잘못 골랐을 때 ---------- */
  function deviceId() {
    let d = ls.get('device', null);
    if (!d) { d = Array.from(crypto.getRandomValues(new Uint8Array(10)), (x) => x.toString(36).padStart(2, '0')).join('').slice(0, 16); ls.set('device', d); }
    return d;
  }
  function removeProfile(mid) {
    ls.set('profiles', profiles().filter((x) => x.mid !== mid));
    if (ls.get('cur', null) === mid) ls.del('cur');
    kid.data = null; kid.view = 'home';
  }
  // ① 누르기 전에: 크게 한 번 더 확인
  function pickConfirm(pk) {
    const name = pk.dataset.n;
    const en = pk.querySelector('small') ? pk.querySelector('small').textContent : '';
    const el = modal(`<div class="ld-center ld-pickc"><p class="ld-muted">이 이름이 정말 <b>나</b>예요?</p>
      <div class="ld-pick-name"><b>${esc(name)}</b>${en ? `<span>${esc(en)}</span>` : ''}</div>
      ${pk.dataset.pin ? '<label class="ld-pin-l">🔒 내 비밀번호 4자리<input class="ld-pin" data-ld-pinin inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="••••"></label><p class="ld-err" hidden></p><button type="button" class="ld-link" data-ld-forgot>🙋 비밀번호를 잊어버렸어요</button>' : '<p class="ld-muted ld-small">다른 친구 이름을 고르면 내 사진이 친구 기록에 들어가요 😮</p>'}
      <div class="ld-row ld-center-row"><button type="button" class="ld-big" data-ld-yes>🙋 네, 저예요!</button><button type="button" class="ld-chip" data-ld-close>아니에요</button></div></div>`);
    const pinIn = el.querySelector('[data-ld-pinin]');
    if (pinIn) setTimeout(() => pinIn.focus(), 100);
    const fg = el.querySelector('[data-ld-forgot]');
    if (fg) fg.addEventListener('click', () => { el.remove(); forgotGuide(pk.dataset.ldPick, name); });
    el.querySelector('[data-ld-yes]').addEventListener('click', async () => {
      const pin = pinIn ? pinIn.value.trim() : undefined;
      if (el.dataset.busy) return;
      if (pinIn && !/^\d{4}$/.test(pin)) { const er = el.querySelector('.ld-err'); er.hidden = false; er.textContent = '숫자 4자리를 넣어요.'; return; }
      try {
        const r = await api('pick', { jt: ls.get('jt', ''), member_id: pk.dataset.ldPick, songs: local().songs, pin });
        el.remove();
        addProfile(r);
        // ② 고른 뒤에: 이 이름을 다른 기기에서도 쓰고 있으면 알려 줘요
        act('devices', { mt: r.mt, device: deviceId() }).then((d) => {
          if (!d.others) return;
          const w = modal(`<div class="ld-center"><img class="ld-yh" src="assets/yunhee/guide/oops.webp" alt=""><h3>잠깐! 확인해요 👀</h3>
            <p><b>${esc(r.me.name_ko)}</b> 이름은 다른 기기 <b>${d.others}대</b>에서도 들어왔어요.</p>
            <p class="ld-muted ld-small">엄마 · 아빠 휴대폰이나 집 컴퓨터라면 괜찮아요!<br>내 이름이 아니면 아래 버튼을 눌러요.</p>
            <div class="ld-row ld-center-row"><button type="button" class="ld-big" data-ld-close>네, 제 이름 맞아요</button><button type="button" class="ld-chip danger" data-ld-undo>아니에요, 다시 고를래요</button></div></div>`);
          w.querySelector('[data-ld-undo]').addEventListener('click', () => { w.remove(); removeProfile(r.me.id); kidJoin('dept'); });
        }).catch(() => {});
      } catch (x) {
        if (x.message === 'bad_pin' && pinIn) { const er = el.querySelector('.ld-err'); er.hidden = false; er.innerHTML = errText(x); pinIn.value = ''; pinIn.focus(); return; }
        el.remove();
        if (x.message === 'auth') { ls.del('jt'); kidJoin('code'); } else alert(errText(x));
      }
    });
  }


  // 이미 내 이름으로 들어와 있는 기기에서: 내 비밀번호 보기 (윤희쌤 없이 스스로)
  function myPin() {
    const p = curProfile();
    const ask = modal(`<div class="ld-center"><img class="ld-yh" src="assets/yunhee/guide/heart.webp" alt="">
      <h3>잠깐! 확인해요</h3>
      <p>비밀번호는 <b>나만</b> 알아야 해요.<br>옆에서 다른 친구가 보고 있지 않나요?</p>
      <div class="ld-row ld-center-row"><button type="button" class="ld-big" data-ld-yes>네, 지금 볼게요</button><button type="button" class="ld-chip" data-ld-close>나중에 볼게요</button></div></div>`);
    ask.querySelector('[data-ld-yes]').addEventListener('click', async () => {
      ask.remove();
      try {
        const r = await act('my_pin', { mt: p.mt });
        if (!r.pin) { pinModal(); return; }
        const el = modal(`<div class="ld-center"><h3>${esc(p.label)}의 비밀번호</h3>
          <p class="ld-pinbig" aria-label="비밀번호">${esc(r.pin).split('').map((d) => `<span>${d}</span>`).join('')}</p>
          <p class="ld-muted ld-small">새 휴대폰이나 컴퓨터에서 이름을 고를 때 이 숫자 4개를 넣어요.<br>기억하기 어렵다면 쉬운 숫자로 바꿔도 돼요.</p>
          <div class="ld-row ld-center-row"><button type="button" class="ld-big" data-ld-close>기억했어요!</button><button type="button" class="ld-chip" data-ld-chg>다른 숫자로 바꾸기</button></div></div>`);
        el.querySelector('[data-ld-chg]').addEventListener('click', () => { el.remove(); pinModal(r.pin); });
      } catch (x) { alert(errText(x)); }
    });
  }
  // 새 기기에서 "잊어버렸어요": 먼저 스스로 찾는 방법을 알려 줘요
  function forgotGuide(mid, name) {
    const el = modal(`<div class="ld-center"><img class="ld-yh" src="assets/yunhee/guide/oops.webp" alt="">
      <h3>잠깐! 확인해요</h3>
      <p class="ld-big-q">엄마 · 아빠 휴대폰에<br><b>내 이름</b>이 들어가 있나요?</p>
      <p>그 휴대폰에서 <b class="ld-gear">⚙️</b> 를 누르면 비밀번호가 보여요.</p>
      <div class="ld-row ld-center-row"><button type="button" class="ld-big" data-ld-close>네, 보고 올게요</button><button type="button" class="ld-chip" data-ld-none>아니요</button></div></div>`);
    el.querySelector('[data-ld-none]').addEventListener('click', () => { el.remove(); pinHelp(mid, name); });
  }

  // 비밀번호를 잊어버렸을 때: 윤희쌤께 알림 → 선생님이 한 번 누르면 이 화면이 저절로 열려요
  async function pinHelp(mid, name) {
    try {
      const r = await act('pin_help', { jt: ls.get('jt', ''), member_id: mid, device: deviceId() });
      ls.set('pinHelp', { id: r.id, mid, name, at: Date.now() });
      pinWait();
    } catch (x) { if (x.message === 'auth') { ls.del('jt'); kidJoin('code'); } else alert(errText(x)); }
  }
  let pinTimer = 0;
  function pinWait() {
    const h = ls.get('pinHelp', null);
    if (!h) return;
    if (Date.now() - h.at > 2 * 864e5) { ls.del('pinHelp'); return; }
    document.querySelectorAll('.ld-modal.wait').forEach((m) => m.remove());
    const el = modal(`<div class="ld-center"><img class="ld-yh" src="assets/yunhee/guide/heart.webp" alt="">
      <h3>괜찮아요! 윤희쌤께 알렸어요 💌</h3>
      <p><b>${esc(h.name)}</b> 비밀번호를 잊어버렸다고 선생님께 전했어요.</p>
      <p class="ld-muted ld-small">선생님이 확인하면 <b>이 화면이 저절로 열려요.</b> 잠깐만 기다려요 ⏳<br>주일이라면 선생님께 직접 말해도 돼요!</p>
      <div class="ld-wait-dots"><i></i><i></i><i></i></div>
      <button type="button" class="ld-link" data-ld-close>나중에 다시 볼게요</button></div>`);
    el.classList.add('wait');
    clearInterval(pinTimer);
    const tick = async () => {
      if (!ls.get('pinHelp', null)) { clearInterval(pinTimer); return; }
      try {
        const r = await act('pin_help_check', { jt: ls.get('jt', ''), id: h.id, device: deviceId() });
        if (r.status !== 'approved') return;
        clearInterval(pinTimer);
        ls.del('pinHelp');
        const home = await api('home', { mt: r.mt, songs: local().songs });
        el.remove();
        addProfile({ ...home, mt: r.mt });
        const ok = modal(`<div class="ld-center"><img class="ld-yh" src="assets/yunhee/guide/yay.webp" alt=""><h3>들어왔어요! 🎉</h3>
          <p>윤희쌤이 문을 열어 줬어요. 이번에는 <b>잊지 않을 새 비밀번호</b>를 만들어요!</p>
          <p class="ld-muted ld-small">생일이나 좋아하는 숫자 4개로 하면 기억하기 쉬워요 😉</p>
          <div class="ld-row ld-center-row"><button type="button" class="ld-big" data-ld-newpin>새 비밀번호 만들기</button><button type="button" class="ld-link" data-ld-close>나중에</button></div></div>`);
        ok.querySelector('[data-ld-newpin]').addEventListener('click', () => { ok.remove(); pinModal(); });
      } catch (x) {
        if (x.message === 'not_found' || x.message === 'auth') { clearInterval(pinTimer); ls.del('pinHelp'); }
      }
    };
    pinTimer = setInterval(tick, 5000);
    tick();
  }

  // 🔒 내 비밀번호 만들기 · 바꾸기 (4자리 숫자)
  function pinModal(known) {
    const p = curProfile();
    const has = kid.data && kid.data.me.has_pin;
    const el = modal(`<h3>🔒 내 비밀번호 ${has ? '바꾸기' : '만들기'}</h3>
      <p class="ld-muted ld-small">비밀번호가 있으면 <b>다른 친구가 내 이름을 고를 수 없어요.</b> 새 휴대폰 · 컴퓨터에서 처음 들어올 때만 물어봐요. 잊어버리면 내 이름으로 들어와 있는 다른 기기의 ⚙️에서 볼 수 있어요.</p>
      <form class="ld-form col">
        ${has ? `<label ${known ? 'hidden' : ''}>지금 비밀번호<input name="old" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" value="${known ? esc(known) : ''}" required></label>` : ''}
        <label>새 비밀번호 (숫자 4자리)<input name="pin" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" required></label>
        <label>한 번 더<input name="pin2" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" required></label>
        <button class="ld-big" type="submit">저장하기</button>
      </form><p class="ld-err" hidden></p>`);
    el.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const er = el.querySelector('.ld-err');
      if (!/^\d{4}$/.test(f.pin.value) || f.pin.value !== f.pin2.value) { er.hidden = false; er.textContent = '숫자 4자리를 두 번 똑같이 넣어요.'; return; }
      try {
        await act('set_pin', { mt: p.mt, pin: f.pin.value, old: f.old ? f.old.value : undefined });
        if (kid.data) kid.data.me.has_pin = true;
        el.remove(); alert('비밀번호를 저장했어요! 잊어버리면 ⚙️ → 내 비밀번호 보기에서 볼 수 있어요.'); kidDraw();
      } catch (x) { er.hidden = false; er.innerHTML = errText(x); }
    });
  }
  // ③ 나중에 알았을 때: ⚙️ → 이 기기에서 빼기
  function meMenu() {
    const p = curProfile();
    const D = kid.data;
    const el = modal(`<h3>⚙️ ${esc(p.label)}</h3>
      <div class="ld-menu-list">
        ${D && D.me.has_pin ? '<button type="button" class="ld-chip" data-ld-m="see">👀 내 비밀번호 보기</button>' : ''}
        <button type="button" class="ld-chip" data-ld-m="pin">🔒 내 비밀번호 ${D && D.me.has_pin ? '바꾸기' : '만들기'}</button>
        <button type="button" class="ld-chip" data-ld-m="add">＋ 가족 한 명 더 추가하기</button>
        <button type="button" class="ld-chip danger" data-ld-m="wrong">🙅 내 이름이 아니에요 · 이 기기에서 빼기</button>
      </div>
      <p class="ld-muted ld-small">이 기기에서 빼도 기록은 지워지지 않아요. 잘못 올린 사진은 선생님이 진짜 내 이름으로 옮겨 줄 수 있어요.</p>`);
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-ld-m]');
      if (!b) return;
      el.remove();
      if (b.dataset.ldM === 'add') { kidJoin(ls.get('jt', null) ? 'dept' : 'code'); return; }
      if (b.dataset.ldM === 'pin') { pinModal(); return; }
      if (b.dataset.ldM === 'see') { myPin(); return; }
      if (!confirm(`${D ? D.me.name_ko : p.label} 이름을 이 기기에서 뺄까요?`)) return;
      removeProfile(p.mid);
      if (profiles().length) renderKid(); else kidJoin(ls.get('jt', null) ? 'dept' : 'code');
    });
  }

  async function kidLoad(p, view) {
    if (view) kid.view = view;
    shell(`<div class="ld-card ld-center"><p class="ld-muted">불러오는 중…</p></div>`);
    try {
      kid.data = await api('home', { mt: p.mt, songs: localFor(p.sid).songs }); kid.dataAt = Date.now(); pingAll('challenge');
      const nm = kid.data.me.name_ko;
      syncName(p, kid.data.me); setTimeout(() => syncFamily(p), 1500);
      if (kid.switched) { kid.switched = false; switchedNote(nameOf(p), nm); }
    }
    catch (e) {
      if (e.message === 'auth') { ls.set('profiles', profiles().filter((x) => x.mid !== p.mid)); ls.del('cur'); renderKid(); return; }
      shell(`<div class="ld-card ld-center"><img class="ld-yh" src="assets/pastor/oops.webp" alt=""><p class="ld-err">${errText(e)}</p><button class="ld-big" data-ld-retry>다시 해 보기</button></div>`); return;
    }
    kidDraw();
  }

  // 가족을 바꾸면 화면 위에 'OOO님으로 바꿨어요'를 크게 보여 줘요
  function switchedNote(label, nm) {
    document.querySelectorAll('.ld-switched').forEach((x) => x.remove());
    const el = document.createElement('div');
    el.className = 'ld-switched'; el.setAttribute('role', 'status');
    el.innerHTML = `✅ ${esc(nm || label)}님으로 바꿨어요${nm && label && nm !== label ? `<small>${esc(label)}</small>` : ''}`;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }
  function topBar(p, D) {
    const L = local();
    const label = nameOf(p) || D.me.name_en || D.me.char_name || D.me.name_ko;
    const ps = profiles();
    return `<div class="ld-hello"><img class="ld-hello-pose" src="assets/yh/pose${1 + (new Date().getDate() % 6)}.webp" alt=""><div><b lang="en">${greetEn()}, ${esc(label)}!</b><span>${esc(label)}, 반가워요! 오늘도 하나님이 함께하세요</span></div></div>
      <div class="ld-me">
        <div class="ld-me-who"><span class="ld-ava">${esc(label.slice(0, 1))}<em>⭐</em></span><div><small>YEM LEADER</small><b>${esc(label)}</b>${D.me.name_ko && D.me.name_ko !== label ? `<span class="ld-realname">${esc(nim(D.me.name_ko))}</span>` : ''}<span class="ld-xp">⭐ ${L.xp} XP</span></div></div>
        <div class="ld-me-sw">
          ${ps.length > 1 ? `<button type="button" class="ld-chip on" data-ld-family>가족 바꾸기 · ${ps.length}명</button>` : ''}
          <a class="ld-chip ld-chip-me" href="#me">📚 내 공부방</a>
          <button type="button" class="ld-chip" data-ld-add>＋ 가족</button>
          <button type="button" class="ld-chip" data-ld-me-menu aria-label="이름 바꾸기 · 이 기기에서 빼기">⚙️</button>
        </div>
      </div>
      ${D.me.approved === false ? '<p class="ld-note">🙋 새 친구 등록을 선생님이 확인하고 있어요. 그동안 사진은 올릴 수 있어요!</p>' : ''}`;
  }

  /* 🎤 찬양 연습 인증 (2026-12-08 윤희쌤: "무엇이 연습인지 기준이 분명하게")
     기준: 노래를 처음부터 끝까지(90% 넘게) 틀고 따라 부르면 연습 1번 (녹음 없음 · 12-08 윤희쌤) → 선생님 ✓ 확인 → 칭찬 메시지 */
  const PREC = [[17, '12월 예배 찬양'], [24, 'YEM 특송'], [18, '12월 예배 찬양'], [23, '12월 예배 찬양']];
  const precTitle = (no) => { try { const x = SONGS.find((y) => y.no === Number(no)); return x ? x.title : `#${no}`; } catch (e) { return `#${no}`; } };
  const precKo = (no) => { try { const x = SONGS.find((y) => y.no === Number(no)); return x ? x.ko || '' : ''; } catch (e) { return ''; } };
  function precCard(D) {
    const pl = D.plogs || [];
    const today = pl.filter((x) => x.day === D.today);
    return `<button type="button" class="ld-prec-entry" data-ld-view="practice">
      <span class="ld-prec-ico">🎤</span><span class="ld-prec-t"><b>찬양 연습 인증</b><small>12월 예배 찬양 · YEM 특송 Mary</small></span>
      <span class="ld-prec-songs">${PREC.map(([no]) => `<i class="${today.some((x) => Number(x.song) === no) ? 'on' : ''}" title="${esc(precTitle(no))}">#${no}</i>`).join('')}</span>
      <em>${today.length ? `오늘 ${today.length}곡 ✅` : '노래 끝까지 따라 부르기 ›'}</em></button>`;
  }
  function precView(D) {
    const pl = D.plogs || [];
    const td = (no) => pl.find((x) => x.day === D.today && Number(x.song) === no);
    return `<div class="ld-card ld-prec">
      <h2>🎤 찬양 연습 인증 <small>12월 예배 찬양 · YEM 특송</small></h2>
      <div class="ld-prec-rule"><b>✅ 이렇게 하면 “연습 1번”이에요</b>
        <ol><li>연습할 곡을 하나 골라요</li><li>▶ 노래를 틀고 <b>처음부터 끝까지</b> 크게 따라 불러요</li><li>막대가 다 차면 <b>✅ 연습 인증</b>을 눌러요</li><li>선생님이 <b>✓ 확인</b>해 주면 칭찬 메시지가 와요 💌</li></ol>
        <small>하루에 곡마다 1번씩 인증돼요. 노래를 건너뛰면 막대가 차지 않아요.</small></div>
      <div class="ld-prec-pick">${PREC.map(([no, tag]) => `<button type="button" class="ld-prec-song ${td(no) ? 'done' : ''}" data-ld-precsong="${no}">
        <b>#${no} ${esc(precTitle(no))}</b><small>${esc(precKo(no))}</small><em>${tag}${td(no) ? ` · 오늘 ✅${td(no).checked_by ? ' · 선생님 확인 ✓' : ''}` : ''}</em></button>`).join('')}</div>
      <div data-ld-precbox></div>
    </div>
    <div class="ld-card"><h3>📒 나의 연습 기록 <small>${pl.length}번</small></h3>
      <ul class="ld-list ld-prec-log">${pl.slice(0, 30).map((x) => `<li><span><b>${md(x.day)}</b> #${x.song} ${esc(precTitle(x.song))}</span><em>${x.checked_by ? `✓ ${esc(x.checked_by)} 확인` : '✅ 인증 · 선생님 확인 기다리는 중'}</em></li>`).join('') || '<li class="ld-muted">아직 없어요. 오늘 첫 연습을 해 봐요!</li>'}</ul></div>`;
  }
  // 따라 부르기: 노래를 처음부터 끝까지(90% 넘게) 틀면 "연습했어요" 버튼이 켜져요 (녹음 없음)
  const rec = { song: null, aud: null, heard: 0, last: null, timer: 0 };
  function recStop() { clearInterval(rec.timer); if (rec.aud) rec.aud.pause(); }
  function precBox(root, no) {
    recStop();
    rec.song = no; rec.heard = 0; rec.last = null;
    const box = root.querySelector('[data-ld-precbox]');
    if (!box) return;
    root.querySelectorAll('[data-ld-precsong]').forEach((b) => b.classList.toggle('on', Number(b.dataset.ldPrecsong) === no));
    box.innerHTML = `<div class="ld-prec-rec"><b>#${no} ${esc(precTitle(no))}</b>
      <audio controls preload="auto" playsinline src="audio/${String(no).padStart(2, '0')}.m4a" data-ld-precaud></audio>
      <div class="ld-prec-bar"><i data-ld-precbar></i><span data-ld-prectime>0%</span></div>
      <p class="ld-muted ld-small" data-ld-precmsg>▶ 를 누르고 <b>처음부터 끝까지</b> 크게 따라 불러요. 막대가 다 차면 인증 버튼이 켜져요.</p>
      <button type="button" class="ld-big ld-prec-go" data-ld-precsend disabled>✅ 끝까지 따라 불렀어요! 연습 인증</button></div>`;
    const a = box.querySelector('[data-ld-precaud]');
    rec.aud = a;
    // 실제로 재생된 시간만 세요 (앞으로 건너뛰기는 안 쳐요)
    a.addEventListener('timeupdate', () => {
      const t = a.currentTime, now = Date.now();
      // 실제로 흘러간 시간만큼만 (화면이 꺼져도 노래가 계속 나오면 그대로 세요 · 앞으로 건너뛰기는 안 쳐요)
      if (rec.last != null && t > rec.last) rec.heard += Math.min(t - rec.last, ((now - rec.wall) / 1000) * (a.playbackRate || 1) + 0.5);
      rec.last = t; rec.wall = now;
      const pct = a.duration ? Math.min(100, Math.round((rec.heard / a.duration) * 100)) : 0;
      box.querySelector('[data-ld-precbar]').style.width = `${pct}%`;
      box.querySelector('[data-ld-prectime]').textContent = `${pct}%`;
      const ok = pct >= 90;
      box.querySelector('.ld-prec-bar').classList.toggle('ok', ok);
      const go = box.querySelector('[data-ld-precsend]');
      if (ok && go.disabled) { go.disabled = false; box.querySelector('[data-ld-precmsg]').innerHTML = '🎉 끝까지 불렀어요! 아래 버튼을 눌러 인증해요.'; }
    });
    a.addEventListener('seeking', () => { rec.last = null; });
    box.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }
  async function precSend(root, btn) {
    const p = curProfile();
    if (!p || !rec.song) return;
    btn.disabled = true; btn.textContent = '저장 중…';
    try {
      const r = await api('prec', { mt: p.mt, song: String(rec.song), sec: Math.round(rec.heard) });
      kid.data.plogs = r.plogs;
      if (r.first && window.YEM_HOOKS && window.YEM_HOOKS.addXp) window.YEM_HOOKS.addXp(5);
      const no = rec.song;
      recStop();
      kidDraw();
      modal(`<div class="ld-center"><img class="ld-yh" src="assets/yunhee/guide/cheer.webp" alt=""><h3>🎤 연습 인증 완료! 정말 잘했어요 👏</h3><p>#${no} ${esc(precTitle(no))}<br>선생님이 확인하면 칭찬 메시지가 와요 💌</p><button type="button" class="ld-big" data-ld-close>좋아요!</button></div>`);
    } catch (e) { btn.disabled = false; btn.textContent = '✅ 다시 눌러 보기'; alert(errText(e).replace(/<[^>]+>/g, '')); }
  }

  function kidDraw() {
    const p = curProfile();
    const D = kid.data;
    if (!p || !D) return;
    // 생일 주간 축하 (하루 한 번)
    const bk = `bday:${D.me.id}:${D.today}`;
    if (D.birthday && !ls.get(bk, false)) { ls.set(bk, true); birthdayParty(D); }
    const ch = D.challenge;
    const open = ch && D.today >= ch.start && D.today <= ch.end;
    const todayDone = D.entries.some((e) => e.day === D.today);
    if (kid.view === 'home') {
      const hiName = D.me.name_ko || nameOf(p);
      const hiEn = nameOf(p) && nameOf(p) !== hiName ? nameOf(p) : '';
      const ps = profiles();
      shell(`<div class="ld-welcome"><p class="ld-welcome-k" lang="en">Welcome, YEM Family!</p>
          <h2>YEM 패밀리, 리더 <b>${esc(nim(hiName))}</b> 환영합니다!</h2>
          <p class="ld-welcome-id">${hiEn ? `<span lang="en">${esc(hiEn)}</span>` : ''}<span>⭐ ${local().xp} XP</span></p>
          <div class="ld-welcome-sw">
            ${ps.length > 1 ? `<button type="button" class="ld-wbtn main" data-ld-family>가족 바꾸기 · ${ps.length}명</button>` : ''}
            <a class="ld-wbtn" href="#me">내 공부방</a>
            <button type="button" class="ld-wbtn" data-ld-add>＋ 가족</button>
            <button type="button" class="ld-wbtn ico" data-ld-me-menu aria-label="이름 바꾸기 · 이 기기에서 빼기">⚙️</button>
          </div>
          ${open ? `<p class="ld-welcome-ch">🎄 지금은 <b>크리스마스 식사기도 챌린지</b> 기간이에요. 오늘도 도전해요!</p>` : ''}</div>
        ${D.me.approved === false ? '<p class="ld-note">🙋 새 친구 등록을 선생님이 확인하고 있어요. 그동안 사진은 올릴 수 있어요!</p>' : ''}
        <div class="ld-four ld-four-v2">
          ${open ? `<button type="button" class="ld-tile photo ${todayDone ? 'done' : ''}" data-ld-view="challenge"><span>📸</span><b>${todayDone ? '오늘 인증 완료!' : '오늘 사진 올리기'}</b><small>${todayDone ? '✅ Done today' : 'Upload today’s photo'}</small><em class="ld-go" aria-hidden="true">›</em></button>`
            : ch && D.cert ? `<button type="button" class="ld-tile photo" data-ld-view="challenge"><span>🎓</span><b>나의 수료증</b><small>My certificate</small><em class="ld-go" aria-hidden="true">›</em></button>`
            : `<button type="button" class="ld-tile photo off" data-ld-view="challenge"><span>📸</span><b>챌린지</b><small>곧 시작해요</small><em class="ld-go" aria-hidden="true">›</em></button>`}
          <button type="button" class="ld-tile badge" data-ld-view="badges"><span>🏅</span><b>나의 배지함</b><small>${D.badges.length}개 · My badges</small><em class="ld-go" aria-hidden="true">›</em></button>
          <button type="button" class="ld-tile inbox" data-ld-view="inbox"><span>💌</span><b>받은 메시지</b><small>${D.unread ? `새 메시지 ${D.unread}개` : 'Messages'}</small>${D.unread ? '<i class="ld-dot"></i>' : ''}<em class="ld-go" aria-hidden="true">›</em></button>
        </div>
        ${wk(D) ? advHero(D) : chStrip(D)}
        ${ch ? '<div data-ld-racebox></div>' : ''}
        ${precCard(D)}
        ${!D.me.has_pin && !ls.get('pinask:' + D.me.id, false) ? `<div class="ld-card ld-pinask"><b>🔒 내 비밀번호 4자리를 만들어요</b><p class="ld-muted ld-small">다른 친구가 실수로 내 이름을 고르지 못하게 지켜 줘요.</p>
          <div class="ld-row ld-center-row"><button type="button" class="ld-big" data-ld-pinmake>만들기</button><button type="button" class="ld-link" data-ld-pinskip>괜찮아요</button></div></div>` : ''}
        ${!D.me.has_birth && !ls.get('bdask:' + D.me.id, false) ? `<div class="ld-card ld-bdask"><b>🎂 생일이 언제예요?</b><p class="ld-muted ld-small">생일 주간에 성경 친구들이 축하해 줘요!</p>
          <form class="ld-form" data-ld-bday><input type="date" name="bd" required aria-label="생년월일"><button class="ld-big" type="submit">저장</button></form>
          <button type="button" class="ld-link" data-ld-bdskip>나중에 할게요</button></div>` : ''}
        ${pastBox(D)}
        <!-- 2026-12-07 윤희쌤: 챌린지 먼저, 감사 일기장은 구약 · 신약 서재 바로 위 -->
        <button type="button" class="ld-jhero ${D.journalDays.includes(D.today) ? 'done' : ''}" data-ld-view="journal">
          <img src="assets/lounge/diary-hero.webp" alt="엄마와 아이가 감사 일기장에 Thank You, God! 이라고 써요" width="1200" height="620" loading="lazy" decoding="async">
          <span class="ld-jhero-t"><small lang="en">My Thank-You Diary</small><b>${D.journalDays.includes(D.today) ? '오늘 감사 일기 썼어요! ✅' : '오늘의 감사기도,<br>한 줄 써 볼까요?'}</b>
            <em>${D.journalDays.includes(D.today) ? '일기장 보기 · 영어로 듣기 ›' : '✏️ 감사 일기 쓰기 ›'}</em></span></button>
        ${libEntry()}
        <p class="ld-muted ld-small ld-center">내 기록은 나와 선생님만 볼 수 있어요 🔒</p>`, wk(D) ? '🎄 크리스마스 식사기도 챌린지 · 배지 · 감사 일기 · 메시지' : undefined);
      return;
    }
    const back = '<button type="button" class="ld-back" data-ld-view="home">← 처음으로</button>';
    if (kid.view === 'challenge') {
      if (!ch) { shell(`${topBar(p, D)}${back}<div class="ld-card ld-center"><p>지금은 진행 중인 챌린지가 없어요. 곧 새 챌린지가 열려요!</p></div>${pastBox(D)}`); return; }
      if (ch.weekly) { shell(advView(p, D, back), '🎄 크리스마스 식사기도 챌린지 · 배지 · 메시지'); return; }
      const days = dayList(ch);
      const got = new Set(D.entries.map((e) => e.day));
      const ti = days.findIndex((d) => d.iso === D.today);
      const t = ti >= 0 ? (ch.texts[ti] || {}) : null;
      const nextDay = days.find((d) => d.iso > D.today && !got.has(d.iso));
      const cheer = D.cert ? '🎉 챌린지 성공! 축하합니다!' : got.size ? `${got.size}일 성공! ${nextDay ? `${DOW[nextDay.dow]}요일도 도전하세요!` : ''}` : '오늘부터 시작해요!';
      shell(`${topBar(p, D)}${back}
        ${chStrip(D, true)}
        ${D.cert ? certCard() : ''}
        ${t ? `<div class="ld-today">
          <div class="ld-day-tag">DAY ${ti + 1} · ${days[ti].m}/${days[ti].d} ${DOW_EN[days[ti].dow]}</div>
          <p class="ld-say" lang="en">${esc(t.en)}</p>
          <p class="ld-say-ko">${esc(t.ko)} ${t.say ? `<span>[${esc(t.say)}]</span>` : ''}</p>
          ${t.pray ? `<p class="ld-pray">🙏 ${esc(t.pray)}</p>` : ''}
          ${todayDone ? '<p class="ld-shot-done">✅ 오늘 인증 완료! 사진을 바꾸고 싶으면 다시 올려요</p>' : ''}
          ${whoBar()}<div class="ld-shot2">
            <label class="ld-shot"><input type="file" accept="image/*" capture="user" data-ld-photo hidden><span>📷 사진 찍기 <small>Take a photo</small></span></label>
            <label class="ld-shot alt"><input type="file" accept="image/*" data-ld-photo hidden><span>🖼️ 앨범에서 고르기 <small>From my photos</small></span></label>
          </div>
          <p class="ld-muted ld-small">찍으면 <b>예수님 프레임</b>으로 예쁘게 꾸밀 수 있어요</p>
          <p class="ld-err" hidden></p></div>`
          : `<div class="ld-today"><p class="ld-say-ko">${D.today < ch.start ? '챌린지가 곧 시작해요!' : '챌린지 기간이 끝났어요. 수고했어요! 💛'}</p></div>`}
        <div class="ld-card"><h3>${esc(ch.title)} <small>${esc(cheer)}</small></h3>
          <ol class="ld-week">${days.map((d) => `<li class="${got.has(d.iso) ? 'ok' : ''} ${d.iso === D.today ? 'now' : ''}"><small>${DOW[d.dow]}</small><b>${got.has(d.iso) ? '<img src="assets/people/img/jesus.webp" alt="스티커">' : d.iso < D.today ? '·' : '⬜'}</b><em>${d.m}/${d.d}</em></li>`).join('')}</ol>
          <p class="ld-muted ld-small">사진을 올리면 <b>예수님 칭찬 스티커</b>가 붙어요. ${ch.days}개를 모으면 <b>수료증</b>이 바로 나와요!</p>
          ${D.entries.some((e) => e.photo) ? `<div class="ld-pics">${D.entries.filter((e) => e.photo).map((e) => `<img src="${esc(e.photo)}" alt="${esc(md(e.day))} 인증 사진" loading="lazy">`).join('')}</div>` : ''}
        </div>`);
      return;
    }
    if (kid.view === 'badges') {
      const have = Object.fromEntries(D.badges.map((b) => [b.badge.split(':')[0] === 'challenge' ? 'challenge' : b.badge, b]));
      const chBadges = D.badges.filter((b) => b.badge.startsWith('challenge:'));
      shell(`${topBar(p, D)}${back}
        <div class="ld-card"><img class="ld-scene" src="assets/yh/friends.webp" alt="예수님과 함께 웃는 친구들"><h2>🏅 나의 배지함 <small>배지와 수료증이 계속 쌓여요 · ${D.badges.length}개</small></h2>
          <h3 class="ld-sub">단계 배지 <small>찬양을 완주할수록 자라요 (지금 ${D.me.songs}곡)</small></h3>
          <div class="ld-badges">${BADGE_ALL.slice(0, 4).map(([k, n, w]) => `<button type="button" class="ld-bslot" data-ld-badge="${k}">${badgeIcon(k, !!have[k])}<b>${n}</b><small>${have[k] ? md(have[k].at.slice(0, 10)) : w}</small></button>`).join('')}</div>
          <h3 class="ld-sub">특별 배지 <small>무지개 테두리</small></h3>
          <div class="ld-badges">${BADGE_ALL.slice(4).filter(([k]) => k !== 'attend4' || have[k]).map(([k, n, w]) => `<button type="button" class="ld-bslot" data-ld-badge="${k}">${badgeIcon(k, !!have[k])}<b>${n}${k === 'challenge' && chBadges.length > 1 ? ` ×${chBadges.length}` : ''}</b><small>${have[k] ? md(have[k].at.slice(0, 10)) : w}</small></button>`).join('')}</div>
        </div>`);
      return;
    }
    if (kid.view === 'practice') { shell(`${topBar(p, D)}${back}${precView(D)}`, '🎤 찬양 연습 인증 · 12월 예배 찬양 · YEM 특송'); return; }
    if (kid.view === 'journal') { kid.dj = null; journalView(p, D, back); return; }
    if (kid.view === 'inbox') { inboxView(p, D, back); }
  }

  /* 📚 YEM 바이블 스토리북 서재: library.css · library-data.js · library.js 는 처음 열 때만 불러와요 (seasons.js 처럼) */
  const LIB_V = '80-20261226';
  let libWait = null;
  function libCss() {
    if (!document.querySelector('link[href^="library.css"]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'library.css?v=' + LIB_V; document.head.appendChild(l); }
    if (!document.querySelector('link[data-yl-font]')) { const f = document.createElement('link'); f.rel = 'stylesheet'; f.dataset.ylFont = '1'; f.href = 'https://fonts.googleapis.com/css2?family=Gowun+Dodum&family=Jua&display=swap'; document.head.appendChild(f); }
  }
  function libLoad() {
    libCss();
    if (window.YEM_LIB && window.YEM_LIBRARY) return Promise.resolve();
    if (libWait) return libWait;
    const add = (src) => new Promise((ok) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = ok; document.body.appendChild(s); });
    libWait = Promise.all([window.YEM_LIBRARY ? null : add('library-data.js?v=' + LIB_V), window.YEM_LIB ? null : add('library.js?v=' + LIB_V)]).then(() => { libWait = null; });
    return libWait;
  }
  const libRoute = () => { const m = /^#challenge\/library\/?(.*)$/.exec(location.hash || ''); return m ? m[1] : null; };
  function libOpen(route) {
    if (route !== undefined && route !== null) {
      const h = '#challenge/library' + (route ? '/' + route : '');
      if (location.hash !== h) history.pushState({ yl: 1 }, '', h);
    }
    return libLoad().then(() => { if (window.YEM_LIB && libRoute() !== null) { if (route) window.YEM_LIB._st.pushed++; YEM_LIB.sync(); } });
  }
  function libEntry() {
    libCss();
    return `<section class="yl-entry" aria-labelledby="yl-entry-h">
      <h3 id="yl-entry-h">📚 YEM 바이블 스토리북 서재</h3>
      <p>성경 이야기 80권을 그림책으로 보고, 영어 드라마로 들어요.</p>
      <div class="yl-doors">
        <button type="button" class="yl-door ot" data-yl-open="ot"><b>구약 보기</b><small lang="en">Old Testament · 40권</small><em>창세기부터</em></button>
        <button type="button" class="yl-door nt" data-yl-open="nt"><b>신약 보기</b><small lang="en">New Testament · 40권</small><em>예수님 이야기</em></button>
      </div>
    </section>`;
  }
  // #library/nt6 처럼 들어와도 라운지 안 서재로 보내요 (app.js 는 그대로)
  const libAlias = () => { const m = /^#\/?library(\/.*)?$/.exec(location.hash || ''); return m ? '#challenge/library' + (m[1] || '') : null; };
  { const a = libAlias(); if (a) history.replaceState(null, '', a); }
  // 라운지 ↔ 서재 사이 주소만 바뀔 때는 라운지를 다시 그리지 않고 서재만 바꿔요
  window.addEventListener('hashchange', (e) => {
    const a = libAlias();
    if (a) { e.stopImmediatePropagation(); location.replace(a); return; }
    const oh = (e.oldURL || '').replace(/^[^#]*/, '');
    const nh = location.hash || '';
    const inL = (h) => /^#challenge(\/|$)/.test(h);
    const isLib = (h) => /^#challenge\/library/.test(h);
    if (inL(oh) && inL(nh) && (isLib(oh) || isLib(nh)) && document.querySelector('#app .ld-root')) {
      e.stopImmediatePropagation();
      if (window.YEM_LIB) YEM_LIB.sync(); else if (isLib(nh)) libOpen();
      return;
    }
    if (!isLib(nh) && window.YEM_LIB) YEM_LIB.hide();
  });

  function certCard() {
    return `<div class="ld-cert">
      <div class="ld-cert-pic"><canvas data-ld-cert width="1600" height="1131" aria-label="수료증"></canvas></div>
      <div class="ld-cert-t"><b>🏅 챌린지 성공! 축하합니다 🎉</b><p>주일에 강대상에서 <b>실물 수료증</b>을 받아요!</p>
      <button type="button" class="ld-big" data-ld-save>📥 수료증 저장하기</button></div></div>`;
  }
  function drawCert(cv, D, cert) {
    const img = new Image();
    img.onload = () => {
      const g = cv.getContext('2d');
      g.drawImage(img, 0, 0, cv.width, cv.height);
      const bg = g.getImageData(560, 470, 1, 1).data;
      g.fillStyle = `rgb(${bg[0]},${bg[1]},${bg[2]})`;
      g.fillRect(560, 472, 480, 36);
      g.textAlign = 'center';
      g.fillStyle = '#5b3a1e';
      g.font = '900 52px "Pretendard", "Noto Sans KR", sans-serif';
      g.fillText(`${D.me.name_ko}${D.me.name_en ? ' ' + D.me.name_en : ''}`, 800, 454);
      g.font = '500 22px "Pretendard", "Noto Sans KR", sans-serif';
      g.fillStyle = '#9a8a78';
      g.fillText('YEM Leader · 7-Day Thankful Prayer Challenge', 800, 494);
      const c = cert || D.cert;
      const day = c && c.issued_at ? new Date(Date.parse(c.issued_at) + 9 * 3600e3).getUTCDate() : '';
      g.font = '800 22px "Pretendard", sans-serif';
      g.fillStyle = '#5b3a1e';
      g.fillText(String(day), 1093, 1047);
    };
    img.src = 'assets/leaders/cert-thanks.webp';
  }

  /* ===== ✏️ 나의 감사 일기장 (2026-12-07 윤희쌤: 다이어리처럼) =====
     달력에서 지난 날 · 오늘 · 앞으로 날짜를 눌러 쓰기 · 기분 스티커 · 막힐 때 질문 카드 · 일기장 제목
     일기장 보기(⭐ 별표 · 이번 달) · 골라서 예쁘게 프린트 / 글자로 저장 · 영어로 다듬어 읽고 듣기 */
  const DIARY_API = 'https://wtfeoakjzzjkcpstultn.supabase.co/functions/v1/yem-diary';
  async function dapi(a, body = {}) {
    let r;
    try { r = await fetch(DIARY_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ a, ...body }) }); }
    catch (e) { throw new Error('network'); }
    const j = await r.json().catch(() => ({ error: 'server' }));
    if (!r.ok || j.error) throw new Error(j.error || 'server');
    return j;
  }
  // 기분 = 색깔 말 스티커 (이모지 줄은 쓰지 않아요). 서버에는 같은 짝의 기호로 저장해요
  const MOODS = [['😊', '기뻐요', '#F2B705'], ['🥰', '사랑해요', '#E2709A'], ['😆', '신나요', '#F08A3C'], ['😌', '편안해요', '#4FB37A'], ['🙏', '감사해요', '#7E5BB5'], ['😢', '슬퍼요', '#4E7FD0'], ['😴', '피곤해요', '#8C8C99'], ['🤒', '아파요', '#C8463F']];
  const moodOf = (v) => MOODS.find((m) => m[0] === v);
  const moodTag = (v) => { const m = moodOf(v); return m ? `<span class="ld-dm" style="--c:${m[2]}">${m[1]}</span>` : ''; };
  const DQ = [
    ['오늘 누가 나를 도와줬나요?', 'Who helped me today?'], ['오늘 가장 맛있었던 음식은?', 'What was the yummiest food today?'],
    ['오늘 크게 웃었던 순간은?', 'When did I laugh today?'], ['하나님이 주신 것 중 고마운 한 가지는?', 'What is one gift from God?'],
    ['우리 가족에게 고마운 점은?', 'What am I thankful for in my family?'], ['친구에게 고마웠던 일은?', 'What did a friend do for me?'],
    ['오늘 본 예쁜 것은? (하늘 · 꽃 · 눈)', 'What beautiful thing did I see?'], ['오늘 내가 잘 해낸 일은?', 'What did I do well today?'],
    ['힘들었지만 그래도 감사한 점은?', 'What was hard, but still good?'], ['내일 기대되는 일은?', 'What am I looking forward to?'],
  ];
  const isoOf = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const addDay = (iso, n) => new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10);
  const dayKo = (iso, today) => {
    const t = new Date(Date.parse(iso));
    const rel = !today ? '' : iso === today ? ' · 오늘' : iso === addDay(today, -1) ? ' · 어제' : iso > today ? ' · 미리 쓰기' : '';
    return `${t.getUTCMonth() + 1}월 ${t.getUTCDate()}일 (${DOW[t.getUTCDay()]})${rel}`;
  };
  // 따뜻하고 자연스러운 목소리 (무료 · 기기에 들어 있는 가장 좋은 목소리를 골라요)
  // 순서: Edge/Windows Natural 신경망 음성 → 구글 영어 → 아이폰·맥(Ava · Samantha) → 아무 영어 목소리
  const VOICE_PICK = {
    'en-US': [/(Ava|Emma|Jenny|Aria|Ana|Michelle|Andrew|Brian).*(Natural|Online)/i, /Natural|Online/i, /Google US English/i, /Ava|Samantha|Allison|Susan|Karen|Zira/i],
    'ko-KR': [/(SunHi|InJoon|Hyunsu).*(Natural|Online)/i, /Natural|Online/i, /Google/i, /Yuna|Sora|Heami/i],
  };
  const voices = () => new Promise((res) => {
    const v = speechSynthesis.getVoices();
    if (v.length) return res(v);
    speechSynthesis.addEventListener('voiceschanged', () => res(speechSynthesis.getVoices()), { once: true });
    setTimeout(() => res(speechSynthesis.getVoices()), 1200);
  });
  async function speak(text, lang) {
    if (!('speechSynthesis' in window)) { alert('이 기기에서는 소리 듣기가 안 돼요.'); return; }
    speechSynthesis.cancel();
    const all = await voices();
    const mine = all.filter((x) => x.lang.replace('_', '-').startsWith(lang.slice(0, 2)));
    let v = null;
    for (const re of VOICE_PICK[lang]) { v = mine.find((x) => x.lang.replace('_', '-') === lang && re.test(x.name)) || mine.find((x) => re.test(x.name)); if (v) break; }
    v = v || mine.find((x) => x.lang.replace('_', '-') === lang) || mine[0];
    // 문장마다 살짝 쉬어 가며 천천히 · 다정하게
    const parts = String(text).replace(/\s+/g, ' ').match(/[^.!?。！？]+[.!?。！？]*/g) || [text];
    parts.forEach((t) => {
      const u = new SpeechSynthesisUtterance(t.trim());
      u.lang = lang; if (v) u.voice = v;
      u.rate = lang === 'en-US' ? 0.86 : 0.95; u.pitch = lang === 'en-US' ? 1.08 : 1.02;
      speechSynthesis.speak(u);
    });
  }
  function diaryStats(J) {
    const days = new Set(J.journals.map((j) => j.day));
    let s = 0, d = days.has(J.today) ? J.today : addDay(J.today, -1);
    while (days.has(d)) { s++; d = addDay(d, -1); }
    return { total: days.size, streak: s, stars: J.journals.filter((j) => j.star).length };
  }
  function diaryPrint(J, list, p) {
    const title = J.title || `${p.label}의 감사 일기장`;
    const ds = list.map((j) => j.day).sort();
    const w = window.open('', '_blank');
    if (!w) { alert('새 창이 막혀 있어요. 팝업을 허용해 주세요.'); return; }
    const card = (j) => `<article><header><b>${esc(dayKo(j.day, ''))}</b>${moodOf(j.mood) ? `<span class="mood" style="background:${moodOf(j.mood)[2]}">${moodOf(j.mood)[1]}</span>` : ''}${j.star ? '<span class="st">★</span>' : ''}</header>
      <p class="body">${br(j.body)}</p>${j.tr ? `<p class="tr" lang="${j.lang === 'ko' ? 'en' : 'ko'}">${br(j.tr)}</p>` : ''}
      ${j.feedback ? `<p class="fb">💌 ${br(j.feedback)}</p>` : ''}</article>`;
    w.document.write(`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>${esc(title)}</title>
      <style>@page{size:A4;margin:14mm}body{font-family:Pretendard,"Malgun Gothic",sans-serif;color:#2b2420;margin:0;background:#fffaf0}
      .cover{text-align:center;padding:30mm 0 12mm;border-bottom:2px dashed #e9b64f;margin-bottom:8mm}
      .cover img{width:46mm;border-radius:6mm}.cover h1{font-size:26pt;margin:6mm 0 2mm;color:#b5740f}.cover p{margin:1mm 0;color:#6b4a2a}
      article{break-inside:avoid;background:#fff;border:1.5px solid #f2d7a0;border-left:6px solid #e9b64f;border-radius:5mm;padding:4mm 6mm;margin:0 0 5mm}
      header{display:flex;gap:3mm;align-items:center;font-size:12pt;color:#8a5a12}.mood{font-size:10pt;color:#fff;border-radius:3mm;padding:.5mm 3mm;font-weight:800}.st{margin-left:auto;color:#f2b705;font-size:15pt}
      .body{font-size:13pt;line-height:1.7;margin:2mm 0 0;white-space:normal}.tr{font-size:12pt;line-height:1.6;color:#3d5a8a;background:#f1f6ff;border-radius:3mm;padding:2mm 4mm;margin:2mm 0 0}
      .fb{font-size:11pt;color:#7a4fb0;background:#f6f0ff;border-radius:3mm;padding:2mm 4mm;margin:2mm 0 0}
      footer{text-align:center;color:#b5740f;margin-top:8mm;font-weight:800}.noprint{text-align:center;margin:6mm}@media print{.noprint{display:none}}
      button{font:inherit;font-size:14pt;padding:3mm 8mm;border-radius:6mm;border:0;background:#f2b705;font-weight:800;cursor:pointer}</style></head><body>
      <div class="noprint"><button onclick="print()">🖨️ 인쇄하기 · PDF로 저장하기</button></div>
      <section class="cover"><img src="${location.origin}/assets/yh/lamb.webp" alt=""><h1>${esc(title)}</h1><p>${esc(p.label)} · ${ds.length ? `${md(ds[0])} ~ ${md(ds[ds.length - 1])}` : ''} · ${list.length}일의 감사</p>
      <p>Give thanks to the LORD, for he is good. · 시편 107:1</p></section>
      ${list.map(card).join('')}<footer>Thank You, God! 🙏 · YEM 영어예배부</footer>
      <script>window.onload=()=>setTimeout(()=>print(),600)<\/script></body></html>`);
    w.document.close();
  }
  function diarySaveText(J, list, p) {
    const title = J.title || `${p.label}의 감사 일기장`;
    const txt = `${title}\n\n` + list.map((j) => `■ ${dayKo(j.day, '')} ${moodOf(j.mood) ? `(${moodOf(j.mood)[1]})` : ''}${j.star ? ' ★' : ''}\n${j.body}${j.tr ? `\n(${j.tr})` : ''}${j.feedback ? `\n💌 ${j.feedback}` : ''}\n`).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['\ufeff' + txt], { type: 'text/plain;charset=utf-8' }));
    a.download = `${title.replace(/[\\/:*?"<>|]/g, '')}.txt`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }
  async function journalView(p, D, back) {
    const S = kid.dj || (kid.dj = { J: null, day: null, ym: null, filter: 'all', pick: new Set(), q: Math.floor(Math.random() * DQ.length), mood: undefined, draft: {} });
    if (!S.J || S.mid !== p.mt) {
      shell(`${topBar(p, D)}${back}<div class="ld-card ld-center"><p class="ld-muted">일기장을 펴는 중… 📖</p></div>`);
      try { S.J = await dapi('d_list', { mt: p.mt }); S.mid = p.mt; } catch (e) { shell(`${topBar(p, D)}${back}<div class="ld-card"><p class="ld-err">${errText(e)}</p></div>`); return; }
    }
    const J = S.J;
    if (!S.day) S.day = J.today;
    if (!S.ym) S.ym = S.day.slice(0, 7);
    const byDay = new Map(J.journals.map((j) => [j.day, j]));
    const cur = byDay.get(S.day);
    const st = diaryStats(J);
    const y = +S.ym.slice(0, 4), mo = +S.ym.slice(5, 7) - 1;
    const first = new Date(Date.UTC(y, mo, 1)).getUTCDay();
    const last = new Date(Date.UTC(y, mo + 1, 0)).getUTCDate();
    const maxDay = addDay(J.today, 30);
    const monthN = J.journals.filter((j) => j.day.startsWith(S.ym)).length;
    const mood = S.mood !== undefined && S.moodDay === S.day ? S.mood : cur ? cur.mood || '' : '';
    const draft = S.draft[S.day] != null ? S.draft[S.day] : cur ? cur.body : '';
    const locked = cur && cur.feedback;
    const shown = J.journals.filter((j) => (S.filter === 'star' ? j.star : S.filter === 'month' ? j.day.startsWith(S.ym) : true));
    const title = J.title || `${p.label}의 감사 일기장`;
    const q = DQ[S.q % DQ.length];
    shell(`${topBar(p, D)}${back}<div class="ld-diary">
      <img class="ld-dhero" src="assets/lounge/diary-hero.webp" alt="엄마와 아이가 감사 일기장에 Thank You, God! 이라고 써요" width="1200" height="620" decoding="async">
      <div class="ld-card ld-dcover"><img src="assets/yh/lamb.webp" alt="어린양을 안아 주시는 예수님">
        <div><small>📖 나의 감사 일기장</small>
          ${S.editTitle ? `<div class="ld-dtitle-ed"><input type="text" maxlength="40" value="${esc(J.title || '')}" placeholder="예: 하은이의 반짝반짝 감사 일기" data-dj-titlein><button type="button" class="ld-chip" data-dj-titlesave>저장</button></div>`
            : `<h2>${esc(title)} <button type="button" class="ld-dpen" data-dj-title aria-label="일기장 제목 바꾸기">✏️ 제목</button></h2>`}
          <ul class="ld-dstat"><li><b>${st.total}</b>일 썼어요</li><li><b>${st.streak}</b>일 연속 🔥</li><li><b>${st.stars}</b>개 ⭐</li></ul></div></div>
      <div class="ld-card"><div class="ld-dmonth"><button type="button" data-dj-mon="-1" aria-label="지난달">◀</button><h3>${y}년 ${mo + 1}월 <small>${monthN}일 썼어요</small></h3><button type="button" data-dj-mon="1" aria-label="다음 달">▶</button></div>
        <div class="ld-cal ld-dcal">${DOW.map((d) => `<b>${d}</b>`).join('')}${Array(first).fill('<span></span>').join('')}${Array.from({ length: last }, (_, i) => {
          const iso = isoOf(y, mo, i + 1), j = byDay.get(iso), off = iso > maxDay || iso < '2025-01-01';
          return `<button type="button" class="${j ? 'on' : ''} ${iso === J.today ? 'now' : ''} ${iso === S.day ? 'sel' : ''}" ${off ? 'disabled' : `data-dj-day="${iso}"`}><i>${i + 1}</i>${j ? `<em style="--c:${(moodOf(j.mood) || [0, 0, '#c9a24a'])[2]}"></em>` : ''}</button>`;
        }).join('')}</div>
        <p class="ld-muted ld-small">날짜를 누르면 그날 일기를 쓰거나 고칠 수 있어요. 지난 날도, 미리 쓰는 날도 괜찮아요!</p></div>
      <div class="ld-card ld-dwrite"><div class="ld-dwho"><span>✍️ 지금 <b>${esc(nim(D.me.name_ko || p.label))}</b> 일기장에 써요</span>${profiles().length > 1 ? '<button type="button" class="ld-chip" data-ld-family>다른 가족이면 바꾸기</button>' : ''}</div>
        <h2>✏️ ${dayKo(S.day, J.today)} <small>한국어도 영어도 좋아요 · Korean or English</small></h2>
        ${locked ? `<p class="ld-jbody">“${br(cur.body)}”</p><div class="ld-fb"><b>💌 선생님이 답장해 주셨어요!</b><p>${br(cur.feedback)}</p></div><p class="ld-muted ld-small">선생님 답장이 있는 일기는 소중히 그대로 둬요.</p>`
          : `<div class="ld-dmood" role="group" aria-label="오늘 기분">${MOODS.map(([e, t, c], i) => `<button type="button" class="${mood === e ? 'on' : ''}" data-dj-mood="${i}" style="--c:${c}"><i aria-hidden="true"></i>${t}</button>`).join('')}</div>
          <div class="ld-dq"><span>💡 막힐 땐 이 질문!</span><b>${esc(q[0])}</b><em lang="en">${esc(q[1])}</em><button type="button" class="ld-chip" data-dj-q>다른 질문</button></div>
          <textarea class="ld-dtext" maxlength="1000" rows="5" placeholder="예: 엄마가 맛있는 밥을 해 주셔서 감사해요. / I'm thankful for my friends." data-dj-text>${esc(draft)}</textarea>
          <div class="ld-dfoot"><small data-dj-count>${draft.length} / 1000</small>
            ${cur ? '<button type="button" class="ld-chip ld-ddel" data-dj-del>🗑️ 지우기</button>' : ''}
            <button type="button" class="ld-big" data-dj-save>${cur ? '고쳐서 저장하기' : '저장하기 · Save'}</button></div><p class="ld-err" hidden></p>`}
      </div>
      <div class="ld-card ld-dbook"><h2>📚 일기장 보기</h2>
        <div class="ld-dtabs" role="tablist">${[['all', `전체 ${J.journals.length}`], ['month', `${mo + 1}월`], ['star', `⭐ 별표 ${st.stars}`]].map(([k, t]) => `<button type="button" class="${S.filter === k ? 'on' : ''}" data-dj-filter="${k}">${t}</button>`).join('')}</div>
        ${shown.length ? `<div class="ld-dtools"><label class="ld-check"><input type="checkbox" data-dj-all ${shown.every((j) => S.pick.has(j.id)) ? 'checked' : ''}> 모두 고르기</label>
          <span>${S.pick.size ? `<b>${S.pick.size}개</b> 골랐어요` : '프린트 · 저장할 일기를 골라요'}</span>
          <button type="button" class="ld-chip" data-dj-print>🖨️ 예쁘게 프린트 · PDF</button><button type="button" class="ld-chip" data-dj-txt>💾 글자로 저장</button></div>` : ''}
        <ul class="ld-dlist">${shown.map((j) => `<li class="${S.pick.has(j.id) ? 'pick' : ''}">
          <div class="ld-dhead"><label class="ld-check"><input type="checkbox" data-dj-pick="${j.id}" ${S.pick.has(j.id) ? 'checked' : ''}><span class="sr">고르기</span></label>
            <b>${dayKo(j.day, J.today)}</b>${moodTag(j.mood)}
            <button type="button" class="ld-dstar ${j.star ? 'on' : ''}" data-dj-star="${j.id}" aria-label="별표" aria-pressed="${!!j.star}">${j.star ? '★' : '☆'}</button></div>
          <p class="ld-dbody">${br(j.body)}</p>
          ${j.tr ? `<div class="ld-dtr" lang="${j.lang === 'ko' ? 'en' : 'ko'}"><small>${j.lang === 'ko' ? '🇺🇸 영어로 다듬었어요' : '🇰🇷 한글 뜻'}</small><p>${br(j.tr)}</p></div>` : ''}
          ${j.feedback ? `<div class="ld-fb"><b>💌 선생님 답장</b><p>${br(j.feedback)}</p></div>` : ''}
          <div class="ld-dact">${j.tr ? `<button type="button" class="ld-chip" data-dj-say="${j.id}">🔊 ${j.lang === 'ko' ? '영어로 듣기' : '한글로 듣기'}</button>` : `<button type="button" class="ld-chip" data-dj-tr="${j.id}">🔤 ${j.lang === 'ko' ? '영어로 바꿔 보기' : '한글 뜻 보기'}</button>`}
            ${j.lang === 'en' ? `<button type="button" class="ld-chip" data-dj-sayo="${j.id}">🔊 내 영어 듣기</button>` : ''}
            ${j.feedback ? '' : `<button type="button" class="ld-chip" data-dj-day="${j.day}" data-dj-go>✏️ 고치기</button>`}</div></li>`).join('') || `<li class="ld-muted">${S.filter === 'star' ? '마음에 드는 일기에 ☆를 눌러 별표를 달아 봐요!' : '아직 없어요. 첫 줄을 써 봐요!'}</li>`}</ul>
      </div></div>`);
    const box = kid.root.querySelector('.ld-diary');
    const re = () => journalView(p, D, back);
    const ta = box.querySelector('[data-dj-text]');
    if (ta) ta.addEventListener('input', () => { S.draft[S.day] = ta.value; box.querySelector('[data-dj-count]').textContent = `${ta.value.length} / 1000`; });
    box.addEventListener('change', (e) => {
      const pk = e.target.closest('[data-dj-pick]');
      if (pk) { pk.checked ? S.pick.add(pk.dataset.djPick) : S.pick.delete(pk.dataset.djPick); re(); return; }
      if (e.target.closest('[data-dj-all]')) { const on = e.target.checked; shown.forEach((j) => (on ? S.pick.add(j.id) : S.pick.delete(j.id))); re(); }
    });
    box.addEventListener('click', async (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset;
      if (d.djDay) { S.day = d.djDay; S.ym = S.day.slice(0, 7); re(); if (d.djGo !== undefined) setTimeout(() => kid.root.querySelector('.ld-dwrite').scrollIntoView({ behavior: 'smooth' }), 50); return; }
      if (d.djMon) { const t = new Date(Date.UTC(y, mo + Number(d.djMon), 1)); S.ym = t.toISOString().slice(0, 7); re(); return; }
      if (d.djMood !== undefined) { const v = MOODS[+d.djMood][0]; S.mood = mood === v ? '' : v; S.moodDay = S.day; re(); return; }
      if (d.djQ !== undefined) { S.q++; re(); return; }
      if (d.djFilter) { S.filter = d.djFilter; re(); return; }
      if (d.djTitle !== undefined) { S.editTitle = true; re(); return; }
      if (d.djTitlesave !== undefined) {
        const v = box.querySelector('[data-dj-titlein]').value;
        try { await dapi('d_title', { mt: p.mt, title: v }); J.title = v.trim(); } catch (x) { alert(errText(x).replace(/<[^>]+>/g, '')); }
        S.editTitle = false; re(); return;
      }
      if (d.djSave !== undefined) {
        const body = ta.value.trim();
        const err = box.querySelector('.ld-dwrite .ld-err');
        if (!body) { err.hidden = false; err.textContent = '한 줄만 써도 좋아요! 감사한 걸 적어 봐요 🙏'; return; }
        b.disabled = true;
        try {
          const r = await dapi('d_save', { mt: p.mt, day: S.day, body, mood });
          S.J = { ...J, journals: r.journals }; delete S.draft[S.day]; S.mood = undefined;
          kid.data.journalDays = r.journals.map((j) => j.day);
          if (r.first && window.YEM_HOOKS && window.YEM_HOOKS.addXp) window.YEM_HOOKS.addXp(10);
          re();
          if (r.first) stickerPop(false, `<div class="ld-pop-in"><img src="assets/yh/lamb.webp" alt=""><b>감사 일기 저장! ✨</b><p>Thank You, God! 오늘도 한 줄 감사했어요</p></div>`);
        } catch (x) { b.disabled = false; err.hidden = false; err.innerHTML = errText(x); }
        return;
      }
      if (d.djDel !== undefined) {
        const m = modal(`<div class="ld-center"><img class="ld-yh" src="assets/yunhee/guide/oops.webp" alt=""><h3>잠깐! 확인해요</h3><p>${esc(dayKo(S.day, J.today))} 일기를 지울까요?<br>지우면 다시 볼 수 없어요.</p>
          <div class="ld-row ld-center-row"><button type="button" class="ld-big" data-ld-close>아니요, 둘게요</button><button type="button" class="ld-chip" data-yes>네, 지울게요</button></div></div>`);
        m.querySelector('[data-yes]').addEventListener('click', async () => {
          m.remove();
          try { const r = await dapi('d_del', { mt: p.mt, id: cur.id }); S.J = { ...J, journals: r.journals }; S.pick.delete(cur.id); kid.data.journalDays = r.journals.map((j) => j.day); re(); } catch (x) { alert(errText(x).replace(/<[^>]+>/g, '')); }
        });
        return;
      }
      if (d.djStar) {
        const j = J.journals.find((x) => x.id === d.djStar); j.star = !j.star; re();
        dapi('d_star', { mt: p.mt, id: j.id, star: j.star }).catch(() => {});
        return;
      }
      if (d.djTr) {
        b.disabled = true; b.textContent = '⏳ 바꾸는 중…';
        try { const r = await dapi('d_tr', { mt: p.mt, id: d.djTr }); const j = J.journals.find((x) => x.id === d.djTr); j.tr = r.tr; re(); if (r.to === 'en') speak(r.tr, 'en-US'); }
        catch (x) { b.disabled = false; b.textContent = '🔤 다시 해 보기'; alert(errText(x).replace(/<[^>]+>/g, '')); }
        return;
      }
      if (d.djSay) { const j = J.journals.find((x) => x.id === d.djSay); speak(j.tr, j.lang === 'ko' ? 'en-US' : 'ko-KR'); return; }
      if (d.djSayo) { const j = J.journals.find((x) => x.id === d.djSayo); speak(j.body, 'en-US'); return; }
      if (d.djPrint !== undefined || d.djTxt !== undefined) {
        const list = (S.pick.size ? J.journals.filter((j) => S.pick.has(j.id)) : shown).slice().sort((a, c) => a.day.localeCompare(c.day));
        if (!list.length) return;
        if (d.djPrint !== undefined) diaryPrint(J, list, p); else diarySaveText(J, list, p);
      }
    });
  }
  async function inboxView(p, D, back) {
    shell(`${topBar(p, D)}${back}<div class="ld-card ld-center"><p class="ld-muted">불러오는 중…</p></div>`);
    let I;
    try { I = await api('inbox', { mt: p.mt }); } catch (e) { return; }
    D.unread = 0;
    const KIND = { praise: ['💛', '칭찬 편지'], feedback: ['✏️', '감사 일기 답장'], prayer: ['🙏', '기도 답장'], badge: ['🏅', '배지'], birthday: ['🎂', '생일'], notice: ['📢', '알림'] };
    const sender = (m) => (m.sender_role === 'pastor' ? `👤 ${esc(m.sender)}` : m.sender === 'YEM' ? 'YEM' : `💖 ${esc(m.sender || '선생님')}`);
    shell(`${topBar(p, D)}${back}
      <div class="ld-card"><img class="ld-scene" src="assets/yh/letter.webp" alt="편지를 쓰는 바울과 친구들"><h2>💌 받은 메시지 <small>Messages</small></h2>
        <ul class="ld-msgs">${I.list.map((m) => `<li class="${m.read ? '' : 'new'}"><span class="ld-mi">${m.sender_role === 'pastor' ? '<img src="assets/pastor/thanks.webp" alt="문새럴 목사님">' : (KIND[m.kind] || ['💌'])[0]}</span><div><small>${(KIND[m.kind] || ['', '메시지'])[1]} · ${sender(m)} · ${md(new Date(Date.parse(m.created_at) + 9 * 3600e3).toISOString().slice(0, 10))}</small><p>${br(m.body)}</p></div></li>`).join('') || '<li class="ld-muted">아직 메시지가 없어요.</li>'}</ul>
      </div>
      <div class="ld-card ld-small-card"><h3>🙏 기도 제목 나누기 <small>선생님이 함께 기도해요</small></h3>
        <form class="ld-form" data-ld-prayer><input name="body" maxlength="300" placeholder="한 줄로 써요" aria-label="기도 제목" required><button class="ld-chip" type="submit">올리기</button></form>
        <ul class="ld-plist">${I.prayers.map((x) => `<li><p>${esc(x.body)}</p><small>${x.status === 'new' ? '선생님께 전달됐어요' : '🙏 선생님이 기도하고 있어요'}</small></li>`).join('')}</ul>
      </div>`);
  }
  function birthdayParty(D) {
    const pals = ['jesus', 'mary-mother', 'gabriel', 'shepherds', 'wise-men', 'david', 'esther'];
    const el = modal(`<div class="ld-bday">
      <div class="ld-bday-pals">${pals.map((x) => `<img src="assets/people/img/${x}.webp" alt="">`).join('')}<img class="pastor" src="assets/pastor/cheer.webp" alt="문새럴 목사님"></div>
      <h2>🎂 Happy Birthday, YEM Leader!</h2>
      <p class="ld-say-en" lang="en">You are a gift from God!</p>
      <p><b>당신은 YEM 리더예요. 하나님의 선물이에요. 축하해요!</b></p>
      <button type="button" class="ld-big" data-ld-close>고마워요! 💛</button></div>`);
    el.classList.add('party');
  }
  function stickerPop(done, html) {
    const el = document.createElement('div');
    el.className = 'ld-pop';
    el.innerHTML = html || `<div class="ld-pop-in"><img src="assets/people/img/jesus.webp" alt="">${done ? '<img class="ld-pop-pastor" src="assets/pastor/cheer.webp" alt="문새럴 목사님">' : ''}<b>${done ? '챌린지 성공! 축하합니다 🎉' : '예수님 칭찬 스티커!'}</b><p>${done ? 'Congratulations! 수료증이 나왔어요!' : 'Great job! 오늘도 감사기도 성공 ✨'}</p></div>`;
    document.body.appendChild(el);
    const bye = () => { el.classList.add('out'); setTimeout(() => el.remove(), 400); };
    el.addEventListener('click', bye);
    setTimeout(bye, 2800);
  }
  async function onKidUpload(file) {
    if (kid.busy || !file) return;
    const p = curProfile();
    const lab = kid.root.querySelector('.ld-shot');
    const err = kid.root.querySelector('.ld-today .ld-err') || kid.root.querySelector('.ld-adv-how .ld-err');
    // 먼저 예수님 프레임으로 꾸미기 (날마다 다른 예수님)
    let image = null;
    if (window.PHOTO_FRAME) {
      const ch = kid.data && kid.data.challenge;
      const w = wk(kid.data);
      const ti = ch ? dayList(ch).findIndex((d) => d.iso === kid.data.today) : -1;
      const nth = w ? w.n + (w.todayDone ? 0 : 1) : 0;
      image = await PHOTO_FRAME.open(file, w ? { day: Math.max(1, nth), name: p.label, tag: `YEM 크리스마스 식사기도 · ${w.no}주차 ${Math.max(1, nth)}번째` } : { day: ti >= 0 ? ti + 1 : 1, name: p.label });
      kid.root.querySelectorAll('[data-ld-photo]').forEach((x) => { x.value = ''; });
      if (!image) return;
    }
    kid.busy = true;
    if (lab) { lab.classList.add('busy'); lab.querySelector('span').innerHTML = '⏳ 올리는 중… <small>잠깐만 기다려요</small>'; }
    try {
      const r = await api('upload', { mt: p.mt, image: image || await shrink(file) });
      kid.data = r;
      kidDraw();
      if (r.first) { stickerPop(r.done, wk(r) ? advPopHTML(r) : null); if (window.YEM_HOOKS && window.YEM_HOOKS.addXp) window.YEM_HOOKS.addXp(r.done ? 50 : 20); }
    } catch (e) {
      if (lab) { lab.classList.remove('busy'); lab.querySelector('span').innerHTML = '📸 다시 올리기'; }
      if (err) { err.hidden = false; err.innerHTML = errText(e); }
    } finally { kid.busy = false; }
  }
  function badgeInfo(key) {
    const D = kid.data;
    const list = D.badges.filter((b) => (key === 'challenge' ? b.badge.startsWith('challenge:') : b.badge === key));
    const meta = BADGE_ALL.find((x) => x[0] === key) || [key, key, ''];
    const el = modal(`<div class="ld-center">${badgeIcon(key, !!list.length)}<h3>${esc(meta[1])}</h3>
      ${list.length ? list.map((b) => `<p><b>${md(b.at.slice(0, 10))}</b>에 받았어요 · ${esc(b.reason || b.why || '')}</p>`).join('') : `<p class="ld-muted">아직이에요. ${esc(meta[2])} 받아요!</p>`}
      ${key === 'challenge' && list.length ? '<div data-ld-certbox></div>' : ''}</div>`);
    if (key === 'challenge' && list.length) {
      const box = el.querySelector('[data-ld-certbox]');
      box.innerHTML = '<canvas width="1600" height="1131" class="ld-cert-mini"></canvas><p class="ld-muted ld-small">연결된 수료증</p>';
      const c = (D.certs || []).find((x) => x.challenge_id === list[0].challenge_id);
      drawCert(box.querySelector('canvas'), D, c);
    }
  }

  function bindKid(root) {
    root.addEventListener('ld-family', (e) => {
      if (e.detail === 'add') { kidJoin(ls.get('jt', null) ? 'dept' : 'code'); return; }
      ls.set('cur', e.detail); linkStudent(curProfile(), true); kid.view = 'home'; kid.switched = true; renderKid();
    });
    root.addEventListener('submit', async (e) => {
      const f = e.target;
      e.preventDefault();
      const err = f.parentElement.querySelector('.ld-err');
      const show = (x) => { if (err) { err.hidden = false; err.innerHTML = errText(x); } else alert(errText(x).replace(/<[^>]+>/g, '')); };
      const btn = f.querySelector('button[type=submit]'); if (btn) btn.disabled = true;
      try {
        const p = curProfile();
        if (f.matches('[data-ld-code]')) { const { jt } = await api('join', { code: f.code.value }); ls.set('jt', jt); kidJoin('dept'); }
        else if (f.matches('[data-ld-newform]')) {
          const r = await api('join_new', { jt: ls.get('jt', ''), dept: f.dept.value, name_ko: f.name_ko.value, name_en: f.name_en.value, birth_date: f.birth_date.value, char_name: f.char_name.value, consent: f.consent.checked, photo_consent: f.photo_consent.checked, songs: local().songs });
          addProfile(r);
        } else if (f.matches('[data-ld-bday]')) { kid.data = await api('birthday_set', { mt: p.mt, birth_date: f.bd.value }); kidDraw(); }
        else if (f.matches('[data-ld-journal]')) {
          const r = await api('journal_add', { mt: p.mt, body: f.body.value });
          if (r.first && window.YEM_HOOKS && window.YEM_HOOKS.addXp) window.YEM_HOOKS.addXp(10);
          kid.data.journalDays = r.journals.map((j) => j.day);
          journalView(p, kid.data, '<button type="button" class="ld-back" data-ld-view="home">← 처음으로</button>');
        } else if (f.matches('[data-ld-prayer]')) {
          await api('prayer_add', { mt: p.mt, body: f.body.value });
          inboxView(p, kid.data, '<button type="button" class="ld-back" data-ld-view="home">← 처음으로</button>');
        }
      } catch (x) {
        if (x.message === 'auth' && f.matches('[data-ld-newform]')) { ls.del('jt'); kidJoin('code'); return; }
        show(x); if (btn) btn.disabled = false;
      }
    });
    root.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-ld-myday]')) { e.preventDefault(); e.target.click(); } });
    root.addEventListener('click', async (e) => {
      const t = e.target;
      const ps = t.closest('[data-ld-precsong]');
      if (ps) { precBox(root, Number(ps.dataset.ldPrecsong)); return; }
      const pse = t.closest('[data-ld-precsend]');
      if (pse) { precSend(root, pse); return; }
      const rw = t.closest('[data-ld-raceweek]');
      if (rw) { raceFill(Number(rw.dataset.ldRaceweek)); return; }
      const rp = t.closest('[data-ld-racepic]');
      if (rp) { racePics(rp.dataset.ldRacepic); return; }
      if (t.closest('[data-ld-raceimg-k]')) { raceShareKid(); return; }
      const jb = t.closest('[data-ld-jump]');
      if (jb) { const to = root.querySelector(jb.dataset.ldJump); if (to) to.scrollIntoView({ behavior: 'smooth', block: 'start' }); return; }
      const myd = t.closest('[data-ld-myday]');
      if (myd && kid.data) {
        // 내가 올린 사진 크게 보기 (◀ ▶ 로 다른 날도)
        const list = kid.data.entries.slice().sort((a, b) => a.day.localeCompare(b.day)).map((x) => ({ url: x.photo, label: `${md(x.day)} (${DOW[new Date(Date.parse(x.day)).getUTCDay()]}) 인증${x.method === 'manual' ? ' · 선생님이 넣어 줌' : ''}`, day: x.day }));
        photoViewer(list, Math.max(0, list.findIndex((x) => x.day === myd.dataset.ldMyday)));
        return;
      }
      const v = t.closest('[data-ld-view]');
      if (v) {
        // 화면을 바꿀 때 주소도 바꿔요 → 휴대폰 ← 뒤로 가기 = 바로 전 화면 (홈페이지 처음으로 가지 않게)
        const nv = v.dataset.ldView;
        const h = nv === 'home' ? '#challenge' : `#challenge/${nv}`;
        if (location.hash !== h) { location.hash = h; return; }
        kid.view = nv; if (nv === 'home') kidLoad(curProfile()); else kidDraw(); window.scrollTo(0, 0); return;
      }
      // 🎄 테이블매트 기도문: 원어민 음원 (한 줄 · 기도문 · 따라 하기+챈트) · 바로 인쇄
      const pl = t.closest('[data-ld-pline]') || t.closest('[data-ld-paud]');
      if (pl) {
        const name = pl.dataset.ldPline ? `line-${pl.dataset.ldPline}` : pl.dataset.ldPaud;
        const a = window.__yemPrayAud || (window.__yemPrayAud = new Audio());
        const same = a.dataset.name === name && !a.paused;
        root.querySelectorAll('.ld-adv-pl.on, [data-ld-paud].on').forEach((x) => x.classList.remove('on'));
        if (same) { a.pause(); return; }
        a.src = `assets/xmas/audio/${name}.mp3`; a.dataset.name = name; a.currentTime = 0;
        a.play().catch(() => {});
        pl.classList.add('on');
        a.onended = () => pl.classList.remove('on');
        return;
      }
      if (t.closest('.ld-adv-video video') && window.__yemPrayAud) window.__yemPrayAud.pause();
      const pr = t.closest('[data-ld-print]');
      if (pr) {
        const url = pr.dataset.ldPrint;
        if (/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)) { window.open(url, '_blank'); return; } // 휴대폰: PDF를 열어 공유 → 인쇄
        let f = document.getElementById('ld-print-frame');
        if (f) f.remove();
        f = document.createElement('iframe'); f.id = 'ld-print-frame'; f.style.cssText = 'position:fixed;right:0;bottom:0;width:1px;height:1px;border:0;opacity:0';
        f.onload = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (x) { window.open(url, '_blank'); } };
        f.src = url; document.body.appendChild(f);
        return;
      }
      const sy = t.closest('[data-ld-say]');
      if (sy) { if (window.TTS && TTS.speak) TTS.speak(sy.dataset.ldSay); return; }
      const zm = t.closest('[data-ld-zoom]');
      if (zm) { modal(`<img src="${esc(zm.getAttribute('src'))}" alt="${esc(zm.alt || '')}" style="width:100%;height:auto;border-radius:12px">`).classList.add('wide'); return; }
      const dp = t.closest('[data-ld-dept]');
      if (dp) { kid.joinDept = dp.dataset.ldDept; kidJoin('names', dp.dataset.ldDept); return; }
      if (t.closest('[data-ld-new]')) { kidJoin('new', kid.joinDept || ''); return; }
      if (t.closest('[data-ld-dept-back]')) { kidJoin('dept'); return; }
      if (t.closest('[data-ld-back]') || t.closest('[data-ld-retry]')) { renderKid(); return; }
      if (t.closest('[data-ld-bdskip]')) { ls.set('bdask:' + kid.data.me.id, true); kidDraw(); return; }
      const bd = t.closest('[data-ld-badge]');
      if (bd) { badgeInfo(bd.dataset.ldBadge); return; }
      const pk = t.closest('[data-ld-pick]');
      if (pk) {
        pickConfirm(pk);
        return;
      }
      if (t.closest('[data-ld-family]')) { familyModal(); return; }
      const sw = t.closest('[data-ld-switch]');
      if (sw) { ls.set('cur', sw.dataset.ldSwitch); linkStudent(curProfile(), true); kid.view = 'home'; kid.switched = true; renderKid(); return; }
      if (t.closest('[data-ld-add]')) { kidJoin(ls.get('jt', null) ? 'dept' : 'code'); return; }
      if (t.closest('[data-ld-me-menu]')) { meMenu(); return; }
      if (t.closest('[data-ld-pinmake]')) { pinModal(); return; }
      if (t.closest('[data-ld-pinskip]')) { ls.set('pinask:' + kid.data.me.id, true); kidDraw(); return; }
      if (t.closest('[data-ld-save]')) {
        const cv = root.querySelector('[data-ld-cert]');
        const a = document.createElement('a');
        a.download = 'YEM_챌린지_수료증.png';
        a.href = cv.toDataURL('image/png');
        a.click();
      }
    });
    root.addEventListener('change', (e) => {
      const inp = e.target.closest('[data-ld-photo]');
      if (inp && inp.files && inp.files[0]) onKidUpload(inp.files[0]);
    });
    new MutationObserver(() => {
      const cv = root.querySelector('[data-ld-cert]:not([data-drawn])');
      if (cv && kid.data) { cv.dataset.drawn = '1'; drawCert(cv, kid.data); }
    }).observe(root, { childList: true, subtree: true });
  }

  /* =====================================================================
     관리자 화면 (#admin)
     ===================================================================== */
  const adm = { root: null, data: null, tab: 'home', dept: '전체', staff: null, extra: {}, idle: 0 };
  const at = () => ss.get('at');
  const nm = (m) => `${esc(m.name_ko)}${m.name_en ? ` <small>${esc(m.name_en)}</small>` : ''}${m.dept ? ` <em class="ld-tag">${esc(m.dept)}${m.char_name ? ` · ${esc(m.char_name)}` : ''}</em>` : ''}`;
  const nmPlain = (m) => `${m.name_ko}${m.name_en ? ' ' + m.name_en : ''}`;
  function touchIdle() {
    clearTimeout(adm.idle);
    adm.idle = setTimeout(() => { if (at()) { ss.del('at'); if (location.hash.startsWith('#admin')) { adminGate(); alert('오래 쓰지 않아서 관리자 화면을 잠갔어요 🔒'); } } }, IDLE_MIN * 60e3);
  }
  // 👤 지금 쓰는 사람: 관리자 열쇠를 여럿이 함께 써도 사진 · 체크 · 편지에 진짜 이름이 남아요 (이 기기에 기억)
  function byName() { return adm.data ? ls.get('byName:' + adm.data.name, '') : ''; }
  function byNameModal(first) {
    const D = adm.data;
    const cur = byName();
    const names = [...new Set([D.name, '슈퍼스타 윤희쌤', '조아라 집사님', ...ls.get('byNames', [])].filter(Boolean))];
    const el = modal(`<h3>👤 지금 누가 쓰고 있나요?</h3>
      <p class="ld-muted ld-small">${first ? '처음 한 번만 골라 주세요. ' : ''}사진을 넣거나 체크하면 <b>이 이름</b>으로 남아요. 이 휴대폰이 기억해요.</p>
      <div class="ld-names">${names.map((n) => `<button type="button" class="ld-name ${n === (cur || '') ? 'on' : ''}" data-bn="${esc(n)}"><b>${esc(n)}</b></button>`).join('')}</div>
      <form class="ld-form" data-bnf><input name="n" maxlength="20" placeholder="다른 이름 쓰기 (예: 김OO 선생님)" aria-label="이름"><button class="ld-big" type="submit">이 이름으로</button></form>`);
    const set = (n) => {
      n = String(n || '').trim().slice(0, 20);
      if (!n) return;
      ls.set('byName:' + D.name, n);
      if (![D.name, '슈퍼스타 윤희쌤', '조아라 집사님'].includes(n)) ls.set('byNames', [...new Set([n, ...ls.get('byNames', [])])].slice(0, 8));
      el.remove(); adminDraw();
    };
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-bn]'); if (b) set(b.dataset.bn); });
    el.querySelector('[data-bnf]').addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); set(e.target.n.value); });
  }
  const shellA = (inner) => { adm.root.innerHTML = `${banner('관리자<br><em>화면</em>', '🔒 리더 대표 · 임명 리더 · 목사님 · 운영진 전용')}<section class="ld-wrap">${inner}</section>`; };

  async function renderAdmin() {
    if (!at()) { adminGate(); return; }
    touchIdle();
    shellA('<div class="ld-card ld-center"><p class="ld-muted">불러오는 중…</p></div>');
    try { adm.data = await api('a_home', { at: at() }); adminDraw(); if (!byName() && adm.data.role === 'leader_admin') byNameModal(true); }
    catch (e) { if (e.message === 'auth') { ss.del('at'); adminGate(); } else shellA(`<p class="ld-err">${errText(e)}</p>`); }
  }
  async function adminGate() {
    shellA('<div class="ld-card ld-center"><p class="ld-muted">확인 중…</p></div>');
    let setup = false;
    try { setup = (await api('status')).setup; } catch (e) { /* 로그인 화면 */ }
    adm.root.querySelector('.ld-wrap').innerHTML = `${setup ? `
      <div class="ld-card">
        <h2>처음 설정하기 <small>딱 한 번만 해요</small></h2>
        <p class="ld-muted">리더 대표 비밀번호와 아이들이 넣을 <b>YEM 인증 코드</b>를 정해요.</p>
        <form class="ld-form col" data-ld-setup>
          <label>처음 설정 열쇠 (8자리)<input name="setup_key" autocomplete="off" required></label>
          <label>이름<input name="name" value="슈퍼스타 윤희쌤" required></label>
          <label>관리자 비밀번호 (6자 이상)<input name="password" type="password" autocomplete="new-password" minlength="6" required></label>
          <label>YEM 인증 코드 (아이들용, 4자 이상)<input name="code" autocomplete="off" minlength="4" required placeholder="예: YEM2026"></label>
          <button class="ld-big" type="submit">설정 완료</button>
        </form><p class="ld-err" hidden></p>
      </div>` : ''}
      <div class="ld-card ld-center">
        <h2>관리자 비밀번호 <small>Admin</small></h2>
        <p class="ld-muted">비밀번호를 넣어야 열려요. 창을 닫거나 ${IDLE_MIN}분 동안 안 쓰면 다시 잠겨요.</p>
        <form class="ld-form" data-ld-login>
          <input name="password" type="password" autocomplete="current-password" autocapitalize="none" autocorrect="off" placeholder="비밀번호 (대문자 · 소문자 상관없어요)" aria-label="비밀번호" required>
          <button class="ld-big" type="submit">열기</button>
        </form><p class="ld-err" hidden></p>
      </div>`;
  }

  /* 탭: 역할마다 보이는 것만 (서버도 똑같이 막아요) */
  function tabsFor(D) {
    const r = D.role, sc = D.scope || [];
    if (r === 'exec_staff') return [['share', '📢 운영진 방']];
    if (r === 'pastor') return [['home', '🏠 이번 주'], ['prayer', '🙏 기도 제목'], ['share', '📢 운영진 방']];
    if (r === 'leader') {
      const has = (k) => sc.includes(k);
      return [['home', '🏠 오늘 할 일'], ...(['members', 'challenge', 'attendance'].some(has) ? [['news', '📣 소식']] : []), ...(has('challenge') ? [['challenge', '📋 챌린지'], ['practice', '🎤 찬양 연습']] : []), ...(has('attendance') ? [['attend', '✅ 출석'], ['newcomer', '🙋 새신자']] : []),
        ...(has('members') ? [['members', '👥 명단']] : []), ...(has('journal') ? [['journal', '✏️ 감사 일기']] : []), ...(has('prayer') ? [['prayer', '🙏 기도 · 메시지']] : []), ['share', '📢 운영진 방'], ['set', '🔒 내 비밀번호']];
    }
    return [['home', '🏠 오늘 할 일'], ['news', '📣 소식'], ['challenge', '📋 챌린지'], ['practice', '🎤 찬양 연습'], ['attend', '✅ 출석'], ['newcomer', '🙋 새신자'], ['members', '👥 명단'], ['journal', '✏️ 감사 일기'], ['prayer', '🙏 기도 · 메시지'], ['share', '📢 운영진 방'], ['usage', '📊 사용 현황'], ['set', '⚙️ 설정']];
  }
  function adminDraw() {
    const D = adm.data;
    const tabs = tabsFor(D);
    if (!tabs.some((t) => t[0] === adm.tab)) adm.tab = tabs[0][0];
    const head = `<div class="ld-adm-top">
        ${D.role === 'pastor' ? '<img class="ld-adm-pic" src="assets/pastor/smile.webp" alt="">' : ''}<div><p class="ld-adm-hello"><span lang="en">Welcome back, ${esc(D.name)}! ✨</span> ${esc(D.name)}, 어서 오세요!</p><b>${esc(ROLE[D.role] || D.role)} 모드</b><small>${D.challenge ? `${esc(D.challenge.title)} · ${md(D.challenge.start)}~${md(D.challenge.end)}` : '진행 중인 챌린지 없음'}</small></div>
        <div class="ld-adm-act"><button type="button" class="ld-chip ld-byname" data-ld-byname title="지금 쓰는 사람 바꾸기">👤 ${esc(byName() || D.name)}</button><button type="button" class="ld-chip" data-ld-reload>↻</button><button type="button" class="ld-chip" data-ld-logout>🔒 잠그기</button></div>
      </div>
      <div class="ld-tabs">${tabs.map(([k, l]) => `<button type="button" class="ld-tab ${adm.tab === k ? 'on' : ''}" data-ld-tab="${k}">${l}</button>`).join('')}</div>`;
    adm.root.querySelector('.ld-wrap').innerHTML = `${head}<div data-ld-body></div>`;
    const body = adm.root.querySelector('[data-ld-body]');
    const fn = { home: tabHome, news: tabNews, challenge: tabChallenge, practice: tabPractice, attend: tabAttend2, newcomer: tabNewcomer, members: tabMembers, journal: tabJournal, prayer: tabPrayer, share: tabShare, usage: tabUsage, set: tabSet }[adm.tab];
    fn(body, D);
  }
  const shareBtn = (title, text) => `<button type="button" class="ld-chip share" data-ld-share data-title="${esc(title)}" data-body="${esc(text)}">📢 운영진 방에 공유</button>`;

  function tabHome(el, D) {
    // 🙋 아이가 '처음 왔어요'로 직접 이름을 쓴 친구 수 (최근 2주)
    setTimeout(async () => {
      const b = el.querySelector('[data-ld-selfn]');
      if (!b) return;
      try {
        const r = await nc('nc_list');
        const lim = new Date(Date.now() - 14 * 864e5 + 9 * 3600e3).toISOString().slice(0, 10);
        b.textContent = r.list.filter((m) => m.self && m.first >= lim).length;
      } catch (e) { b.textContent = '-'; }
    }, 0);
    if (D.role === 'pastor') {
      el.innerHTML = `
        ${alertCard(D)}
        <div class="ld-tiles"><div><b>${D.attendance.count}</b><small>${md(D.attendance.sunday)} 출석</small></div><div><b>${D.counts.joined}</b><small>챌린지 참여</small></div><div><b>${D.counts.certs}</b><small>수료증</small></div><div><b>${D.pending.prayers}</b><small>새 기도 제목</small></div></div>
        <div class="ld-card"><h3>📌 진행 중인 프로젝트</h3><p>${D.challenge ? `${esc(D.challenge.title)} (${md(D.challenge.start)}~${md(D.challenge.end)})` : '지금은 없어요'}</p>
          <p class="ld-muted ld-small">다음 프로젝트: 대림절 스토리북 · 크리스마스 준비</p></div>
        <div class="ld-card"><h3>🏅 수료증 받을 아이</h3><ul class="ld-list">${(D.certs || []).map((m) => `<li>${nm(m)}${m.awarded ? ' <em>수여 완료</em>' : ''}</li>`).join('') || '<li class="ld-muted">아직 없어요</li>'}</ul>
          ${shareBtn('수료증 받을 아이 명단', (D.certs || []).map(nmPlain).join('\n') || '아직 없어요')}</div>`;
      return;
    }
    const gm = D.groupMessage;
    setTimeout(() => { newsCard(el, D).then(() => pinHelpCard(el, D)); }, 0);
    el.innerHTML = `
      ${gm ? `<div class="ld-card ld-todo"><h3>📋 오늘 단톡방 메시지 <small>${gm.ready ? '매일 아침 9시에 준비돼요' : '아침 9시에 준비돼요 (미리 보기)'}${gm.copied ? ' · 오늘 복사함 ✅' : ''}</small></h3>
        <textarea data-ld-gm rows="5">${esc(gm.body)}</textarea>
        <div class="ld-row"><button type="button" class="ld-big" data-ld-gm-copy>📋 복사하기</button><button type="button" class="ld-chip" data-ld-gm-save>고친 문구 저장</button></div>
        <p class="ld-muted ld-small">카톡 단톡방에 붙여넣어 보내 주세요. (카톡 자동 발송은 안 돼요)</p></div>` : ''}
      ${alertCard(D)}
      ${D.birthdays ? `<div class="ld-card ld-todo"><h3>🎂 이번 주 생일</h3>${D.birthdays.length ? `<p>이번 주는 <b>${D.birthdays.map((m) => esc(m.char_name || m.name_ko)).join(', ')}</b>의 생일이에요. 모두 함께 축하해 주세요!</p><ul class="ld-list">${D.birthdays.map((m) => `<li>${nm(m)} <em>${md(m.birth_date)}</em></li>`).join('')}</ul>` : '<p class="ld-muted">이번 주 생일인 사람이 없어요.</p>'}</div>` : ''}
      ${raceCard(D)}
      <div class="ld-card ld-todo"><h3>📸 이번 주 인증한 리더 · ${D.stickerWeek ? D.stickerWeek.length : 0}명 <small>5번이면 예수님 스티커 + 수료증</small></h3>
        <ul class="ld-list">${(D.stickerWeek || []).sort((a, b) => b.n - a.n).map((m) => `<li>${nm(m)} <em>${m.n}번${m.n >= 5 ? ' · ⭐ 예수님 스티커' : ''}</em></li>`).join('') || '<li class="ld-muted">아직 없어요</li>'}</ul></div>
      ${D.absent ? `<div class="ld-card ld-todo"><h3>💛 결석 알림 · 2주 연속</h3>${D.absent.length ? `<p class="ld-muted ld-small">보고 싶다고 연락해 주세요.</p><ul class="ld-list">${D.absent.map((m) => `<li>${nm(m)}</li>`).join('')}</ul>` : '<p class="ld-muted">없어요. 출석 체크가 쌓이면 여기에 떠요.</p>'}</div>` : ''}
      ${D.pending ? `<div class="ld-tiles">
        ${D.pending.journals != null ? `<button type="button" data-ld-tab="journal"><b>${D.pending.journals}</b><small>✏️ 피드백 기다리는 일기</small></button>` : ''}
        ${D.pending.prayers != null ? `<button type="button" data-ld-tab="prayer"><b>${D.pending.prayers}</b><small>🙏 새 기도 제목</small></button>` : ''}
        ${D.pending.newcomers != null ? `<button type="button" data-ld-tab="newcomer"><b data-ld-selfn>…</b><small>🙋 직접 이름 쓴 친구 · 2주</small></button>` : ''}
        ${tabsFor(D).some((t) => t[0] === 'attend') ? `<button type="button" data-ld-tab="attend"><b>${D.attendance.count}</b><small>✅ ${md(D.attendance.sunday)} 출석</small></button>` : ''}</div>` : ''}
      ${D.code_set === false ? '<p class="ld-err">⚠️ YEM 인증 코드가 아직 없어요. ⚙️ 설정에서 정해 주세요.</p>' : ''}`;
  }
  function alertCard(D) {
    if (!D.alert) return '';
    if (D.alert.week) {
      const t2 = `${D.alert.week}주차 5번 이상 인증 — 주일 수료증을 준비해 주세요\n${D.alert.list.map((m) => `${nmPlain(m)} (${m.n}번)`).join('\n')}`;
      return D.alert.on ? `<div class="ld-alert"><b>🎓 ${D.alert.week}주차 수료증을 준비해 주세요!</b><p>이번 주 5번 이상 인증한 사람 <b>${D.alert.list.length}명</b> · 🏆 시상식 명단은 📋 챌린지 탭에 있어요</p>
        <ul>${D.alert.list.map((m) => `<li>${nm(m)} <em>${m.n}번</em></li>`).join('') || '<li>아직 없어요</li>'}</ul>${shareBtn('주일 수료증 준비 명단', t2)}</div>`
        : `<div class="ld-alert soft"><b>🎄 ${D.alert.week}주차 진행 중</b> · 이번 주 5번 이상 ${D.alert.list.length}명. ${md(D.alert.fri)}(금) 낮 12시부터 수료증 명단이 크게 떠요.</div>`;
    }
    const txt = `5일 이상 인증한 아이들 — 주일 수료증을 준비해 주세요\n${D.alert.list.map((m) => `${nmPlain(m)} (${m.n}일)`).join('\n')}`;
    return D.alert.on ? `<div class="ld-alert"><b>🎓 주일 수료증을 준비해 주세요!</b><p>5일 이상 인증한 사람 <b>${D.alert.list.length}명</b> (금요일 낮 12시 알림)</p>
        <ul>${D.alert.list.map((m) => `<li>${nm(m)} <em>${m.n}일</em></li>`).join('') || '<li>아직 없어요</li>'}</ul>${shareBtn('주일 수료증 준비 명단', txt)}</div>`
      : `<div class="ld-alert soft"><b>🎓 ${md(D.alert.fri)}(금) 낮 12시</b>부터 “5일 이상 인증한 사람” 명단이 크게 떠요. 지금 ${D.alert.list.length}명.</div>`;
  }

  // 주간 챌린지: 관리자가 보고 있는 주 (기본 = 이번 주)
  function admWeek(D) {
    const ch = D.challenge;
    if (!ch || !ch.weekly || !D.weeks) return null;
    const cur = D.weeks.findIndex((x) => x.now);
    const k = adm.extra.week != null && D.weeks[adm.extra.week] ? adm.extra.week : Math.max(0, cur);
    return { k, w: D.weeks[k], goal: ch.goal || 5, days: dayList(ch).slice(k * 7, k * 7 + 7) };
  }
  function ceremonyCard(D, manual) {
    const A = admWeek(D);
    if (!A) return '';
    const th = ADV[A.k % ADV.length];
    const list = A.w.list;
    const txt = `🏆 ${A.w.no}주차 시상식 (${md(A.w.start)}~${md(A.w.end)})\n🎁 스티커팩 Vol.${th.vol} (1번 이상): ${list.map((m) => `${nmPlain(m)} ${m.n}번`).join(', ') || '없음'}\n🎓 수료증 (${A.goal}번 이상): ${list.filter((m) => m.cert).map(nmPlain).join(', ') || '없음'}`;
    return `<div class="ld-card ld-ceremony" style="--c:${th.col}"><h3>🏆 ${A.w.no}주차 주일 시상식 <small>${md(A.w.start)}~${md(A.w.end)} · 스티커팩 Vol.${th.vol} ${esc(th.ko)}</small></h3>
      <div class="ld-seg">${D.weeks.map((x, i) => `<button type="button" class="ld-chip ${i === A.k ? 'on' : ''}" data-ld-week="${i}">${x.no}주차${x.now ? ' (이번 주)' : ''}</button>`).join('')}</div>
      <button type="button" class="ld-big ld-wph-btn" data-ld-wphotos>📷 ${A.w.no}주차 사진만 모아 보기 <small>${md(A.w.start)}~${md(A.w.end)}</small></button>
      <div class="ld-tiles"><div><b>${list.length}</b><small>🎁 스티커팩 받을 아이</small></div><div><b>${list.filter((m) => m.cert).length}</b><small>🎓 수료증 받을 아이</small></div></div>
      <ul class="ld-list ld-cer-list">${list.map((m) => `<li><span>${nm(m)} <em>${m.n}번</em>${m.cert ? ' 🎓' : ''}</span>
        ${manual ? `<span class="ld-cer-chk"><label class="ld-check"><input type="checkbox" data-ld-waward="${m.id}" data-kind="sticker" data-week="${A.w.no}" ${m.sticker ? 'checked' : ''}> 🎁 스티커 줌</label>
        ${m.cert ? `<label class="ld-check"><input type="checkbox" data-ld-waward="${m.id}" data-kind="cert" data-week="${A.w.no}" ${m.certGiven ? 'checked' : ''}> 🎓 수료증 줌</label>` : ''}</span>` : ''}</li>`).join('') || '<li class="ld-muted">아직 인증한 아이가 없어요.</li>'}</ul>
      ${shareBtn(`${A.w.no}주차 시상식 명단`, txt)}
      ${surpriseList(D)}</div>`;
  }
  function surpriseList(D) {
    const all = {};
    D.weeks.forEach((x) => x.list.forEach((m) => { const r = all[m.id] || (all[m.id] = { m, c: 0, ws: [] }); if (m.cert) { r.c++; r.ws.push(x.no); } }));
    const rows = Object.values(all).filter((r) => r.c > 0).sort((a, b) => b.c - a.c);
    if (!rows.length) return '';
    const n = D.weeks.length;
    return `<div class="ld-surprise"><b>🎉 ${n}주 연속 수료증 → 서프라이즈 선물</b>
      <ul class="ld-list">${rows.map((r) => `<li>${nm(r.m)} <em>수료증 ${r.c}/${n}주${r.c >= n ? ' · 🎉 서프라이즈!' : ''}</em></li>`).join('')}</ul></div>`;
  }
  function tabChallenge(el, D) {
    const ch = D.challenge;
    if (!ch || !D.members) { el.innerHTML = '<div class="ld-card"><p class="ld-muted">진행 중인 챌린지가 없어요.</p></div>' + pastAdmin(D) + (D.role === 'leader_admin' ? challengeForm() : ''); return; }
    const A = admWeek(D);
    const days = A ? A.days : dayList(ch);
    const inW = (m) => (A ? m.days.filter((x) => days.some((d) => d.iso === x.day)) : m.days);
    const q = (adm.extra.q || '').trim().toLowerCase();
    const rows = D.members.filter((m) => (adm.dept === '전체' || m.dept === adm.dept) && (!q || `${m.name_ko} ${m.name_en || ''}`.toLowerCase().includes(q)));
    const manual = D.role === 'leader_admin' || (D.scope || []).includes('manual');
    el.innerHTML = `${ceremonyCard(D, manual)}
      <div class="ld-tiles"><div><b>${D.counts.members}</b><small>전체 명단</small></div><div><b>${D.counts.joined}</b><small>참여한 사람</small></div><div><b>${D.counts.stickerWeek}</b><small>이번 주 스티커</small></div><div><b>${D.counts.certs}</b><small>수료증</small></div></div>
      ${manual ? `<div class="ld-card ld-bulk-card"><div><b>📥 카톡으로 받은 사진 넣기</b>
          <p class="ld-muted ld-small">여러 장을 한 번에 고르고, 사진마다 <b>이름</b>과 <b>날짜</b>만 골라 주면 끝이에요. 한 장씩 넣을 때는 아래 표에서 <b>아이 이름</b>을 눌러요.</p></div>
          <label class="ld-big ld-bulk-btn">📂 사진 여러 장 고르기<input type="file" accept="image/*" multiple data-ld-bulk hidden></label></div>` : ''}
      <div class="ld-seg">${['전체', ...DEPTS.map((d) => d[0])].map((d) => `<button type="button" class="ld-chip ${adm.dept === d ? 'on' : ''}" data-ld-fdept="${d}">${d}</button>`).join('')}</div>
      <input class="ld-search" type="search" placeholder="🔎 이름 찾기 (한글 · 영어)" value="${esc(adm.extra.q || '')}" data-ld-q aria-label="이름 찾기">
      <div class="ld-tbl-wrap"><table class="ld-tbl"><thead><tr><th>이름</th>${days.map((d) => `<th class="${d.iso === D.today ? 'now' : ''}">${DOW[d.dow]}<small>${d.m}/${d.d}</small></th>`).join('')}<th>합계</th></tr></thead>
      <tbody>${rows.map((m) => {
        const by = Object.fromEntries(m.days.map((x) => [x.day, x]));
        return `<tr><td class="ld-tn"><button type="button" class="ld-kidbtn" data-ld-kid="${m.id}">${esc(m.name_ko)}${m.name_en ? ` <small>${esc(m.name_en)}</small>` : ''}<em>${esc(m.dept)}</em></button></td>${days.map((d) => {
          const x = by[d.iso];
          return `<td><button type="button" class="ld-cell ${x ? (x.method === 'manual' ? 'man' : 'ok') : ''}" data-ld-cell="${m.id}" data-day="${d.iso}" aria-label="${esc(m.name_ko)} ${d.m}/${d.d}">${x ? (x.photo ? '📷' : '✅') : ''}</button></td>`;
        }).join('')}${A ? `<td class="ld-sum ${inW(m).length >= A.goal ? 'full' : inW(m).length ? 'five' : ''}">${inW(m).length}${inW(m).length >= A.goal ? ' 🎓' : ''}</td>` : `<td class="ld-sum ${m.days.length >= ch.days ? 'full' : m.days.length >= 5 ? 'five' : ''}">${m.days.length}${m.cert ? ' 🏅' : ''}</td>`}</tr>`;
      }).join('')}</tbody></table></div>
      <p class="ld-muted ld-small">📷 사진 있음 · ✅ 사진 없이 인증 · 노란 칸 = 선생님이 넣은 기록. ${manual ? '빈칸을 누르면 수동 인증, 채운 칸을 누르면 사진 보기 · 지우기.' : '칸을 누르면 사진을 볼 수 있어요.'}</p>
      ${manual ? `<details class="ld-card"><summary><b>➕ 한 장씩 넣기 (이름 · 날짜 고르기)</b> <small class="ld-muted">눌러서 열기</small></summary>
        <form class="ld-form col" data-ld-add-form>
          <label>이름<select name="member_id" required><option value="">이름 고르기</option>${DEPTS.map(([d]) => `<optgroup label="${d}">${D.members.filter((m) => m.dept === d).map((m) => `<option value="${m.id}">${esc(nmPlain(m))}</option>`).join('')}</optgroup>`).join('')}</select></label>
          <label>날짜<select name="day" required>${days.map((d) => `<option value="${d.iso}" ${d.iso === D.today ? 'selected' : ''}>${A ? `${A.w.no}주차` : `DAY ${d.i + 1}`} · ${d.m}/${d.d} (${DOW[d.dow]})</option>`).join('')}</select></label>
          <label>사진 (없으면 비워 두세요)<input type="file" name="photo" accept="image/*"></label>
          <button class="ld-big" type="submit">인증 추가하기</button>
        </form><p class="ld-ok" hidden></p><p class="ld-err" hidden></p></details>
      ${A ? '' : `<div class="ld-card"><h3>🏅 수료증 · 실물 수여 체크</h3>
        <ul class="ld-list">${D.members.filter((m) => m.cert).map((m) => `<li>${nm(m)} <label class="ld-check"><input type="checkbox" data-ld-award="${m.id}" ${m.cert.awarded ? 'checked' : ''}> 실물 수여 완료</label></li>`).join('') || `<li class="ld-muted">아직 ${ch.days}일을 채운 사람이 없어요.</li>`}</ul></div>`}` : ''}
      ${pastAdmin(D)}
      ${D.role === 'leader_admin' ? challengeForm() : ''}`;
  }
  // 끝난 챌린지: 접어 두고, 아이마다 몇 번 중 몇 번 · 받은 선물
  function pastAdmin(D) {
    const ps = D.past || [];
    if (!ps.length) return '';
    return ps.map((c) => {
      const txt = `${c.title} (${md(c.start)}~${md(c.end)}) 결과\n${c.list.map((m) => `${nmPlain(m)} ${c.days}번 중 ${m.n}번`).join('\n')}\n받은 선물: ${c.prize || ''}`;
      return `<details class="ld-card ld-past-adm"><summary><b>📁 끝난 미션 · ${esc(c.title)}</b> <small>${md(c.start)}~${md(c.end)} · ${c.list.length}명 참여 · 눌러서 열기</small></summary>
        <p class="ld-small">🎁 인증 상품: ${esc(c.prize || '-')}</p>
        ${c.video ? `<div class="ld-past-video"><b>🎬 시상식 영상</b><video controls playsinline preload="none" src="${esc(c.video)}"></video></div>` : ''}
        <ul class="ld-list">${c.list.map((m) => `<li>${nm(m)} <em>${c.days}번 중 ${m.n}번</em>${m.cert ? ' 🎓 수료증' : ''} <small class="ld-muted">${m.days.map(md).join(' · ')}</small></li>`).join('')}</ul>
        ${shareBtn(`${c.title} 결과`, txt)}</details>`;
    }).join('');
  }
  function challengeForm() {
    return `<details class="ld-card"><summary><b>🆕 새 챌린지 만들기</b></summary>
      <form class="ld-form col" data-ld-ch-form>
        <label>챌린지 이름<input name="title" required placeholder="예: 대림절 말씀 챌린지"></label>
        <label>영어 이름<input name="title_en" placeholder="Advent Verse Challenge"></label>
        <label>시작일<input name="start" type="date" required></label>
        <label>총 일수<input name="days" type="number" min="1" max="60" value="7"></label>
        <label>요일별 문구 (한 줄에 하루: 영어 | 한국어 | 기도 한 줄)<textarea name="texts" rows="7" placeholder="God is good! | 하나님은 좋으신 분이에요 | 하나님이 좋으신 분임을 고백해요"></textarea></label>
        <button class="ld-big" type="submit">만들기</button>
      </form><p class="ld-muted ld-small">요일별 문구는 아이 화면과 매일 아침 단톡방 메시지에 쓰여요.</p></details>`;
  }

  async function tabAttend(el, D) {
    const sun = adm.extra.attDay || D.attendance.sunday;
    el.innerHTML = '<div class="ld-card"><p class="ld-muted">불러오는 중…</p></div>';
    let r;
    try { r = await api('a_attend_list', { at: at(), day: sun }); } catch (e) { el.innerHTML = `<p class="ld-err">${errText(e)}</p>`; return; }
    const sundays = Array.from({ length: 8 }, (_, i) => new Date(Date.parse(D.attendance.sunday) - i * 7 * 864e5).toISOString().slice(0, 10));
    const groups = DEPTS.map(([d]) => [d, r.list.filter((m) => m.dept === d)]);
    el.innerHTML = `<div class="ld-card"><h3>✅ 주일 출석 체크 <small>이름을 누르면 체크돼요 · ${r.list.filter((m) => m.on).length}명</small></h3>
      <div class="ld-seg">${sundays.map((s) => `<button type="button" class="ld-chip ${s === r.day ? 'on' : ''}" data-ld-attday="${s}">${md(s)}</button>`).join('')}</div>
      ${groups.map(([d, ms]) => (ms.length ? `<h4 class="ld-sub">${d}</h4><div class="ld-names att">${ms.map((m) => `<button type="button" class="ld-name ${m.on ? 'on' : ''}" data-ld-att="${m.id}" data-day="${r.day}"><b>${esc(m.name_ko)}</b>${m.name_en ? `<small>${esc(m.name_en)}</small>` : ''}</button>`).join('')}</div>` : '')).join('')}
      ${shareBtn(`${md(r.day)} 출석 요약`, `${md(r.day)} 주일 출석 ${r.list.filter((m) => m.on).length}명\n${DEPTS.map(([d]) => `${d} ${r.list.filter((m) => m.on && m.dept === d).length}명`).join(' · ')}`)}
      </div>
      ${D.role === 'leader_admin' ? '<div class="ld-card" data-ld-stats><p class="ld-muted">월별 통계 불러오는 중…</p></div>' : ''}`;
    if (D.role === 'leader_admin') {
      api('a_stats', { at: at(), month: r.day.slice(0, 7) }).then((s) => {
        const box = el.querySelector('[data-ld-stats]');
        if (box) box.innerHTML = `<h3>📊 ${Number(s.month.slice(5))}월 통계</h3>
          <div class="ld-tiles"><div><b>${s.people}</b><small>예배 온 사람</small></div><div><b>${s.newcomers}</b><small>새신자</small></div><div><b>${s.badges}</b><small>받은 배지</small></div><div><b>${s.certs}</b><small>수료증</small></div></div>
          <ul class="ld-list">${Object.entries(s.sundays).sort().map(([d, n]) => `<li>${md(d)} 주일 <em>${n}명</em></li>`).join('') || '<li class="ld-muted">아직 출석 기록이 없어요</li>'}</ul>`;
      }).catch(() => {});
    }
  }

  async function tabMembers(el) {
    el.innerHTML = '<div class="ld-card"><p class="ld-muted">불러오는 중…</p></div>';
    let r;
    try { r = await api('a_members', { at: at() }); } catch (e) { el.innerHTML = `<p class="ld-err">${errText(e)}</p>`; return; }
    adm.extra.members = r.list;
    const pend = r.list.filter((m) => !m.approved);
    const missing = r.list.filter((m) => m.active && (!m.name_en || (m.dept !== '성인부' && !m.birth_date)));
    const dup = r.list.filter((m, i, a) => a.findIndex((x) => x.name_ko === m.name_ko) !== i);
    el.innerHTML = `
      ${pend.length ? `<div class="ld-card ld-todo"><h3>🙋 새신자 승인 · ${pend.length}명</h3><ul class="ld-list">${pend.map((m) => `<li>${nm(m)} <button type="button" class="ld-chip" data-ld-approve="${m.id}">승인</button> <button type="button" class="ld-chip" data-ld-edit="${m.id}">보기</button></li>`).join('')}</ul></div>` : ''}
      <div class="ld-card"><h3>👥 명단 · ${r.list.filter((m) => m.active).length}명 <small>이름을 누르면 고치기 · 배지 · 칭찬 편지</small></h3>
        <div class="ld-row"><button type="button" class="ld-chip" data-ld-edit="">＋ 새 사람 추가</button><button type="button" class="ld-chip" data-ld-pairopen>🤝 새 친구 짝꿍 정하기</button><button type="button" class="ld-chip" data-ld-pinlist>🔒 비밀번호 한눈에</button></div>
        ${DEPTS.map(([d]) => { const ms = r.list.filter((m) => m.dept === d && m.approved); return ms.length ? `<h4 class="ld-sub">${d} · ${ms.filter((m) => m.active).length}</h4><div class="ld-names">${ms.map((m) => `<button type="button" class="ld-name ${m.active ? '' : 'off'}" data-ld-edit="${m.id}"><b>${esc(m.name_ko)}</b><small>${esc(m.name_en || '')}${m.age ? ` · ${m.age}살` : ''}</small><span class="ld-mini">${m.badges.length ? `🏅${m.badges.length}` : ''}${m.photo_consent ? ' 📷' : ''}${m.birth_date ? ' 🎂' : ''}</span></button>`).join('')}</div>` : ''; }).join('')}
      </div>
      ${missing.length || dup.length ? `<div class="ld-card"><h3>🔎 확인해 주세요</h3>
        ${dup.length ? `<p><b>같은 이름</b>: ${dup.map((m) => esc(m.name_ko)).join(', ')}</p>` : ''}
        <p class="ld-muted ld-small">빈칸이 있는 사람 (영어 이름 또는 생년월일)</p><p>${missing.map((m) => `<button type="button" class="ld-chip" data-ld-edit="${m.id}">${esc(m.name_ko)}${m.name_en ? '' : ' · 영어 이름'}${m.dept !== '성인부' && !m.birth_date ? ' · 생일' : ''}</button>`).join(' ')}</p></div>` : ''}`;
  }
  function memberModal(id) {
    const m = (adm.extra.members || []).find((x) => x.id === id) || { active: true, approved: true };
    const el = modal(`<h3>${id ? esc(m.name_ko) : '새 사람 추가'}</h3>
      <form class="ld-form col" data-ld-mform>
        <label>한글 이름<input name="name_ko" value="${esc(m.name_ko || '')}" required></label>
        <label>영어 이름<input name="name_en" value="${esc(m.name_en || '')}"></label>
        <label>생년월일<input name="birth_date" type="date" value="${esc(m.birth_date || '')}"></label>
        <label>또는 한국 나이 (생년월일이 없을 때, 어른은 비워 두기)<input name="age" type="number" min="1" max="99" value="${m.birth_date ? '' : esc(m.age || '')}"></label>
        <label class="ld-check2"><input type="checkbox" name="photo_consent" ${m.photo_consent ? 'checked' : ''}> 부모님 사진 · AI 캐릭터 동의</label>
        <label class="ld-check2"><input type="checkbox" name="active" ${m.active !== false ? 'checked' : ''}> 활성 (끄면 명단에서 숨겨요)</label>
        <button class="ld-big" type="submit">저장</button>
      </form>
      ${id ? `<hr><h4>💛 칭찬 편지 보내기</h4><form class="ld-form col" data-ld-praise><textarea name="text" rows="2" required placeholder="오늘 의자 정리를 도와줘서 고마워요!"></textarea><button class="ld-chip" type="submit">보내기</button></form>
      <h4>🏅 배지 주기</h4><div class="ld-row"><button type="button" class="ld-chip" data-ld-give="serve">🤲 섬김 배지</button><button type="button" class="ld-chip" data-ld-give="welcome">🤝 환영 배지</button></div>
      <p class="ld-muted ld-small">받은 배지: ${(m.badges || []).join(', ') || '없음'} · 찬양 완주 ${m.songs || 0}곡</p>
      <h4>🔒 아이 비밀번호</h4><div class="ld-row" data-ld-pinbox="${id}"><button type="button" class="ld-chip" data-ld-pinshow>비밀번호 보기</button><button type="button" class="ld-chip" data-ld-pinnew>새로 정해 주기</button><button type="button" class="ld-chip danger" data-ld-pinclear>없애기</button></div>` : ''}<p class="ld-err" hidden></p>`);
    bindPinBox(el);
    el.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const err = el.querySelector('.ld-err');
      try {
        if (f.matches('[data-ld-mform]')) {
          await api('a_member_save', { at: at(), id: id || undefined, name_ko: f.name_ko.value, name_en: f.name_en.value, birth_date: f.birth_date.value, age: f.age.value, photo_consent: f.photo_consent.checked, active: f.active.checked, approved: true });
          el.remove(); tabMembers(adm.root.querySelector('[data-ld-body]'));
        } else if (f.matches('[data-ld-praise]')) {
          await api('a_message', { at: at(), member_id: id, text: f.text.value }); f.reset(); alert('칭찬 편지를 보냈어요 💛');
        }
      } catch (x) { err.hidden = false; err.innerHTML = errText(x); }
    });
    el.addEventListener('click', async (e) => {
      const g = e.target.closest('[data-ld-give]');
      if (!g) return;
      const reason = prompt('어떤 일로 주나요? (예: 의자 정리)', '') || '';
      try { await api('a_badge', { at: at(), member_id: id, badge: g.dataset.ldGive, reason }); alert('배지를 줬어요 🏅'); } catch (x) { alert(errText(x)); }
    });
  }
  function pairModal() {
    const ms = (adm.extra.members || []).filter((m) => m.active);
    const opts = ms.map((m) => `<option value="${m.id}">${esc(nmPlain(m))} · ${esc(m.dept)}</option>`).join('');
    const el = modal(`<h3>🤝 새 친구 짝꿍</h3><form class="ld-form col" data-ld-pair><label>새 친구<select name="a" required><option value="">고르기</option>${opts}</select></label><label>짝꿍 리더<select name="b" required><option value="">고르기</option>${opts}</select></label><button class="ld-big" type="submit">짝꿍 정하기 (둘 다 환영 배지)</button></form>`);
    el.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await api('a_pair', { at: at(), newcomer_id: e.target.a.value, buddy_id: e.target.b.value }); el.remove(); alert('짝꿍을 정하고 둘 다 환영 배지를 줬어요 🤝'); } catch (x) { alert(errText(x)); }
    });
  }

  /* 감사 일기 피드백 초안 (템플릿 · AI 없이) */
  const VERSES = ['“Give thanks to the LORD, for he is good.” (Psalm 107:1)', '“Give thanks in all circumstances.” (1 Thessalonians 5:18)', '“This is the day the LORD has made; let us rejoice and be glad in it.” (Psalm 118:24)', '“Every good and perfect gift is from above.” (James 1:17)', '“The LORD is my shepherd, I lack nothing.” (Psalm 23:1)'];
  function draft(j) {
    const n = j.who.name_en || j.who.char_name || j.who.name_ko;
    const v = VERSES[Math.abs([...j.id].reduce((s, c) => s + c.charCodeAt(0), 0)) % VERSES.length];
    const mid = j.lang === 'ko'
      ? '영어로는 이렇게 말해 볼 수 있어요:\n"I\'m thankful for ________."'
      : 'Great English! 이렇게도 말할 수 있어요:\n"________"';
    return `${n}, 오늘도 감사한 마음을 찾아냈네요! 정말 멋져요 🙌 하나님이 기뻐하세요.\n${mid}\n📖 ${v}\n다음 감사 일기도 기대할게요! 💛 — 윤희쌤`;
  }
  async function tabJournal(el) {
    el.innerHTML = '<div class="ld-card"><p class="ld-muted">불러오는 중…</p></div>';
    let r;
    try { r = await api('a_journals', { at: at(), all: !!adm.extra.jAll }); } catch (e) { el.innerHTML = `<p class="ld-err">${errText(e)}</p>`; return; }
    adm.extra.journals = r.list;
    el.innerHTML = `<div class="ld-card"><h3>✏️ ${adm.extra.jAll ? '모든 감사 일기' : '피드백 기다리는 일기'} · ${r.list.length}개</h3>
      <div class="ld-row"><button type="button" class="ld-chip ${adm.extra.jAll ? '' : 'on'}" data-ld-jall="0">기다리는 것</button><button type="button" class="ld-chip ${adm.extra.jAll ? 'on' : ''}" data-ld-jall="1">전체</button></div>
      <ul class="ld-jlist">${r.list.map((j) => `<li><em>${md(j.day)} · ${nm(j.who)} · ${j.lang === 'ko' ? '한국어' : '영어'}</em><p>${esc(j.body)}</p>${j.feedback ? `<div class="ld-fb"><b>보낸 답장 (${esc(j.feedback_by || '')})</b><p>${br(j.feedback)}</p></div>` : `<button type="button" class="ld-chip" data-ld-fb="${j.id}">💌 피드백 쓰기</button>`}</li>`).join('') || '<li class="ld-muted">기다리는 일기가 없어요.</li>'}</ul></div>`;
  }
  function feedbackModal(id) {
    const j = adm.extra.journals.find((x) => x.id === id);
    const el = modal(`<h3>💌 ${nm(j.who)} · ${md(j.day)}</h3><p class="ld-jbody">“${esc(j.body)}”</p>
      <p class="ld-muted ld-small">윤희쌤 말투 초안이에요. ______ 부분을 채우고 고쳐서 보내요.</p>
      <form class="ld-form col" data-ld-fbform><textarea name="text" rows="8" required>${esc(draft(j))}</textarea><button class="ld-big" type="submit">아이에게 보내기</button></form>`);
    el.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      if (/_{4,}/.test(e.target.text.value) && !confirm('______ 빈칸이 남아 있어요. 그대로 보낼까요?')) return;
      try { await api('a_feedback', { at: at(), id, text: e.target.text.value }); el.remove(); tabJournal(adm.root.querySelector('[data-ld-body]')); } catch (x) { alert(errText(x)); }
    });
  }

  /* 기도 답장 추천 3가지 (템플릿) */
  function replies(p) {
    const n = p.who.name_en || p.who.char_name || p.who.name_ko;
    const t = p.body;
    const sets = [
      [/아프|병|감기|다쳐|수술|건강|열이|sick|hurt|ill/i, [`${n}, 빨리 낫도록 선생님이 기도하고 있어요. 예수님이 꼭 안아 주실 거예요 💛`, `하나님은 우리를 고치시는 분이에요. 오늘도 ${n}을 위해 함께 기도할게요 🙏`, `아픈 몸과 마음을 예수님께 맡겨요. "The LORD is my strength." 힘내요!`]],
      [/시험|공부|학교|숙제|성적|대회|발표|test|exam|school/i, [`${n}, 지혜를 주시는 하나님께 함께 기도할게요. 최선을 다하면 충분해요 ✨`, `"If any of you lacks wisdom, you should ask God." 하나님이 도와주실 거예요!`, `떨리는 마음도 하나님이 아세요. 선생님이 응원하고 기도하고 있어요 🙏`]],
      [/엄마|아빠|가족|동생|언니|형|누나|오빠|할머니|할아버지|family|mom|dad/i, [`${n}의 가족을 위해 선생님도 이름을 불러 기도할게요 💛`, `가족을 사랑하는 ${n}의 마음이 참 예뻐요. 하나님이 우리 가족을 지켜 주세요 🙏`, `"As for me and my household, we will serve the LORD." 함께 기도해요!`]],
      [/친구|짝|따돌|싸웠|friend/i, [`${n}, 친구를 위해 기도하는 마음이 예수님을 닮았어요 💛`, `좋은 친구를 주시고 관계를 지켜 주시도록 함께 기도할게요 🙏`, `"Love one another." 하나님이 ${n}과 친구 사이를 따뜻하게 해 주실 거예요!`]],
    ];
    const hit = sets.find(([re]) => re.test(t));
    return hit ? hit[1] : [`${n}, 기도 제목 고마워요. 선생님이 기도하고 있어요 🙏`, `하나님은 ${n}의 기도를 다 들으세요. 함께 기도할게요 💛`, `"Do not be anxious about anything, but pray." 예수님께 맡기고 기다려요!`];
  }
  async function tabPrayer(el, D) {
    el.innerHTML = '<div class="ld-card"><p class="ld-muted">불러오는 중…</p></div>';
    let r;
    try { r = await api('a_prayers', { at: at() }); } catch (e) { el.innerHTML = `<p class="ld-err">${errText(e)}</p>`; return; }
    adm.extra.prayers = r.list;
    el.innerHTML = `${D.role === 'pastor' ? '<div class="ld-pastor-hi"><img src="assets/pastor/thanks.webp" alt=""><p><b>목사님, 기도 부탁드려요 🙏</b>답장 보내기를 누르면 추천 답장 3가지가 나와요. 보낸 메시지는 윤희쌤도 함께 봐요.</p></div>' : ''}<div class="ld-card"><h3>🙏 기도 제목 · 새로 온 것 ${r.list.filter((p) => p.status === 'new').length}개</h3>
      <ul class="ld-jlist">${r.list.map((p) => `<li class="${p.status === 'new' ? 'new' : ''}"><em>${md(new Date(Date.parse(p.created_at) + 9 * 3600e3).toISOString().slice(0, 10))} · ${nm(p.who)}</em><p>${esc(p.body)}</p>
        ${p.replies.map((x) => `<div class="ld-fb"><b>${esc(x.sender)}의 답장</b><p>${br(x.body)}</p></div>`).join('')}
        <button type="button" class="ld-chip" data-ld-pr="${p.id}">🙏 답장 보내기</button></li>`).join('') || '<li class="ld-muted">아직 기도 제목이 없어요.</li>'}</ul></div>
      ${D.role === 'leader_admin' ? '<div class="ld-card" data-ld-sent><p class="ld-muted">보낸 메시지 불러오는 중…</p></div>' : ''}`;
    if (D.role === 'leader_admin') {
      api('a_sent', { at: at() }).then((s) => {
        const box = el.querySelector('[data-ld-sent]');
        if (box) box.innerHTML = `<h3>📤 보낸 메시지 (목사님 메시지 포함)</h3><ul class="ld-jlist">${s.list.map((m) => `<li class="${m.sender_role === 'pastor' ? 'from-pastor' : ''}">${m.sender_role === 'pastor' ? '<img class="ld-li-pic" src="assets/pastor/thanks.webp" alt="">' : ''}<em>${esc(m.sender)} → ${nm(m.who)} · ${({ praise: '칭찬', prayer: '기도 답장', feedback: '일기 피드백' })[m.kind]}${m.read ? ' · 읽음' : ''}</em><p>${br(m.body)}</p></li>`).join('') || '<li class="ld-muted">아직 없어요</li>'}</ul>`;
      }).catch(() => {});
    }
  }
  function prayerModal(id) {
    const p = adm.extra.prayers.find((x) => x.id === id);
    const rs = replies(p);
    const el = modal(`<h3>🙏 ${nm(p.who)}</h3><p class="ld-jbody">“${esc(p.body)}”</p>
      <p class="ld-muted ld-small">추천 답장 3가지 · 하나를 누르고 고쳐서 보내요</p>
      <div class="ld-sugg">${rs.map((x, i) => `<button type="button" class="ld-chip" data-ld-sg="${i}">${esc(x)}</button>`).join('')}</div>
      <form class="ld-form col" data-ld-prform><textarea name="text" rows="4" required>${esc(rs[0])}</textarea><button class="ld-big" type="submit">아이 폰으로 보내기</button></form>`);
    el.addEventListener('click', (e) => { const s = e.target.closest('[data-ld-sg]'); if (s) el.querySelector('textarea').value = rs[Number(s.dataset.ldSg)]; });
    el.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await api('a_prayer_reply', { at: at(), id, text: e.target.text.value }); el.remove(); tabPrayer(adm.root.querySelector('[data-ld-body]'), adm.data); } catch (x) { alert(errText(x)); }
    });
  }

  async function tabShare(el, D) {
    el.innerHTML = '<div class="ld-card"><p class="ld-muted">불러오는 중…</p></div>';
    let r;
    try { r = await api('a_shared', { at: at() }); } catch (e) { el.innerHTML = `<p class="ld-err">${errText(e)}</p>`; return; }
    const canWrite = D.role === 'leader_admin' || D.role === 'pastor';
    el.innerHTML = `${canWrite ? `<div class="ld-card"><h3>📢 공지하기 · 공유하기</h3><form class="ld-form col" data-ld-shareform><input name="title" placeholder="제목" required><textarea name="body" rows="4" placeholder="운영진에게 알릴 내용" required></textarea><button class="ld-big" type="submit">운영진 방에 올리기</button></form></div>` : ''}
      <div class="ld-card"><h3>📢 YEM 최고 운영진 방 <small>공유된 글만 보여요 · 아이 개인 기록은 볼 수 없어요</small></h3>
      <ul class="ld-jlist">${r.list.map((x) => `<li><em>${esc(x.author)} · ${esc(ROLE[x.role] || x.role)} · ${md(new Date(Date.parse(x.created_at) + 9 * 3600e3).toISOString().slice(0, 10))}</em><b>${esc(x.title)}</b><p>${br(x.body)}</p></li>`).join('') || '<li class="ld-muted">아직 올라온 글이 없어요.</li>'}</ul></div>`;
  }
  async function doShare(title, body) {
    const sensitive = /기도|일기|생일|결석/.test(title + body);
    if (!confirm(`${sensitive ? '⚠️ 아이 개인 정보가 들어 있을 수 있어요.\n' : ''}“${title}”을(를) 최고 운영진 방에 올릴까요?`)) return;
    try { await api('a_share', { at: at(), title, body }); alert('운영진 방에 올렸어요 📢'); } catch (x) { alert(errText(x)); }
  }

  const SCOPE_L = [['attendance', '✅ 출석 · 🙋 새신자'], ['challenge', '📋 챌린지 현황'], ['manual', '📷 수동 인증 · 수여 체크'], ['members', '👥 명단 · 배지 · 칭찬 편지'], ['journal', '✏️ 감사 일기 피드백'], ['prayer', '🙏 기도 답장'], ['groupmsg', '📋 단톡방 메시지 · 🎂 생일'], ['share', '📢 운영진 방 글쓰기']];
  async function tabSet(el) {
    if (adm.data.role !== 'leader_admin') {
      el.innerHTML = `<div class="ld-card"><h3>🔒 내 비밀번호 바꾸기</h3><form class="ld-form" data-ld-pw><input name="password" type="password" minlength="6" autocomplete="new-password" placeholder="새 비밀번호 (6자 이상)" required><button class="ld-big" type="submit">바꾸기</button></form>
        <p class="ld-muted ld-small">내가 맡은 일: ${(adm.data.scope || []).map((k) => (SCOPE_L.find((x) => x[0] === k) || [k, k])[1]).join(' · ') || '없음'}</p></div>`;
      return;
    }
    el.innerHTML = `<div class="ld-card"><h3>🔑 YEM 인증 코드 바꾸기</h3>
        <form class="ld-form" data-ld-code-set><input name="code" autocomplete="off" minlength="4" placeholder="새 코드" required><button class="ld-big" type="submit">바꾸기</button></form>
        <p class="ld-muted ld-small">이미 이름을 고른 휴대폰은 그대로 들어와요.</p></div>
      <div class="ld-card"><h3>🔒 내 비밀번호 바꾸기</h3><form class="ld-form" data-ld-pw><input name="password" type="password" minlength="6" autocomplete="new-password" placeholder="새 비밀번호 (6자 이상)" required><button class="ld-big" type="submit">바꾸기</button></form></div>
      <div class="ld-card"><h3>👥 관리자 · 권한 <small>사람마다 비밀번호가 따로예요</small></h3><div data-ld-staff><p class="ld-muted">불러오는 중…</p></div>
        <form class="ld-form col" data-ld-staff-form>
          <label>이름<input name="name" placeholder="예: 샤를 목사님" required></label>
          <label>역할<select name="role"><option value="leader">임명 리더</option><option value="pastor">목사님</option><option value="exec_staff">최고 운영진</option></select></label>
          <fieldset class="ld-scope"><legend>맡은 일 (임명 리더만 · 여러 개 골라요)</legend>${SCOPE_L.map(([k, l], i) => `<label><input type="checkbox" name="sc" value="${k}" ${i < 3 ? 'checked' : ''}> ${l}</label>`).join('')}</fieldset>
          <label>비밀번호 (6자 이상)<input name="password" type="password" autocomplete="new-password" minlength="6" required></label>
          <button class="ld-big" type="submit">추가하기</button>
        </form></div>
      <p class="ld-muted ld-small ld-center">챌린지 사진은 1년이 지나면 자동으로 지워져요 (인증 기록은 남아요).</p>`;
    drawStaff(el, (await api('a_staff_list', { at: at() }).catch(() => ({ list: [] }))).list);
  }
  function drawStaff(el, list) {
    const box = el.querySelector('[data-ld-staff]');
    if (!box) return;
    box.innerHTML = `<ul class="ld-list">${(list || []).map((s) => `<li><b>${esc(s.name)}</b> <em>${esc(ROLE[s.role] || s.role)}</em>
      ${s.role === 'leader' ? `<div class="ld-scope-row">${SCOPE_L.map(([k, l]) => `<label class="ld-check"><input type="checkbox" data-ld-scope="${s.id}" value="${k}" ${(s.scope || []).includes(k) ? 'checked' : ''}> ${l}</label>`).join('')}</div>` : ''}
      ${s.role !== 'leader_admin' ? `<button type="button" class="ld-chip" data-ld-staff-del="${s.id}">해제</button>` : ''}</li>`).join('')}</ul>`;
  }


  /* ---------- 🏇 챌린지 달리기 판: 도전 중인 아이만, 귀엽게 ---------- */
  const SPROUT = ['🌱', '🌱', '🌿', '🌿', '🌳', '🌳', '🍎'];

  // 🏇 달리기 판을 그림 한 장으로 (단톡방에 올릴 수 있게) + 응원 메시지
  // 달리기 판과 단톡방 그림이 같은 숫자를 쓰도록 한 곳에서 계산 (주간 챌린지 = 고른 주만, 목표 5번)
  function raceData(D) {
    const ch0 = D.challenge;
    const A = admWeek(D);
    const ch = A ? { ...ch0, days: A.goal, title: `${ch0.title} · ${A.w.no}주차` } : ch0;
    const members = A ? D.members.map((m) => ({ ...m, days: m.days.filter((x) => A.days.some((d) => d.iso === x.day)) })) : D.members;
    const list = members.filter((m) => m.days.length).sort((a, b) => b.days.length - a.days.length || a.name_ko.localeCompare(b.name_ko));
    return { ch0, ch, A, list };
  }
  function raceShare(X) {
    if (!X) { const D = adm.data; X = { ...raceData(D), today: D.today }; }
    const { ch0, ch, A, list, today } = X;
    const days = dayList(ch0);
    const ti = days.findIndex((d) => d.iso === today);
    const dayNo = ti >= 0 ? ti + 1 : (today > ch.end ? ch.days : 1);
    const W = 1080, top = 250, rowH = 96, H = top + list.length * rowH + 170;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const F = '"Pretendard Variable", Pretendard, "Malgun Gothic", sans-serif';
    const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };
    const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#fff3f6'); bg.addColorStop(1, '#eef3ff');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = '#1a1530'; rr(30, 30, W - 60, 180, 36); g.fill();
    g.fillStyle = '#ffd98a'; g.font = `900 30px ${F}`; g.fillText(`YEM · ${ch.title}`, 70, 90);
    g.fillStyle = '#fff'; g.font = `900 54px ${F}`; g.fillText(`DAY ${dayNo} · 다그닥 다그닥 달리는 중!`, 70, 160);
    g.font = `60px ${F}`; g.save(); g.translate(W - 70, 0); g.scale(-1, 1); g.fillText('🏇', 0, 150); g.restore();
    const cols = [['#ffe39a', '#f2b544'], ['#ffd0dc', '#f490ad'], ['#cdeccf', '#7cc98a'], ['#cfe6ff', '#7fb6ec'], ['#e3d6ff', '#a98be8']];
    list.forEach((m, i) => {
      const y = top + i * rowH, n = m.days.length, done = n >= ch.days;
      g.fillStyle = 'rgba(255,255,255,.85)'; rr(30, y, W - 60, rowH - 14, 26); g.fill();
      g.fillStyle = '#2b2640'; g.font = `900 32px ${F}`; g.fillText(m.name_ko, 60, y + 45);
      if (m.name_en) { g.fillStyle = '#8a8098'; g.font = `700 20px ${F}`; g.fillText(m.name_en, 60, y + 70); }
      const tx = 250, tw = 640, ty = y + 24, th = 34;
      g.fillStyle = '#efe6d8'; rr(tx, ty, tw, th, 17); g.fill();
      const c = cols[i % 5]; const fill = g.createLinearGradient(tx, 0, tx + tw, 0); fill.addColorStop(0, c[0]); fill.addColorStop(1, c[1]);
      const fw = Math.max(th, (tw * n) / ch.days); g.fillStyle = fill; rr(tx, ty, fw, th, 17); g.fill();
      g.font = `40px ${F}`;
      if (done) g.fillText('👑', tx + fw - 26, ty + 30);
      else { g.save(); g.translate(tx + fw + 14, 0); g.scale(-1, 1); g.fillText('🏇', 0, ty + 30); g.restore(); } // 결승선을 바라보게
      if (!done) g.fillText('🏁', tx + tw - 20, ty + 30);
      g.fillStyle = '#d0406a'; g.font = `900 40px ${F}`; g.textAlign = 'right'; g.fillText(`${n}`, W - 95, y + 52);
      g.fillStyle = '#8a8098'; g.font = `800 22px ${F}`; g.fillText('회', W - 64, y + 52); g.textAlign = 'left';
    });
    g.fillStyle = '#6b6080'; g.font = `800 26px ${F}`; g.textAlign = 'center';
    g.fillText(A ? `${A.w.no}주차 ${md(A.w.start)} – ${md(A.w.end)} · 월~토 ${A.goal}번이면 예수님 스티커 + 수료증!` : `${days[0].m}/${days[0].d} – ${days[days.length - 1].m}/${days[days.length - 1].d} · ${ch.days}일을 채우면 수료증!`, W / 2, H - 100);
    g.fillStyle = '#b5740f'; g.font = `900 28px ${F}`; g.fillText('사진 올리는 곳 · yem-brown.vercel.app/lounge', W / 2, H - 55); g.textAlign = 'left';
    const url = cv.toDataURL('image/png');
    // 단톡방 응원 메시지
    const lead = list.filter((m) => m.days.length === list[0].days.length).map((m) => m.name_ko);
    const msg = `[YEM ${ch.title} · DAY ${dayNo}]
지금 ${list.length}명의 리더가 다그닥 다그닥 감사의 길을 달리고 있어요!
${lead.slice(0, 4).join(' · ')}${lead.length > 4 ? ` 외 ${lead.length - 4}명` : ''} 리더가 ${list[0].days.length}번으로 앞서 달리는 중이에요. 모두 정말 잘하고 있어요!

아직 출발하지 않은 친구도 괜찮아요. ${A ? `오늘 식사기도 사진 한 장이면 바로 출발이에요. 월~토 ${A.goal}번이면 예수님 스티커와 수료증!
"그런즉 너희가 먹든지 마시든지 무엇을 하든지 다 하나님의 영광을 위하여 하라" (고린도전서 10:31)` : `오늘 감사기도 사진 한 장이면 바로 출발이에요.
"여호와께 감사하라 그는 선하시며" (시편 107:1)`}

사진 올리는 곳 👉 https://yem-brown.vercel.app/lounge`;
    const msgEn = `[YEM ${ch.title_en || 'Thanksgiving Prayer Challenge'} · DAY ${dayNo}]
${list.length} leaders are galloping on the road of thanks!
${lead.slice(0, 4).join(', ')}${lead.length > 4 ? ` and ${lead.length - 4} more` : ''} ${lead.length > 1 ? 'are' : 'is'} leading with ${list[0].days.length} days. Everyone is doing great!

Haven't started yet? That's okay. ${A ? `One mealtime prayer photo today, and you're on your way! ${A.goal} times (Mon–Sat) = a Jesus sticker and a certificate!
"So whether you eat or drink or whatever you do, do it all for the glory of God." (1 Corinthians 10:31)` : `One thankful prayer photo today, and you're on your way!
"Give thanks to the LORD, for he is good." (Psalm 107:1)`}

Upload your photo 👉 https://yem-brown.vercel.app/lounge`;
    const el = modal(`<h3>🖼️ 단톡방에 올리기</h3>
      <img class="ld-race-img" src="${url}" alt="챌린지 달리기 판">
      <div class="ld-row ld-center-row"><button type="button" class="ld-big" data-rsave>이미지 저장하기</button>${navigator.canShare ? '<button type="button" class="ld-chip" data-rshare>카톡으로 바로 보내기</button>' : ''}</div>
      <h4>단톡방 응원 메시지</h4>
      <div class="ld-seg ld-pcat"><button type="button" class="ld-chip on" data-rlang="ko">한국어</button><button type="button" class="ld-chip" data-rlang="en">English</button><button type="button" class="ld-chip" data-rlang="both">한국어 + English</button></div>
      <textarea class="ld-race-msg" rows="9" data-rmsg>${esc(msg)}</textarea>
      <div class="ld-row ld-center-row"><button type="button" class="ld-big" data-rcopy>메시지 복사하기</button></div>
      <p class="ld-muted ld-small">이미지를 먼저 저장해서 단톡방에 올리고, 메시지를 복사해서 붙여 넣으면 돼요. 메시지는 고쳐서 써도 돼요.</p>`);
    el.classList.add('wide');
    el.addEventListener('click', (e) => {
      const lb = e.target.closest('[data-rlang]');
      if (!lb) return;
      el.querySelectorAll('[data-rlang]').forEach((x) => x.classList.toggle('on', x === lb));
      el.querySelector('[data-rmsg]').value = lb.dataset.rlang === 'en' ? msgEn : lb.dataset.rlang === 'both' ? `${msg}\n\n---\n\n${msgEn}` : msg;
    });
    el.querySelector('[data-rsave]').addEventListener('click', (e) => {
      const a = document.createElement('a'); a.href = url; a.download = `YEM_챌린지_DAY${dayNo}.png`; a.click();
      e.target.textContent = '저장했어요! 사진첩 · 다운로드 폴더를 봐요';
    });
    el.querySelector('[data-rcopy]').addEventListener('click', async (e) => {
      const t = el.querySelector('[data-rmsg]').value;
      try { await navigator.clipboard.writeText(t); } catch (x) { el.querySelector('[data-rmsg]').select(); document.execCommand('copy'); }
      e.target.textContent = '복사했어요! 단톡방에 붙여 넣어요';
    });
    const sh = el.querySelector('[data-rshare]');
    if (sh) sh.addEventListener('click', async () => {
      try {
        const blob = await (await fetch(url)).blob();
        const file = new File([blob], `YEM_챌린지_DAY${dayNo}.png`, { type: 'image/png' });
        const data = { files: [file], text: el.querySelector('[data-rmsg]').value };
        if (navigator.canShare(data)) await navigator.share(data); else alert('이 기기에서는 바로 보내기가 안 돼요. 이미지 저장하기를 눌러 주세요.');
      } catch (x) { /* 취소 */ }
    });
  }

  function raceCard(D) {
    if (!D.challenge || !D.members) return '';
    const { ch, list } = raceData(D);
    const month = Number(D.today.slice(5, 7));
    return `<div class="ld-race">
      <div class="ld-race-h"><span class="ld-race-ico">🏇</span><div><b>${month}월 챌린지 · 도전 중인 리더들</b><small>${esc(ch.title)} · <em>${list.length}명</em>이 다그닥 다그닥 달리는 중!</small></div>
        ${list.length ? '<button type="button" class="ld-chip ld-race-save" data-ld-raceimg>🖼️ 이미지로 저장 · 단톡방 공유</button>' : ''}</div>
      ${list.length ? `<ul class="ld-race-list">${list.map((m, i) => {
        const n = m.days.length;
        const pct = Math.min(100, Math.round((n / ch.days) * 100));
        const done = n >= ch.days;
        return `<li class="c${i % 5}">
          <button type="button" class="ld-race-name" data-ld-kid="${m.id}">${esc(m.name_ko)}${m.name_en ? `<small>${esc(m.name_en)}</small>` : ''}</button>
          <div class="ld-track"><div class="ld-track-fill" style="width:${pct}%"></div>
            <div class="ld-track-steps">${Array.from({ length: ch.days }, (_, k) => `<span>${k < n ? SPROUT[Math.min(SPROUT.length - 1, Math.floor((k / Math.max(1, ch.days - 1)) * (SPROUT.length - 1)))] : '·'}</span>`).join('')}</div>
            <span class="ld-runner ${done ? 'won' : ''}" style="left:calc(${pct}% - ${pct ? 18 : 0}px)">${done ? '👑' : '🏇'}</span>
            ${done ? '' : '<span class="ld-finish">🏁</span>'}</div>
          <b class="ld-race-n">${n}<small>회</small>${done ? '<em>완주!</em>' : ''}</b></li>`;
      }).join('')}</ul>` : '<p class="ld-race-empty">첫 사진이 올라오면 여기서 출발해요! 🐴💨</p>'}
    </div>`;
  }

  /* ---------- 새신자 ---------- */
  const NC_API = 'https://wtfeoakjzzjkcpstultn.supabase.co/functions/v1/yem-nc';
  async function nc(a, body = {}) {
    let r;
    try { r = await fetch(NC_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ a, at: at(), ...body }) }); }
    catch (e) { throw new Error('network'); }
    const j = await r.json().catch(() => ({ error: 'server' }));
    if (!r.ok || j.error) throw new Error(j.error || 'server');
    return j;
  }
  const WELCOME_DEFAULT = `🌟 {이름}, YEM에 온 걸 환영해요! 🎉
인천영락교회 영어예배부 Youngnak English Ministry(YEM)예요.

⛪ 예배: 매주 주일 오후 2시 · 2층 다윗홀
📖 예배 순서와 YEM 이야기 한눈에 보기
👉 ${SITE}/#welcome

📚 영어 스토리북 · 🎧 영어 찬양도 집에서 함께해요!
📲 휴대폰 홈 화면에 앱처럼 추가하기
👉 ${SITE}/#addhome

궁금한 건 언제든 물어봐 주세요. 다음 주일에 또 만나요! 💛`;
  const FOLLOW_KEYS = [['msg', '💌 환영 메시지'], ['app', '📲 홈페이지 안내'], ['buddy', '🤝 짝꿍'], ['call', '📞 보호자 인사'], ['second', '🔁 두 번째 방문']];
  function ncForm(day, onDone) {
    const el = modal(`<h3>🙋 새신자 등록 <small class="ld-muted">${md(day)} 주일 출석으로 함께 체크돼요</small></h3>
      <form class="ld-form col" data-ld-ncform>
        <label>한글 이름<input name="name_ko" required></label>
        <label>영어 이름 (없으면 비워 두기)<input name="name_en"></label>
        <div class="ld-two"><label>한국 나이<input name="age" type="number" min="1" max="99" placeholder="예: 7"></label><label>또는 생년월일<input name="birth_date" type="date"></label></div>
        <label>나이를 모르면 부서<select name="dept"><option value="">고르기</option>${DEPTS.map(([d]) => `<option>${d}</option>`).join('')}</select></label>
        <label>메모 (누구 소개 · 보호자 연락 방법 등, 관리자만 봐요)<input name="note" maxlength="200"></label>
        <label class="ld-check2"><input type="checkbox" name="photo_consent"> 보호자가 사진 · AI 캐릭터에 동의했어요</label>
        <button class="ld-big" type="submit">등록하고 출석 체크</button>
      </form><p class="ld-err" hidden></p>`);
    el.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const btn = f.querySelector('button'); btn.disabled = true;
      try {
        const r = await nc('nc_add', { name_ko: f.name_ko.value, name_en: f.name_en.value, age: f.age.value, birth_date: f.birth_date.value, dept: f.dept.value, note: f.note.value, photo_consent: f.photo_consent.checked, day });
        el.remove(); onDone && onDone(r);
      } catch (x) { const p = el.querySelector('.ld-err'); p.hidden = false; p.innerHTML = errText(x); btn.disabled = false; }
    });
  }

  // 📒 출석부 한눈에: 종이 출석부처럼 이름 × 주일 표 (칸을 누르면 출석 ↔ 취소)
  async function attendBook(el, D) {
    const n = 8;
    const end = adm.extra.bookEnd || D.attendance.sunday;
    const days = Array.from({ length: n }, (_, i) => new Date(Date.parse(end) - (n - 1 - i) * 7 * 864e5).toISOString().slice(0, 10));
    el.innerHTML = '<div class="ld-card"><p class="ld-muted">출석부를 펼치는 중…</p></div>';
    let lists;
    try { lists = await Promise.all(days.map((d) => api('a_attend_list', { at: at(), day: d }))); } catch (e) { el.innerHTML = `<p class="ld-err">${errText(e)}</p>`; return; }
    const people = lists[0].list;
    const on = new Set();
    lists.forEach((r, i) => r.list.forEach((m) => { if (m.on) on.add(`${m.id}|${days[i]}`); }));
    const prev = new Date(Date.parse(end) - 7 * n * 864e5).toISOString().slice(0, 10);
    const next = new Date(Date.parse(end) + 7 * n * 864e5).toISOString().slice(0, 10);
    const canNext = next <= D.attendance.sunday;
    const head = `<tr><th class="nm">이름</th>${days.map((d) => `<th>${md(d)}</th>`).join('')}<th>합계</th></tr>`;
    el.innerHTML = `
      ${attSwitch('book')}
      <div class="ld-book-nav"><button type="button" class="ld-chip" data-ld-bookgo="${prev}">← 이전 8주</button>
        <b>${md(days[0])} ~ ${md(days[n - 1])}</b>
        ${canNext ? `<button type="button" class="ld-chip" data-ld-bookgo="${next}">다음 8주 →</button>` : '<span></span>'}</div>
      <p class="ld-muted ld-small ld-center">칸을 누르면 출석 ● · 한 번 더 누르면 취소 · 옆으로 밀면 날짜가 더 보여요</p>
      ${DEPTS.map(([d, e], k) => {
        const ms = people.filter((m) => m.dept === d);
        if (!ms.length) return '';
        const colN = days.map((day) => ms.filter((m) => on.has(`${m.id}|${day}`)).length);
        return `<section class="ld-book d${k}"><h4><span>${e}</span>${d} <em>${ms.length}명</em></h4>
          <div class="ld-book-scroll"><table class="ld-book-t">
            <thead>${head}</thead>
            <tbody>${ms.map((m) => {
              const cnt = days.filter((day) => on.has(`${m.id}|${day}`)).length;
              return `<tr><th class="nm"><b>${esc(m.name_ko)}</b>${m.name_en ? `<small>${esc(m.name_en)}</small>` : ''}</th>${days.map((day) => `<td><button type="button" class="${on.has(`${m.id}|${day}`) ? 'on' : ''}" data-ld-bk="${m.id}" data-day="${day}" data-dept="${d}" aria-label="${esc(m.name_ko)} ${md(day)}"></button></td>`).join('')}<td class="sum ${cnt === n ? 'full' : ''}" data-ld-bksum="${m.id}">${cnt}</td></tr>`;
            }).join('')}</tbody>
            <tfoot><tr><th class="nm">출석</th>${colN.map((c, j) => `<td data-ld-bkcol="${d}|${days[j]}">${c}</td>`).join('')}<td></td></tr></tfoot>
          </table></div></section>`;
      }).join('')}`;
    el.onclick = async (e) => {
      const sw = e.target.closest('[data-ld-attview]');
      if (sw) { adm.extra.attView = sw.dataset.ldAttview; adminDraw(); return; }
      const go = e.target.closest('[data-ld-bookgo]');
      if (go) { adm.extra.bookEnd = go.dataset.ldBookgo; adminDraw(); return; }
      const b = e.target.closest('[data-ld-bk]');
      if (!b) return;
      const want = !b.classList.contains('on');
      b.classList.toggle('on', want);
      const sum = el.querySelector(`[data-ld-bksum="${b.dataset.ldBk}"]`);
      const col = el.querySelector(`[data-ld-bkcol="${b.dataset.dept}|${b.dataset.day}"]`);
      sum.textContent = Number(sum.textContent) + (want ? 1 : -1);
      col.textContent = Number(col.textContent) + (want ? 1 : -1);
      try { await api('a_attend', { at: at(), member_id: b.dataset.ldBk, day: b.dataset.day, on: want }); }
      catch (x) { b.classList.toggle('on', !want); sum.textContent = Number(sum.textContent) - (want ? 1 : -1); col.textContent = Number(col.textContent) - (want ? 1 : -1); alert(errText(x)); }
    };
  }
  const attSwitch = (v) => `<div class="ld-seg ld-att-switch"><button type="button" class="ld-chip ${v === 'check' ? 'on' : ''}" data-ld-attview="check">✅ 오늘 체크하기</button><button type="button" class="ld-chip ${v === 'book' ? 'on' : ''}" data-ld-attview="book">📒 출석부 한눈에</button></div>`;

  async function tabAttend2(el, D) {
    if (adm.extra.attView === 'book') { attendBook(el, D); return; }
    el.onclick = (e) => { const sw = e.target.closest('[data-ld-attview]'); if (sw) { adm.extra.attView = sw.dataset.ldAttview; adminDraw(); } };
    const sun = adm.extra.attDay || D.attendance.sunday;
    el.innerHTML = '<div class="ld-card"><p class="ld-muted">불러오는 중…</p></div>';
    let r;
    try { r = await api('a_attend_list', { at: at(), day: sun }); } catch (e) { el.innerHTML = `<p class="ld-err">${errText(e)}</p>`; return; }
    const sundays = Array.from({ length: 10 }, (_, i) => new Date(Date.parse(D.attendance.sunday) - i * 7 * 864e5).toISOString().slice(0, 10));
    const count = () => el.querySelectorAll('.ld-att-chip.on').length;
    el.innerHTML = `
      ${attSwitch('check')}
      <div class="ld-att-hero">
        <div class="ld-att-num"><small>${Number(r.day.slice(5, 7))}월 ${Number(r.day.slice(8))}일 주일</small><b data-ld-attcount>${r.list.filter((m) => m.on).length}</b><span>명 출석 🎉</span></div>
        <button type="button" class="ld-big" data-ld-ncopen>🙋 새신자 등록</button>
      </div>
      <div class="ld-pills">${sundays.map((s) => `<button type="button" class="${s === r.day ? 'on' : ''}" data-ld-attday="${s}">${md(s)}</button>`).join('')}</div>
      <p class="ld-muted ld-small ld-center">이름을 톡 누르면 출석 ✅ · 한 번 더 누르면 취소</p>
      ${DEPTS.map(([d, e], i) => { const ms = r.list.filter((m) => m.dept === d); return ms.length ? `<section class="ld-att-dept d${i}">
        <h4><span>${e}</span>${d}<em data-ld-deptcount="${d}">${ms.filter((m) => m.on).length} / ${ms.length}</em></h4>
        <div class="ld-att-grid">${ms.map((m) => `<button type="button" class="ld-att-chip ${m.on ? 'on' : ''}" data-ld-att="${m.id}" data-day="${r.day}" data-dept="${d}"><span class="av">${esc(m.name_ko.slice(-2, -1) || m.name_ko.slice(0, 1))}</span><b>${esc(m.name_ko)}</b>${m.name_en ? `<small>${esc(m.name_en)}</small>` : ''}</button>`).join('')}</div>
      </section>` : ''; }).join('')}
      <div class="ld-row ld-center-row">${shareBtn(`${md(r.day)} 출석 요약`, `${md(r.day)} 주일 출석 ${r.list.filter((m) => m.on).length}명\n${DEPTS.map(([d]) => `${d} ${r.list.filter((m) => m.on && m.dept === d).length}명`).join(' · ')}`)}</div>
      ${D.role === 'leader_admin' ? '<div class="ld-card" data-ld-stats><p class="ld-muted">월별 통계 불러오는 중…</p></div>' : ''}`;
    el.addEventListener('click', async (e) => {
      const ab = e.target.closest('[data-ld-att]');
      if (ab) {
        e.stopPropagation();
        const on = !ab.classList.contains('on');
        ab.classList.toggle('on', on); ab.classList.add('pop'); setTimeout(() => ab.classList.remove('pop'), 300);
        const upd = () => {
          el.querySelector('[data-ld-attcount]').textContent = count();
          const d = ab.dataset.dept; const all = el.querySelectorAll(`[data-dept="${d}"]`);
          el.querySelector(`[data-ld-deptcount="${d}"]`).textContent = `${[...all].filter((x) => x.classList.contains('on')).length} / ${all.length}`;
        };
        upd();
        try { await api('a_attend', { at: at(), member_id: ab.dataset.ldAtt, day: ab.dataset.day, on }); } catch (x) { ab.classList.toggle('on', !on); upd(); alert(errText(x)); }
        return;
      }
      if (e.target.closest('[data-ld-ncopen]')) { e.stopPropagation(); ncForm(r.day, () => tabAttend2(adm.root.querySelector('[data-ld-body]'), adm.data)); }
    });
    if (D.role === 'leader_admin') {
      api('a_stats', { at: at(), month: r.day.slice(0, 7) }).then((s) => {
        const box = el.querySelector('[data-ld-stats]');
        if (box) box.innerHTML = `<h3>📊 ${Number(s.month.slice(5))}월 통계</h3>
          <div class="ld-tiles"><div><b>${s.people}</b><small>예배 온 사람</small></div><div><b>${s.newcomers}</b><small>새신자</small></div><div><b>${s.badges}</b><small>받은 배지</small></div><div><b>${s.certs}</b><small>수료증</small></div></div>
          <div class="ld-bars">${Object.entries(s.sundays).sort().map(([d, n]) => `<div><i style="height:${Math.min(100, n * 3)}px"></i><b>${n}</b><small>${md(d)}</small></div>`).join('') || '<p class="ld-muted">아직 출석 기록이 없어요</p>'}</div>`;
      }).catch(() => {});
    }
  }

  async function tabNewcomer(el, D) {
    el.innerHTML = '<div class="ld-card"><p class="ld-muted">불러오는 중…</p></div>';
    let r;
    try { r = await nc('nc_list'); } catch (e) { el.innerHTML = `<p class="ld-err">${errText(e)}</p>`; return; }
    const tmpl = r.welcome || WELCOME_DEFAULT;
    const months = [...new Set(r.list.map((m) => m.first.slice(0, 7)))].sort().reverse();
    const msgFor = (m) => tmpl.replace(/\{이름\}/g, m ? (m.name_en || m.name_ko) : '').replace(/^ ?, /, '');
    el.innerHTML = `
      <div class="ld-card ld-nc-top"><h3>🙋 새신자 관리 <small>등록 → 환영 메시지 → 홈페이지 안내 → 짝꿍 → 두 번째 방문까지</small></h3>
        <div class="ld-row"><button type="button" class="ld-big" data-ld-ncopen>＋ 새신자 등록</button>
        <button type="button" class="ld-chip" data-ld-copylink="${SITE}/#welcome">🔗 YEM 한눈에 보기 링크 복사</button>
        <a class="ld-chip" href="#welcome" target="_blank" rel="noopener">👀 미리 보기</a></div></div>
      ${months.map((mo) => { const ms = r.list.filter((m) => m.first.startsWith(mo)); return `<div class="ld-card"><h3>${Number(mo.slice(5))}월 새신자 · ${ms.length}명</h3>
        <ul class="ld-nc-list">${ms.map((m) => {
          const f = { ...m.follow }; if (m.visits >= 2) f.second = f.second || 'auto'; if (m.buddy) f.buddy = f.buddy || 'auto';
          const doneN = FOLLOW_KEYS.filter(([k]) => f[k]).length;
          return `<li>
            <div class="ld-nc-head"><span class="av">${esc(m.name_ko.slice(0, 1))}</span><div><b>${esc(m.name_ko)}</b>${m.name_en ? ` <small>${esc(m.name_en)}</small>` : ''} <em class="ld-tag">${esc(m.dept)}${m.age ? ` · ${m.age}살` : ''}</em>${m.self ? ' <em class="ld-tag warn">아이가 직접 이름 씀</em>' : ''}
              <p class="ld-muted ld-small">첫 방문 ${md(m.first)} · 출석 ${m.visits}번${m.last ? ` · 최근 ${md(m.last)}` : ''}${m.buddy ? ` · 짝꿍 ${esc(m.buddy)}` : ''}</p></div>
              <span class="ld-nc-step">${doneN}/${FOLLOW_KEYS.length}</span></div>
            <div class="ld-nc-follow">${FOLLOW_KEYS.map(([k, l]) => `<button type="button" class="${f[k] ? 'on' : ''}" data-ld-follow="${m.id}" data-k="${k}" ${f[k] === 'auto' ? 'disabled' : ''}>${l}${f[k] && f[k] !== 'auto' ? `<small>${md(f[k])}</small>` : ''}</button>`).join('')}</div>
            <div class="ld-row"><button type="button" class="ld-chip" data-ld-ncmsg="${m.id}">📋 환영 메시지 복사</button>
              <input class="ld-nc-note" data-ld-ncnote="${m.id}" value="${esc(m.note)}" placeholder="메모 (관리자만)" maxlength="200"></div>
          </li>`;
        }).join('')}</ul></div>`; }).join('') || '<div class="ld-card"><p class="ld-muted">아직 새신자가 없어요. 출석 탭이나 위 버튼으로 등록해요.</p></div>'}
      <details class="ld-card"${r.list.length ? '' : ' open'}><summary><b>✏️ 환영 메시지 문구 고치기</b> <small class="ld-muted">{이름} 자리에 이름이 들어가요</small></summary>
        <textarea data-ld-wtmpl rows="12">${esc(tmpl)}</textarea>
        <div class="ld-row"><button type="button" class="ld-chip" data-ld-wsave>저장</button><button type="button" class="ld-chip" data-ld-wreset>기본 문구로</button><button type="button" class="ld-chip" data-ld-wcopy>📋 이름 없이 복사</button></div></details>
      <div class="ld-card ld-howto"><h3>📒 매주 새신자, 이렇게 해요</h3><ol>
        <li><b>주일 예배 중</b> ✅ 출석 탭 → <b>🙋 새신자 등록</b> (이름 · 나이만 넣어도 돼요). 그날 출석도 같이 체크돼요.</li>
        <li><b>예배 직후</b> 여기서 <b>📋 환영 메시지 복사</b> → 보호자 카톡에 붙여넣기 → 💌 체크.</li>
        <li>메시지 속 <b>YEM 한눈에 보기</b> 링크로 예배 순서 · 홈페이지 쓰는 법을 알려 줘요 → 📲 체크.</li>
        <li>👥 명단 탭 → <b>🤝 새 친구 짝꿍 정하기</b>. 둘 다 환영 배지를 받아요 (짝꿍은 저절로 체크).</li>
        <li><b>다음 주일</b> 다시 오면 🔁 두 번째 방문이 저절로 체크돼요. 2주 연속 안 오면 🏠 오늘 할 일에 결석 알림이 떠요.</li>
      </ol></div>`;
    el.addEventListener('click', async (e) => {
      const t = e.target;
      if (t.closest('[data-ld-ncopen]')) { e.stopPropagation(); ncForm(D.today && new Date(Date.parse(D.today)).getUTCDay() === 0 ? D.today : D.attendance.sunday, () => tabNewcomer(adm.root.querySelector('[data-ld-body]'), adm.data)); return; }
      const cl = t.closest('[data-ld-copylink]');
      if (cl) { e.stopPropagation(); cl.textContent = (await copyText(cl.dataset.ldCopylink)) ? '✅ 링크를 복사했어요' : cl.dataset.ldCopylink; return; }
      const fo = t.closest('[data-ld-follow]');
      if (fo) {
        e.stopPropagation();
        try { await nc('nc_follow', { id: fo.dataset.ldFollow, key: fo.dataset.k, val: !fo.classList.contains('on') }); tabNewcomer(adm.root.querySelector('[data-ld-body]'), adm.data); } catch (x) { alert(errText(x)); }
        return;
      }
      const mm = t.closest('[data-ld-ncmsg]');
      if (mm) {
        e.stopPropagation();
        const m = r.list.find((x) => x.id === mm.dataset.ldNcmsg);
        const ok = await copyText(msgFor(m).replace(/^🌟 \s*,/, '🌟'));
        mm.textContent = ok ? '✅ 복사했어요! 카톡에 붙여넣기' : '복사가 안 돼요';
        if (ok && !m.follow.msg) nc('nc_follow', { id: m.id, key: 'msg', val: true }).catch(() => {});
        return;
      }
      if (t.closest('[data-ld-wsave]')) { e.stopPropagation(); try { await nc('nc_welcome', { text: el.querySelector('[data-ld-wtmpl]').value }); alert('환영 메시지 문구를 저장했어요.'); } catch (x) { alert(errText(x)); } return; }
      if (t.closest('[data-ld-wreset]')) { e.stopPropagation(); el.querySelector('[data-ld-wtmpl]').value = WELCOME_DEFAULT; return; }
      if (t.closest('[data-ld-wcopy]')) { e.stopPropagation(); const b = t.closest('button'); b.textContent = (await copyText(el.querySelector('[data-ld-wtmpl]').value.replace(/\{이름\},?\s?/g, ''))) ? '✅ 복사했어요' : '복사가 안 돼요'; }
    });
    el.addEventListener('change', async (e) => {
      const n = e.target.closest('[data-ld-ncnote]');
      if (n) { try { await nc('nc_note', { id: n.dataset.ldNcnote, note: n.value }); n.classList.add('saved'); } catch (x) { alert(errText(x)); } }
    });
  }


  /* ---------- 📣 접속 · 공부 현황 · 새 소식 ---------- */
  const ACT_API = 'https://wtfeoakjzzjkcpstultn.supabase.co/functions/v1/yem-act';
  async function act(a, body = {}) {
    let r;
    try { r = await fetch(ACT_API, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ a, ...body }) }); }
    catch (e) { throw new Error('network'); }
    const j = await r.json().catch(() => ({ error: 'server' }));
    if (!r.ok || j.error) throw new Error(j.error || 'server');
    return j;
  }
  const ago = (iso) => {
    if (!iso) return '아직 없음';
    const m = Math.round((Date.now() - Date.parse(iso)) / 60000);
    if (m < 1) return '방금';
    if (m < 60) return `${m}분 전`;
    if (m < 1440) return `${Math.round(m / 60)}시간 전`;
    return `${Math.round(m / 1440)}일 전`;
  };
  const callName = (w) => (w && (w.name_en || w.char_name || w.name_ko)) || '';
  const FEED_TXT = {
    visit: (i) => `${i.detail && i.detail.newDevice ? '🆕' : '🌟'} <b>${esc(i.who.name_ko)}</b> ${i.detail && i.detail.newDevice ? '새 기기에서 처음 들어왔어요' : '들어왔어요'}${i.detail && i.detail.xp != null ? ` · ⭐ ${i.detail.xp} XP` : ''}${i.detail && i.detail.songs ? ` · 🎧 ${i.detail.songs}곡 완주` : ''}`,
    photo: (i) => `📸 <b>${esc(i.who.name_ko)}</b> 챌린지 사진을 올렸어요${i.detail && i.detail.day ? ` (${md(i.detail.day)})` : ''}`,
    journal: (i) => `✏️ <b>${esc(i.who.name_ko)}</b> 감사 일기를 썼어요`,
    prayer: (i) => `🙏 <b>${esc(i.who.name_ko)}</b> 기도 제목을 올렸어요`,
    join: (i) => `🙋 <b>${esc(i.who.name_ko)}</b> 새로 등록했어요`,
  };
  const canAct = (D) => D.role === 'leader_admin' || (D.role === 'leader' && ['members', 'challenge', 'attendance'].some((k) => (D.scope || []).includes(k)));
  const canPraise = (D) => D.role === 'leader_admin' || (D.scope || []).includes('members');
  const feedItem = (i, D) => `<li class="${i.fresh ? 'fresh' : ''} k-${i.kind}"><div><p>${(FEED_TXT[i.kind] || FEED_TXT.visit)(i)}</p><small>${ago(i.at)}${i.who.name_en ? ` · ${esc(i.who.name_en)}` : ''} · ${esc(i.who.dept)}</small></div>${canPraise(D) ? `<button type="button" class="ld-chip praise" data-ld-praise="${i.who.id}" data-n="${esc(callName(i.who))}" data-k="${i.kind}">💛 칭찬</button><button type="button" class="ld-chip" data-ld-dev="${i.who.id}" data-n="${esc(i.who.name_ko)}" aria-label="기기 관리">📱</button>` : ''}</li>`;
  // 💛 칭찬 편지: 주제별로 따뜻한 문장을 골라 고쳐서 보내요
  const PRAISE_SETS = (n) => [
    ['감사 · 반가움', [
      `${n}, 오늘도 YEM에 와 줘서 정말 고마워요. 네가 있어서 우리 예배가 더 환해져요. Great job, Leader!`,
      `${n}, 반가워요! 리더 라운지에 들어온 걸 보고 선생님 마음이 따뜻해졌어요.`,
      `${n}, 꾸준히 와 주는 그 마음이 참 귀해요. 하나님도 다 보고 계셔요.`,
      `${n}, 오늘 하루도 수고 많았어요. 너는 하나님이 주신 선물이에요. You are a gift!`,
    ]],
    ['감사기도 사진', [
      `${n}, 감사기도 사진 잘 봤어요! 기도하는 모습이 정말 아름다워요. 하나님이 기뻐하세요.`,
      `${n}, 오늘도 감사를 잊지 않았네요. 작은 감사가 모여 큰 기쁨이 돼요. Thank you, Lord!`,
      `${n}, 사진 속 웃는 얼굴에 선생님도 같이 웃었어요. 끝까지 함께 달려요!`,
      `${n}, 매일 감사하는 사람이 진짜 리더예요. 다그닥 다그닥, 결승선까지 응원할게요!`,
    ]],
    ['찬양 · 공부', [
      `${n}, 찬양을 열심히 배우고 있네요! 네 목소리로 부르는 찬양을 하나님이 기뻐 들으세요.`,
      `${n}, XP가 쑥쑥 자라고 있어요! 예수님처럼 지혜와 키가 함께 자라는 중이에요.`,
      `${n}, 영어 찬양 가사를 외우는 모습 정말 멋져요. Practice makes progress!`,
      `${n}, 오늘 배운 한 문장이 마음에 오래 남기를 기도해요. 주일에 만나면 하이파이브해요!`,
    ]],
    ['말씀 · 믿음', [
      `${n}, "너는 내 것이라" 하나님이 너를 이름으로 부르셔요. (이사야 43:1) 늘 기억해요!`,
      `${n}, 말씀을 가까이하는 너를 보며 선생님이 감사해요. The Word is a lamp to my feet!`,
      `${n}, 하나님은 오늘도 너와 함께하셔요. 무서울 때도 기쁠 때도 언제나요.`,
      `${n}, 예수님을 닮아 가는 너의 하루하루를 응원해요. Be strong and courageous!`,
    ]],
    ['응원 · 격려', [
      `${n}, 조금 쉬어 가도 괜찮아요. 다시 시작하는 용기가 제일 멋진 거예요!`,
      `${n}, 잘하고 있어요. 남과 비교하지 말고 어제의 나보다 한 뼘만 자라면 돼요.`,
      `${n}, 힘든 일이 있으면 언제든 선생님에게 이야기해 줘요. 같이 기도할게요.`,
      `${n}, 너의 작은 노력이 친구들에게도 큰 힘이 돼요. You can do it!`,
    ]],
    ['English', [
      `${n}, thank you for coming to YEM today! You make our worship brighter. Great job, Leader!`,
      `${n}, I saw your thankful prayer photo. What a beautiful heart! God is so happy with you.`,
      `${n}, you are growing in wisdom and stature, just like Jesus. Keep going!`,
      `${n}, it's okay to rest a little. Starting again is the bravest thing. You can do it!`,
      `${n}, God calls you by your name: "You are mine." (Isaiah 43:1) Never forget it!`,
      `${n}, I'm praying for you this week. May God bless your home, school and friends!`,
    ]],
    ['축복 기도', [
      `${n}, 이번 주도 하나님의 사랑 안에서 건강하고 행복하길 기도해요.`,
      `${n}, 주님이 너의 학교와 가정과 친구 관계를 지켜 주시기를 축복해요. God bless you!`,
      `${n}, 너의 마음에 감사와 기쁨이 가득하길, 선생님이 이름 불러 기도할게요.`,
      `${n}, 예수님이 너를 정말 많이 사랑하셔요. 오늘도 그 사랑 안에서 빛나요!`,
    ]],
  ];
  function praiseModal(id, n, kind) {
    const SETS = PRAISE_SETS(n);
    let cat = kind === 'photo' ? 1 : kind === 'study' ? 2 : 0;
    const el = modal(`<h3>💛 ${esc(n)}에게 칭찬 편지</h3><p class="ld-muted ld-small">아이 화면 받은 메시지에 도착해요. 주제를 고르고, 문장을 누른 뒤 고쳐서 보내요.</p>
      <div class="ld-seg ld-pcat">${SETS.map(([t], i) => `<button type="button" class="ld-chip ${i === cat ? 'on' : ''}" data-ld-pc="${i}">${t}</button>`).join('')}</div>
      <div class="ld-sugg" data-ld-plist></div>
      <form class="ld-form col"><textarea name="text" rows="3" required></textarea><button class="ld-big" type="submit">보내기</button></form>`);
    const ta = el.querySelector('textarea');
    const draw = () => {
      el.querySelector('[data-ld-plist]').innerHTML = SETS[cat][1].map((t, i) => `<button type="button" class="ld-chip" data-ld-pt="${i}">${esc(t)}</button>`).join('');
      el.querySelectorAll('[data-ld-pc]').forEach((x) => x.classList.toggle('on', +x.dataset.ldPc === cat));
    };
    draw();
    ta.value = SETS[cat][1][0];
    el.addEventListener('click', (e) => {
      const c = e.target.closest('[data-ld-pc]');
      if (c) { cat = +c.dataset.ldPc; draw(); return; }
      const b = e.target.closest('[data-ld-pt]');
      if (b) { ta.value = SETS[cat][1][+b.dataset.ldPt]; ta.focus(); }
    });
    el.querySelector('form').addEventListener('submit', async (e) => {
      e.preventDefault();
      try { await api('a_message', { at: at(), member_id: id, text: e.target.text.value }); el.remove(); alert('칭찬 편지를 보냈어요 💛'); } catch (x) { alert(errText(x)); }
    });
  }
  /* 🎤 찬양팀 연습 현황: 곡마다 🎧 끝까지 듣기 · 📖 소절 읽기 · ⭐ 배우기 단계 (practice-check.js → yem-act practice) */
  async function tabPractice(el, D) {
    el.innerHTML = '<div class="ld-card"><p class="ld-muted">불러오는 중…</p></div>';
    let r;
    try { r = await act('study', { at: at() }); } catch (e) { el.innerHTML = `<div class="ld-card"><p class="ld-err">${errText(e)}</p></div>`; return; }
    const list = (r.list || []).filter((m) => m.practice && Object.keys(m.practice).length);
    const nos = [...new Set(list.flatMap((m) => Object.keys(m.practice).map(Number)))].sort((a, b) => a - b);
    const title = (no) => { try { if (no === 0) return '주기도문'; const x = SONGS.find((y) => y.no === no); return x ? x.title : `#${no}`; } catch (e) { return `#${no}`; } };
    const done = (v) => v && v[0] && v[2] && v[1] >= v[2];
    const cell = (v) => {
      if (!v) return '<td class="pc-c"></td>';
      const lines = v[2] ? `${Math.min(v[1], v[2])}/${v[2]}` : '-';
      return `<td class="pc-c ${done(v) ? 'full' : ''}" title="🎧 ${v[0] ? '다 들음' : '아직'} · 📖 ${lines}줄 · ⭐ ${v[3] || 0}/4단계"><span>${v[0] ? '🎧' : '·'}</span><span>${v[2] && v[1] >= v[2] ? '📖' : `<small>${lines}</small>`}</span>${v[3] ? `<em>⭐${v[3]}</em>` : ''}</td>`;
    };
    const rows = list.map((m) => ({ m, n: nos.filter((no) => done(m.practice[no])).length })).sort((a, b) => b.n - a.n || a.m.name_ko.localeCompare(b.m.name_ko));
    const txt = `🎤 찬양팀 연습 현황\n${rows.map(({ m, n }) => `${nmPlain(m)}: 연습 완료 ${n}곡`).join('\n')}`;
    el.innerHTML = `<div data-ld-precadm><div class="ld-card"><p class="ld-muted">연습 인증 불러오는 중…</p></div></div>
      <details class="ld-card ld-fold"><summary><b>📚 (참고) 곡 화면 공부 기록</b> <small>${list.length}명 · 눌러서 열기</small></summary>
        <p class="ld-muted ld-small">🎧 = 한 곡 끝까지 들음 · 📖 = 모든 소절 읽음 (숫자는 읽은 줄/전체) · ⭐ = 배우기 단계(4단계) · 초록 칸 = 그 곡 연습 완료</p>
        ${list.length ? `<div class="ld-tbl-wrap"><table class="ld-tbl pc-tbl"><thead><tr><th>이름</th><th>완료</th>${nos.map((no) => `<th>#${no}<small>${esc(title(no))}</small></th>`).join('')}</tr></thead>
          <tbody>${rows.map(({ m, n }) => `<tr><td class="ld-tn">${esc(m.name_ko)}${m.name_en ? ` <small>${esc(m.name_en)}</small>` : ''}<em>${esc(m.dept)}</em></td><td class="ld-sum ${n ? 'full' : ''}">${n}곡</td>${nos.map((no) => cell(m.practice[no])).join('')}</tr>`).join('')}</tbody></table></div>
          ${shareBtn('찬양팀 연습 현황', txt)}` : '<p class="ld-muted">아직 기록이 없어요. 아이들이 리더 라운지에 내 이름으로 들어간 뒤, 찬양 곡 화면에서 🎧 끝까지 듣기 · 📖 소절 읽기를 하면 여기에 쌓여요.</p>'}</details>`;
    precAdmin(el.querySelector('[data-ld-precadm]'));
  }
  // ✅ 찬양 연습 인증 명단: 아이가 노래를 끝까지 따라 부르고 누른 기록 → 선생님 ✓ 확인 (칭찬 메시지가 가요)
  async function precAdmin(box) {
    let r;
    try { r = await api('a_prec_list', { at: at(), days: 45 }); } catch (e) { box.innerHTML = `<div class="ld-card"><p class="ld-err">${errText(e)}</p></div>`; return; }
    const songs = PREC.map(([no]) => no);
    const ppl = {};
    r.list.forEach((x) => { const k = x.who.id; (ppl[k] = ppl[k] || { m: x.who, xs: [] }).xs.push(x); });
    const rows = Object.values(ppl).sort((a, b) => b.xs.length - a.xs.length || a.m.name_ko.localeCompare(b.m.name_ko));
    const wait = r.list.filter((x) => !x.checked_by);
    const txt = `🎤 12월 찬양 연습 인증\n${rows.map(({ m, xs }) => `${nmPlain(m)}: ${xs.length}번 (${songs.map((no) => `#${no} ${xs.filter((x) => Number(x.song) === no).length}`).join(' · ')})`).join('\n')}`;
    box.innerHTML = `<div class="ld-card"><h3>🎤 찬양 연습 인증 <small>최근 45일 · ${rows.length}명 · ${r.list.length}번</small></h3>
      <div class="ld-prec-rule"><b>연습 기준 (아이 화면에도 똑같이 보여요)</b>
        <p>노래를 <b>처음부터 끝까지(90% 넘게)</b> 틀고 따라 불러야 <b>✅ 연습 인증</b> 버튼이 켜져요. 건너뛰면 안 켜져요. <b>하루에 곡마다 1번</b>까지.</p>
        <p class="ld-small">대상 곡: ${songs.map((no) => `#${no} ${esc(precTitle(no))}`).join(' · ')}<br>주일에 직접 불러 보게 하고 <b>✓ 확인</b>을 누르면 아이에게 칭찬 메시지가 가요.</p></div>
      ${wait.length ? `<p class="ld-small">✓ 확인 기다리는 기록 <b>${wait.length}개</b></p>` : ''}
      ${rows.length ? `<div class="ld-tbl-wrap"><table class="ld-tbl"><thead><tr><th>이름</th><th>합계</th>${songs.map((no) => `<th>#${no}<small>${esc(precTitle(no))}</small></th>`).join('')}</tr></thead>
        <tbody>${rows.map(({ m, xs }) => `<tr><td class="ld-tn">${esc(m.name_ko)}${m.name_en ? ` <small>${esc(m.name_en)}</small>` : ''}<em>${esc(m.dept)}</em></td><td class="ld-sum full">${xs.length}</td>${songs.map((no) => { const ys = xs.filter((x) => Number(x.song) === no); return `<td>${ys.length ? `<b>${ys.length}</b><small class="ld-muted"> ${ys.slice(0, 3).map((y) => md(y.day)).join(' ')}</small>` : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
      <h4 class="ld-sub">최근 기록 <small>✓ 확인을 누르면 칭찬 메시지</small></h4>
      <ul class="ld-list ld-prec-adm">${r.list.slice(0, 60).map((x) => `<li><span><b>${esc(x.who.name_ko)}</b> <small>${md(x.day)} · #${x.song} ${esc(precTitle(x.song))}</small></span>
        ${x.checked_by ? `<em>✓ ${esc(x.checked_by)}</em>` : `<button type="button" class="ld-chip" data-ld-precok="${x.id}">✓ 확인</button>`}</li>`).join('')}</ul>
      ${shareBtn('12월 찬양 연습 인증', txt)}` : '<p class="ld-muted">아직 인증한 아이가 없어요. 리더 라운지 첫 화면의 <b>🎤 찬양 연습 인증</b>에서 할 수 있어요.</p>'}</div>`;
    box.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-ld-precok]');
      if (!b) return;
      e.stopPropagation(); b.disabled = true;
      try { await api('a_prec_ok', { at: at(), id: b.dataset.ldPrecok, on: true }); b.outerHTML = `<em>✓ ${esc(byName() || adm.data.name)}</em>`; } catch (x) { b.disabled = false; alert(errText(x)); }
    });
  }

  /* 📊 홈페이지 사용 현황 (리더 대표만): 누가 · 무엇을 · 얼마나 */
  const ROUTE_KO = { home: '🏠 홈 첫 화면', challenge: '🙋 리더 라운지', 'challenge/challenge': '🎄 식사기도 챌린지', 'challenge/practice': '🎤 찬양 연습 인증', 'challenge/journal': '✏️ 감사 일기', 'challenge/badges': '🏅 배지함', 'challenge/inbox': '💌 메시지함',
    me: '📚 나의 공부방', listen: '🎧 곡 듣기', play: '🎤 찬양 배우기', practice: '🎤 곡 연습', songs: '🎧 한 곡씩 듣기', months: '🎼 월별 찬양', set: '🎼 찬양 묶음', tuksong: '🎤 YEM 특송', xmas: '🎄 YEM 크리스마스', frame: '📸 포토 프레임', card: '🎄 성탄 카드',
    book: '📖 스토리북', books: '📚 스토리북 책장', verse: '✍️ 말씀 암송', verses: '✍️ 말씀 암송', words: '🔤 영어 단어', sentences: '💬 영어 문장', people: '🙋 성경 인물', creed: '📜 사도신경', cards: '🖨️ 인쇄 카드', seasons: '🗓️ 절기 세트', admin: '🔑 관리자' };
  const routeKo = (r) => ROUTE_KO[r] || ROUTE_KO[r.split('/')[0]] && `${ROUTE_KO[r.split('/')[0]]} · ${r.split('/')[1]}` || r;
  const mmss = (sec) => (sec >= 3600 ? `${Math.floor(sec / 3600)}시간 ${Math.round((sec % 3600) / 60)}분` : sec >= 60 ? `${Math.round(sec / 60)}분` : `${sec}초`);
  async function tabUsage(el) {
    const days = adm.extra.uDays || 30;
    el.innerHTML = '<div class="ld-card"><p class="ld-muted">불러오는 중…</p></div>';
    let r;
    try { r = await api('a_usage', { at: at(), days }); } catch (e) { el.innerHTML = `<p class="ld-err">${errText(e)}</p>`; return; }
    const ms = r.members;
    const now = Date.now();
    const act7 = ms.filter((m) => m.last_seen && now - Date.parse(m.last_seen) < 7 * 864e5).length;
    const actN = ms.filter((m) => m.last_seen && now - Date.parse(m.last_seen) < days * 864e5).length;
    // 날짜별 방문 (로그인한 리더 · 30분에 1번 기록)
    const dayKey = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(0, 10);
    const byDay = {};
    r.visits.forEach((v) => { const d = dayKey(v.at); (byDay[d] = byDay[d] || new Set()).add(v.member_id); });
    const dlist = Array.from({ length: Math.min(days, 30) }, (_, i) => new Date(now + 9 * 3600e3 - i * 864e5).toISOString().slice(0, 10)).reverse();
    const maxD = Math.max(1, ...dlist.map((d) => (byDay[d] ? byDay[d].size : 0)));
    // 화면별 (page_views: 12/8부터 쌓여요)
    const rt = {};
    r.pv.forEach((x) => { const o = rt[x.route] || (rt[x.route] = { s: 0, n: 0, dev: new Set(), who: new Set() }); o.s += x.sec; o.n += x.n; o.dev.add(x.device); if (x.member_id) o.who.add(x.member_id); });
    const rts = Object.entries(rt).sort((a, b) => b[1].s - a[1].s);
    const maxS = Math.max(1, ...rts.map(([, o]) => o.s));
    const devs = new Set(r.pv.map((x) => x.device)).size;
    // 사람별
    const cnt = (arr, id) => arr.filter((x) => x.member_id === id).length;
    const rows = ms.map((m) => ({ m, v: cnt(r.visits, m.id), ph: cnt(r.entries, m.id), j: cnt(r.journals, m.id), pr: cnt(r.plogs, m.id), sec: r.pv.filter((x) => x.member_id === m.id).reduce((a, x) => a + x.sec, 0) }))
      .map((x) => ({ ...x, score: x.v + x.ph * 2 + x.j * 2 + x.pr * 2 })).sort((a, b) => b.score - a.score || (Date.parse(b.m.last_seen || 0) - Date.parse(a.m.last_seen || 0)));
    const never = rows.filter((x) => !x.m.last_seen);
    const deptN = {};
    rows.filter((x) => x.score).forEach((x) => { deptN[x.m.dept] = (deptN[x.m.dept] || 0) + 1; });
    el.innerHTML = `<div class="ld-card"><h3>📊 홈페이지 사용 현황 <small>최근 ${days}일 · ${md(r.since)}부터</small></h3>
        <div class="ld-seg">${[7, 30, 90].map((n) => `<button type="button" class="ld-chip ${n === days ? 'on' : ''}" data-ld-udays="${n}">${n}일</button>`).join('')}</div>
        <div class="ld-tiles"><div><b>${act7}</b><small>이번 주 들어온 리더</small></div><div><b>${actN}/${ms.length}</b><small>${days}일 안에 들어온 리더</small></div><div><b>${r.entries.length}</b><small>📸 챌린지 인증</small></div><div><b>${r.journals.length}</b><small>✏️ 감사 일기</small></div><div><b>${r.plogs.length}</b><small>🎤 찬양 연습 인증</small></div><div><b>${devs}</b><small>📱 기기 (12/8부터)</small></div></div>
        <p class="ld-muted ld-small">부서별 참여: ${Object.entries(deptN).map(([d, n]) => `${esc(d)} ${n}명`).join(' · ') || '-'}</p></div>
      <div class="ld-card"><h3>📅 날마다 들어온 리더 <small>로그인한 리더 기준</small></h3>
        <div class="ld-ubars">${dlist.map((d) => { const n = byDay[d] ? byDay[d].size : 0; return `<div title="${md(d)} ${n}명"><i style="height:${Math.round((n / maxD) * 100)}%"></i><b>${n || ''}</b><small>${new Date(Date.parse(d)).getUTCDay() === 0 ? '주일' : md(d).split('/')[1]}</small></div>`; }).join('')}</div></div>
      <div class="ld-card"><h3>🧭 어떤 화면을 많이 보나요 <small>머문 시간 순 · 12/8부터 쌓여요</small></h3>
        ${rts.length ? `<ul class="ld-uroute">${rts.slice(0, 20).map(([k, o]) => `<li><span>${esc(routeKo(k))}</span><i style="width:${Math.max(2, Math.round((o.s / maxS) * 100))}%"></i><em>${mmss(o.s)} · ${o.n}번 · ${o.dev.size}대</em></li>`).join('')}</ul>` : '<p class="ld-muted">아직 기록이 없어요. 오늘부터 화면별 시간이 쌓여요.</p>'}</div>
      <div class="ld-card"><h3>👥 리더별 사용 <small>많이 쓴 순서 · 방문은 30분에 1번 기록</small></h3>
        <div class="ld-tbl-wrap"><table class="ld-tbl ld-study"><thead><tr><th>이름</th><th>마지막 접속</th><th>방문</th><th>📸</th><th>✏️</th><th>🎤</th><th>⏱️</th><th>⭐ XP</th></tr></thead>
        <tbody>${rows.map((x) => `<tr class="${x.m.last_seen ? '' : 'never'}"><td class="ld-tn">${esc(x.m.name_ko)}${x.m.name_en ? ` <small>${esc(x.m.name_en)}</small>` : ''}<em>${esc(x.m.dept)}</em></td><td>${ago(x.m.last_seen)}</td><td>${x.v}</td><td>${x.ph}</td><td>${x.j}</td><td>${x.pr}</td><td>${x.sec ? mmss(x.sec) : ''}</td><td>${x.m.xp}</td></tr>`).join('')}</tbody></table></div>
        ${never.length ? `<p class="ld-muted ld-small">💛 아직 한 번도 안 들어온 리더 ${never.length}명: ${never.map((x) => esc(x.m.name_ko)).join(', ')}</p>` : ''}</div>`;
    el.querySelectorAll('[data-ld-udays]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); adm.extra.uDays = Number(b.dataset.ldUdays); tabUsage(el); }));
  }

  async function tabNews(el, D) {
    el.innerHTML = '<div class="ld-card"><p class="ld-muted">불러오는 중…</p></div>';
    let F, S;
    try { [F, S] = await Promise.all([act('feed', { at: at(), mark: true }), act('study', { at: at() })]); } catch (e) { el.innerHTML = `<p class="ld-err">${errText(e)}</p>`; return; }
    adm.extra.unseen = 0;
    const seen7 = S.list.filter((m) => m.last_seen && Date.now() - Date.parse(m.last_seen) < 7 * 864e5).length;
    el.innerHTML = `
      <div class="ld-tiles"><div><b>${seen7}</b><small>이번 주 들어온 리더</small></div><div><b>${S.list.filter((m) => m.last_seen).length}</b><small>한 번이라도 들어옴</small></div><div><b>${S.list.reduce((s, m) => s + m.xp, 0)}</b><small>모두의 XP</small></div><div><b>${S.list.reduce((s, m) => s + m.photos, 0)}</b><small>챌린지 사진</small></div></div>
      <div class="ld-card"><h3>📣 새 소식 <small>최근 2주 · 들어옴 · 사진 · 감사 일기 · 기도 제목 · 새 등록</small></h3>
        <ul class="ld-feed">${F.list.map((i) => feedItem(i, D)).join('') || '<li class="ld-muted">아직 소식이 없어요. 아이들이 들어오면 여기에 떠요!</li>'}</ul></div>
      <div class="ld-card"><h3>📊 리더별 공부 현황 <small>최근에 들어온 순서 · XP는 그 휴대폰에 쌓인 점수예요</small></h3>
        <div class="ld-tbl-wrap"><table class="ld-tbl ld-study"><thead><tr><th>이름</th><th>마지막 접속</th><th>⭐ XP</th><th>🎧 찬양</th><th>📸 사진</th><th>✏️ 일기</th><th>🏅 배지</th>${canPraise(D) ? '<th></th>' : ''}</tr></thead>
        <tbody>${S.list.map((m) => `<tr class="${m.last_seen ? '' : 'never'}"><td class="ld-tn">${esc(m.name_ko)}${m.name_en ? ` <small>${esc(m.name_en)}</small>` : ''}<em>${esc(m.dept)}</em></td><td>${ago(m.last_seen)}</td><td><b>${m.xp}</b></td><td>${m.songs}곡</td><td>${m.photos}</td><td>${m.journals}</td><td>${m.badges}</td>${canPraise(D) ? `<td>${m.last_seen ? `<button type="button" class="ld-chip praise" data-ld-praise="${m.id}" data-n="${esc(callName(m))}" data-k="study">💛</button><button type="button" class="ld-chip" data-ld-dev="${m.id}" data-n="${esc(m.name_ko)}" aria-label="기기 관리">📱</button>` : ''}</td>` : ''}</tr>`).join('')}</tbody></table></div>
        <p class="ld-muted ld-small">“아직 없음” = 아직 리더 라운지에 들어온 적이 없어요. 단톡방 링크와 YEM 코드를 한 번 더 보내 주세요.</p></div>`;
    adm.extra.study = S.list;
    el.addEventListener('click', (e) => {
      const p = e.target.closest('[data-ld-praise]'); if (p) { e.stopPropagation(); praiseModal(p.dataset.ldPraise, p.dataset.n, p.dataset.k); return; }
      const d = e.target.closest('[data-ld-dev]'); if (d) { e.stopPropagation(); devModal(d.dataset.ldDev, d.dataset.n); }
    });
  }

  // 🔑 아이가 "비밀번호를 잊어버렸어요"를 누르면 여기 떠요 → 한 번 누르면 그 기기가 바로 열려요
  async function pinHelpCard(el, D) {
    if (!(D.role === 'leader_admin' || (D.scope || []).includes('members'))) return;
    let r;
    try { r = await act('pin_helps', { at: at() }); } catch (e) { return; }
    if (!r.list.length) return;
    const box = document.createElement('div');
    box.className = 'ld-card ld-todo ld-pinhelp';
    box.innerHTML = `<h3>🔑 비밀번호를 도와주세요 <em class="ld-new">${r.list.length}</em></h3>
      <p class="ld-muted ld-small">아이 기기에서 “잊어버렸어요”를 눌렀어요. <b>들어오게 해 주기</b>를 누르면 그 기기가 바로 열리고, 아이가 새 비밀번호를 만들어요.</p>
      <ul class="ld-feed">${r.list.map((h) => `<li><div><p><b>${esc(h.who.name_ko)}</b>${h.who.name_en ? ` ${esc(h.who.name_en)}` : ''} <em class="ld-tag">${esc(h.who.dept)}</em></p><small>${ago(h.created_at)}</small></div>
        <button type="button" class="ld-big ld-sm" data-ld-pinok="${h.id}">들어오게 해 주기</button></li>`).join('')}</ul>`;
    box.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-ld-pinok]');
      if (!b) return;
      e.stopPropagation();
      b.disabled = true;
      try { await act('pin_help_ok', { at: at(), id: b.dataset.ldPinok }); b.textContent = '✅ 열어 줬어요'; b.closest('li').classList.add('done'); } catch (x) { b.disabled = false; alert(errText(x)); }
    });
    el.prepend(box);
  }
  async function pinListModal() {
    const el = modal('<h3>🔒 아이 비밀번호 한눈에</h3><div data-ld-pl><p class="ld-muted">불러오는 중…</p></div>');
    try {
      const r = await act('pins', { at: at() });
      el.querySelector('[data-ld-pl]').innerHTML = `<input class="ld-search" type="search" placeholder="🔎 이름 찾기" data-ld-plq>
        <ul class="ld-list ld-pinlist">${r.list.map((m) => `<li data-n="${esc(`${m.name_ko} ${m.name_en || ''}`.toLowerCase())}"><b>${esc(m.name_ko)}</b> <small>${esc(m.name_en || '')}</small> <em class="ld-tag">${esc(m.dept)}</em><span class="ld-pinval">${esc(m.pin)}</span></li>`).join('') || '<li class="ld-muted">아직 비밀번호를 만든 아이가 없어요.</li>'}</ul>
        <p class="ld-muted ld-small">관리자만 볼 수 있어요. 아이가 직접 바꾸면 여기도 바뀌어요.</p>`;
      el.querySelector('[data-ld-plq]').addEventListener('input', (e) => {
        const q = e.target.value.trim().toLowerCase();
        el.querySelectorAll('.ld-pinlist li[data-n]').forEach((li) => { li.hidden = q && !li.dataset.n.includes(q); });
      });
    } catch (x) { el.querySelector('[data-ld-pl]').innerHTML = `<p class="ld-err">${errText(x)}</p>`; }
  }

  // 관리자: 아이가 비밀번호를 잊어버렸을 때 (보기 · 새로 정하기 · 없애기)
  function bindPinBox(el) {
    const box = el.querySelector('[data-ld-pinbox]');
    if (!box) return;
    const mid = box.dataset.ldPinbox;
    box.addEventListener('click', async (e) => {
      try {
        if (e.target.closest('[data-ld-pinshow]')) {
          const r = await act('pin_get', { at: at(), member_id: mid });
          e.target.closest('button').textContent = r.pin ? `🔒 ${r.pin}` : '비밀번호 없음';
        } else if (e.target.closest('[data-ld-pinnew]')) {
          const pin = prompt('새 비밀번호 숫자 4자리 (아이에게 알려 주세요)', String(Math.floor(1000 + Math.random() * 9000)));
          if (!pin) return;
          if (!/^\d{4}$/.test(pin)) { alert('숫자 4자리로 넣어 주세요.'); return; }
          await act('pin_set', { at: at(), member_id: mid, pin });
          box.querySelector('[data-ld-pinshow]').textContent = `🔒 ${pin}`;
          alert(`새 비밀번호는 ${pin} 이에요. 아이에게 알려 주세요!`);
        } else if (e.target.closest('[data-ld-pinclear]')) {
          if (!confirm('비밀번호를 없앨까요? 이름만 누르면 들어올 수 있게 돼요.')) return;
          await act('pin_set', { at: at(), member_id: mid, pin: '' });
          box.querySelector('[data-ld-pinshow]').textContent = '비밀번호 없음';
        }
      } catch (x) { alert(errText(x)); }
    });
  }
  // 관리자: 이 아이 이름으로 들어온 기기 · 다시 고르게 하기 · 기록 옮기기
  async function devModal(mid, name) {
    const id = mid;
    const el = modal(`<h3>📱 ${esc(name)} · 들어온 기기</h3><div data-ld-devbox><p class="ld-muted">불러오는 중…</p></div><h4>🔒 아이 비밀번호</h4><div class="ld-row" data-ld-pinbox="${id}"><button type="button" class="ld-chip" data-ld-pinshow>비밀번호 보기</button><button type="button" class="ld-chip" data-ld-pinnew>새로 정해 주기</button><button type="button" class="ld-chip danger" data-ld-pinclear>없애기</button></div>`);
    bindPinBox(el);
    const box = el.querySelector('[data-ld-devbox]');
    const draw = async () => {
      let r, S = adm.extra.study;
      try { r = await act('member_devices', { at: at(), member_id: mid }); if (!S) S = adm.extra.study = (await act('study', { at: at() })).list; } catch (x) { box.innerHTML = `<p class="ld-err">${errText(x)}</p>`; return; }
      box.innerHTML = `<p class="ld-muted ld-small">아이가 이름을 잘못 골랐다면: ① 그 기기에서 <b>이름을 다시 고르게</b> 하고 ② 잘못 쌓인 기록을 <b>진짜 아이에게 옮겨요.</b></p>
        <ul class="ld-list">${r.list.map((d, i) => `<li><b>기기 ${i + 1}</b> <em>처음 ${md(new Date(Date.parse(d.first) + 9 * 3600e3).toISOString().slice(0, 10))} · 최근 ${ago(d.last)} · ${d.visits}번</em>
          ${d.device === '(예전 기록)' ? '' : r.pending.includes(d.device) ? '<em class="ld-tag warn">다음 접속 때 다시 고르기</em>' : `<button type="button" class="ld-chip" data-ld-reset="${esc(d.device)}">🔄 이 기기 이름 다시 고르게 하기</button>`}</li>`).join('') || '<li class="ld-muted">아직 들어온 기기가 없어요.</li>'}</ul>
        <h4>📦 기록 옮기기</h4>
        <form class="ld-form col" data-ld-move><label>${esc(name)} 이름으로 쌓인 사진 · 일기 · 기도 · 메시지를 → 이 아이에게<select name="to" required><option value="">진짜 아이 고르기</option>${(S || []).filter((m) => m.id !== mid).map((m) => `<option value="${m.id}">${esc(m.name_ko)}${m.name_en ? ' ' + esc(m.name_en) : ''} · ${esc(m.dept)}</option>`).join('')}</select></label>
          <button class="ld-big" type="submit">옮기기</button></form>
        <p class="ld-muted ld-small">같은 날짜에 진짜 아이 기록이 이미 있으면 진짜 아이 것을 남겨요. 수료증 · 배지는 옮긴 뒤 다시 계산돼요.</p>`;
    };
    el.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-ld-reset]');
      if (!b) return;
      if (!confirm('이 기기에서 다음에 들어올 때 이름을 다시 고르게 할까요?')) return;
      try { await act('reset_device', { at: at(), member_id: mid, device: b.dataset.ldReset }); draw(); } catch (x) { alert(errText(x)); }
    });
    el.addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target;
      const toName = f.to.selectedOptions[0].textContent;
      if (!confirm(`${name}의 기록을 ${toName}에게 옮길까요?`)) return;
      try {
        const r = await act('move', { at: at(), from: mid, to: f.to.value });
        alert(`옮겼어요 ✅ 사진 ${r.moved.photos || 0} · 일기 ${r.moved.journals || 0} · 기도 ${r.moved.prayers || 0}`);
        el.remove(); adm.extra.study = null; adminDraw();
      } catch (x) { alert(errText(x)); }
    });
    draw();
  }
  async function newsCard(el, D) {
    if (!canAct(D)) return;
    const box = document.createElement('div');
    box.className = 'ld-card ld-todo ld-news';
    box.innerHTML = '<h3>📣 새 소식</h3><p class="ld-muted">불러오는 중…</p>';
    el.prepend(box);
    try {
      const F = await act('feed', { at: at() });
      box.innerHTML = `<h3>📣 새 소식 ${F.unseen ? `<em class="ld-new">${F.unseen}개 새로 왔어요</em>` : ''}</h3>
        <ul class="ld-feed">${F.list.slice(0, 6).map((i) => feedItem(i, D)).join('') || '<li class="ld-muted">아직 소식이 없어요. 아이들이 들어오면 “스텔라 들어왔어요”처럼 떠요!</li>'}</ul>
        <button type="button" class="ld-chip" data-ld-tab="news">📊 전체 소식 · 공부 현황 보기</button>`;
      box.addEventListener('click', (e) => {
        const p = e.target.closest('[data-ld-praise]'); if (p) { e.stopPropagation(); praiseModal(p.dataset.ldPraise, p.dataset.n, p.dataset.k); return; }
        const d = e.target.closest('[data-ld-dev]'); if (d) { e.stopPropagation(); devModal(d.dataset.ldDev, d.dataset.n); }
      });
      const t = adm.root.querySelector('[data-ld-tab="news"].ld-tab');
      if (t && F.unseen) t.innerHTML = `📣 소식 <i class="ld-badge-n">${F.unseen}</i>`;
    } catch (e) { box.remove(); }
  }
  /* 인사 */
  function greetEn() {
    const k = new Date(Date.now() + 9 * 3600e3);
    if (k.getUTCDay() === 0) return 'Happy Sunday';
    const h = k.getUTCHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  }
  // 아이 기기에서: 리더 방이 아니어도 하루에 여러 번 "들어왔어요"와 XP를 남겨요 (30분 간격)
  function pingAll(where) {
    const ps = profiles();
    if (!ps.length) return;
    const last = Number(ls.get('pinged', 0));
    if (Date.now() - last < 30 * 60e3 && where !== 'challenge') return;
    ls.set('pinged', Date.now());
    const p = curProfile();
    const L = localFor(p.sid);
    act('ping', { mt: p.mt, xp: L.xp, songs: L.songs, stages: L.stages, where, device: deviceId() }).then((r) => {
      if (r && r.reset) {
        ls.set('resetMsg', p.label);
        removeProfile(p.mid);
        if (/^#challenge/.test(location.hash) && kid.root) renderKid();
      }
    }).catch(() => {});
  }

  /* 아이 한 명의 7일 칸: 날짜마다 사진 넣기 · 바꾸기 · 지우기 (윤희쌤이 대신 해 줘요) */


  // 명단에 없는 사람을 그 자리에서 추가 (부서만 고르면 끝)
  const DEPT_AGE = { 유치부: 6, 초등부: 10, 중고등부: 16, 성인부: 0 };
  function newMember(name, done) {
    if (document.querySelector('.ld-modal.newm')) return;
    let dept = '';
    const el = modal(`<div class="ld-center"><img class="ld-yh" src="assets/yunhee/guide/surprise.webp" alt="">
      <h3>잠깐! 확인해요</h3>
      <p><b>“${esc(name)}”</b>은(는) 아직 명단에 없어요.<br>새로 추가하고 이 사진에 넣을까요?</p>
      <label class="ld-newm-l">이름<input class="ld-search" data-nm value="${esc(name)}"></label>
      <p class="ld-muted ld-small">어느 부서인지 골라 주세요</p>
      <div class="ld-row ld-center-row ld-newm-dept">${DEPTS.map(([d, , en]) => `<button type="button" class="ld-chip" data-nd="${d}">${d}<small>${en}</small></button>`).join('')}</div>
      <p class="ld-err" hidden></p>
      <div class="ld-row ld-center-row"><button type="button" class="ld-big" data-nok>추가하고 넣기</button><button type="button" class="ld-chip" data-ld-close>아니에요, 다시 칠게요</button></div></div>`);
    el.classList.add('newm');
    el.addEventListener('click', async (e) => {
      const d = e.target.closest('[data-nd]');
      if (d) { dept = d.dataset.nd; el.querySelectorAll('[data-nd]').forEach((x) => x.classList.toggle('on', x === d)); return; }
      if (!e.target.closest('[data-nok]')) return;
      const nm2 = el.querySelector('[data-nm]').value.trim();
      const er = el.querySelector('.ld-err');
      if (!nm2 || !dept) { er.hidden = false; er.textContent = !nm2 ? '이름을 적어 주세요.' : '부서를 하나 골라 주세요.'; return; }
      try {
        const r = await api('a_member_save', { at: at(), name_ko: nm2, age: DEPT_AGE[dept] || undefined, approved: true, active: true });
        const m = r.list.filter((x) => x.name_ko === nm2).pop();
        if (!m) throw new Error('server');
        el.remove();
        done({ id: m.id, name_ko: m.name_ko, name_en: m.name_en, dept: m.dept, days: [], cert: null });
      } catch (x) { er.hidden = false; er.innerHTML = errText(x); }
    });
  }

  // 📥 카톡 사진 여러 장 한 번에 넣기: 사진마다 이름 · 날짜 고르기 → 한꺼번에 올리기
  function bulkModal(files) {
    const D = adm.data;
    const ch = D.challenge;
    const days = dayList(ch);
    const ms = D.members.slice().sort((a, b) => a.name_ko.localeCompare(b.name_ko));
    const label = (m) => `${m.name_ko}${m.name_en ? ' ' + m.name_en : ''} (${m.dept})`;
    const byLabel = new Map(ms.map((m) => [label(m), m]));
    const DOWK = ['일', '월', '화', '수', '목', '금', '토'];
    const guess = (f) => {
      const t = `${f.webkitRelativePath || ''} ${f.name}`;
      const tl = t.toLowerCase();
      const m = ms.find((x) => t.includes(x.name_ko)) || ms.find((x) => x.name_en && new RegExp(`\\b${x.name_en.toLowerCase()}\\b`).test(tl));
      let day = '';
      const md = t.match(/(\d{1,2})[-.월_ ]\s?(\d{1,2})/);
      if (md) { const hit = days.find((d) => d.m === +md[1] && d.d === +md[2]); if (hit) day = hit.iso; }
      if (!day) { const w = t.match(/([월화수목금토일])요?일?/); if (w) { const hit = days.find((d) => DOWK[d.dow] === w[1]); if (hit) day = hit.iso; } }
      if (!day) { const dn = tl.match(/day\s?(\d)/); if (dn && days[+dn[1] - 1]) day = days[+dn[1] - 1].iso; }
      return { m, day };
    };
    const items = [...files].map((f) => { const g = guess(f); return { f, url: URL.createObjectURL(f), ms: [g.m || null], day: g.day }; });
    const el = modal(`<h3>📥 사진 ${items.length}장 넣기</h3>
      <p class="ld-muted ld-small">사진마다 <b>누구</b>인지와 <b>무슨 요일</b> 사진인지 골라요. 이름은 두 글자만 쳐도 찾아져요. 주일(챌린지 전날) 저녁 사진은 <b>월요일</b>로 넣으면 돼요.</p>
      <datalist id="ld-bulk-names">${ms.map((m) => `<option value="${esc(label(m))}"></option>`).join('')}</datalist>
      <ul class="ld-bulk">${items.map((x, i) => `<li data-i="${i}">
        <img src="${x.url}" alt="">
        <div><div class="ld-bulk-names">${x.ms.map((m, k) => `<input class="ld-search" list="ld-bulk-names" placeholder="${k ? '함께 나온 사람 이름' : '이름'}" value="${m ? esc(label(m)) : ''}" data-bn="${k}">`).join('')}</div>
          <button type="button" class="ld-link ld-bulk-more" data-bmore>＋ 사진에 한 명 더 (최대 3명)</button>
          <div class="ld-bulk-days">${days.map((d) => `<button type="button" class="ld-chip ${x.day === d.iso ? 'on' : ''}" data-bd="${d.iso}">${DOW[d.dow]}<small>${d.m}/${d.d}</small></button>`).join('')}</div>
          <label class="ld-check"><input type="checkbox" data-bskip> 이 사진은 빼기</label></div></li>`).join('')}</ul>
      <p class="ld-err" hidden></p>
      <button type="button" class="ld-big" data-bgo>올리기</button>`);
    el.classList.add('wide');
    const li = (i) => el.querySelector(`li[data-i="${i}"]`);
    const ready = () => items.filter((x, i) => !li(i).querySelector('[data-bskip]').checked);
    const check = () => {
      let ok = 0;
      items.forEach((x, i) => {
        const skip = li(i).querySelector('[data-bskip]').checked;
        const good = skip || (x.ms[0] && x.ms.every(Boolean) && x.day);
        li(i).classList.toggle('bad', !good); li(i).classList.toggle('skip', skip);
        if (!skip && good) ok++;
        const more = li(i).querySelector('[data-bmore]'); if (more) more.hidden = x.ms.length >= 3;
      });
      el.querySelector('[data-bgo]').textContent = `${ok}장 올리기`;
      return ok;
    };
    el.addEventListener('input', (e) => {
      const inp = e.target.closest('[data-bn]');
      if (inp) { const i = +inp.closest('li').dataset.i; items[i].ms[+inp.dataset.bn] = byLabel.get(inp.value) || ms.find((m) => m.name_ko === inp.value.trim()) || null; check(); }
    });
    // 명단에 없는 이름을 치고 칸을 벗어나면: "명단에 없어요. 새로 추가할까요?"
    el.addEventListener('focusout', (e) => {
      const inp = e.target.closest('[data-bn]');
      if (!inp) return;
      const v = inp.value.trim();
      const i = +inp.closest('li').dataset.i;
      if (!v || items[i].ms[+inp.dataset.bn]) return;
      if (ms.some((m) => m.name_ko.startsWith(v) || label(m).startsWith(v))) return; // 아직 고르는 중
      setTimeout(() => newMember(v.replace(/\s*\(.*\)$/, ''), (m) => {
        ms.push(m); ms.sort((a, b) => a.name_ko.localeCompare(b.name_ko));
        byLabel.set(label(m), m);
        el.querySelector('#ld-bulk-names').insertAdjacentHTML('beforeend', `<option value="${esc(label(m))}"></option>`);
        items[i].ms[+inp.dataset.bn] = m; inp.value = label(m); check();
      }), 150);
    });
    el.addEventListener('change', (e) => { if (e.target.closest('[data-bskip]')) check(); });
    el.addEventListener('click', async (e) => {
      const mo = e.target.closest('[data-bmore]');
      if (mo) {
        const i = +mo.closest('li').dataset.i;
        if (items[i].ms.length >= 3) return;
        items[i].ms.push(null);
        const box = mo.parentElement.querySelector('.ld-bulk-names');
        box.insertAdjacentHTML('beforeend', `<input class="ld-search" list="ld-bulk-names" placeholder="함께 나온 사람 이름" data-bn="${items[i].ms.length - 1}">`);
        box.lastElementChild.focus(); check(); return;
      }
      const b = e.target.closest('[data-bd]');
      if (b) {
        const i = +b.closest('li').dataset.i; items[i].day = b.dataset.bd;
        b.parentElement.querySelectorAll('[data-bd]').forEach((x) => x.classList.toggle('on', x === b)); check(); return;
      }
      const go = e.target.closest('[data-bgo]');
      if (!go) return;
      const er = el.querySelector('.ld-err');
      const todo = items.filter((x, i) => !li(i).querySelector('[data-bskip]').checked);
      const missing = todo.filter((x) => !x.ms[0] || !x.ms.every(Boolean) || !x.day);
      if (missing.length) { er.hidden = false; er.textContent = `빨간 칸 ${missing.length}장은 이름이나 날짜가 비어 있어요. 고르거나 "이 사진은 빼기"를 눌러요. (더한 이름 칸이 비어 있어도 빨갛게 돼요)`; return; }
      er.hidden = true; go.disabled = true;
      let n = 0, fail = 0;
      for (const x of todo) {
        go.textContent = `올리는 중… ${n + fail + 1} / ${todo.length}`;
        try {
          const image = await shrink(x.f);
          // 사진 한 장에 여러 명이 나오면 같은 사진을 그 사람들 모두에게 넣어요
          for (const m of [...new Set(x.ms)]) adm.data = await api('a_add', { at: at(), member_id: m.id, day: x.day, image });
          n++; li(items.indexOf(x)).classList.add('done');
        } catch (er2) { fail++; li(items.indexOf(x)).classList.add('bad'); }
      }
      items.forEach((x) => URL.revokeObjectURL(x.url));
      el.remove();
      adminDraw();
      alert(`${n}장을 넣었어요!${fail ? ` (${fail}장은 실패했어요. 다시 해 주세요.)` : ''}`);
    });
    check();
    void ready;
  }

  // 📷 주차별 사진 모아 보기: 그 주 사진만, 날짜별로
  async function weekGallery() {
    const A = admWeek(adm.data);
    if (!A) return;
    const el = modal(`<h3>📷 ${A.w.no}주차 인증 사진 <small>${md(A.w.start)}~${md(A.w.end)}</small></h3><div data-wg><p class="ld-muted">불러오는 중…</p></div>`);
    el.classList.add('wide');
    let r;
    try { r = await api('a_week_photos', { at: at(), from: A.w.start, to: A.w.end }); } catch (e) { el.querySelector('[data-wg]').innerHTML = `<p class="ld-err">${errText(e)}</p>`; return; }
    const list = r.list.filter((x) => x.url).map((x) => ({ ...x, label: `${x.name_ko} · ${md(x.day)} (${DOW[new Date(Date.parse(x.day)).getUTCDay()]})${x.method === 'manual' ? ` · ${x.by || '선생님'}이 넣음` : ''}` }));
    const byDay = {};
    list.forEach((x, i) => { (byDay[x.day] = byDay[x.day] || []).push(i); });
    el.querySelector('[data-wg]').innerHTML = list.length ? Object.keys(byDay).sort().map((d) => `<h4 class="ld-sub">${md(d)} (${DOW[new Date(Date.parse(d)).getUTCDay()]}) · ${byDay[d].length}장</h4>
      <div class="ld-wg">${byDay[d].map((i) => `<button type="button" data-wgi="${i}"><img src="${esc(list[i].url)}" alt="" loading="lazy"><small>${esc(list[i].name_ko)}</small></button>`).join('')}</div>`).join('')
      : '<p class="ld-muted">이 주에는 아직 사진이 없어요.</p>';
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-wgi]'); if (b) photoViewer(list, Number(b.dataset.wgi)); });
  }
  function kidPanel(mid) {
    const D = adm.data;
    const ch = D.challenge;
    const manual = D.role === 'leader_admin' || (D.scope || []).includes('manual');
    const allDays = dayList(ch);
    // 주간 챌린지는 한 주씩만 보여 줘요 (지난 주는 주차 버튼으로)
    const nW = ch.weekly ? Math.ceil(ch.days / 7) : 1;
    const A0 = admWeek(D);
    let wkSel = A0 ? A0.k : 0;
    const el = modal('<div data-ld-kp></div>');
    el.classList.add('wide', 'ld-kp-modal');
    const box = el.querySelector('[data-ld-kp]');
    const draw = () => {
      const m = adm.data.members.find((x) => x.id === mid);
      const by = Object.fromEntries(m.days.map((x) => [x.day, x]));
      const days = ch.weekly ? allDays.slice(wkSel * 7, wkSel * 7 + 7) : allDays;
      const nIn = (k) => m.days.filter((x) => allDays.slice(k * 7, k * 7 + 7).some((d) => d.iso === x.day)).length;
      box.innerHTML = `<h3>${nm(m)}</h3>
        <p class="ld-muted ld-small">${ch.weekly ? `모두 ${m.days.length}번 인증 · 한 주에 ${ch.goal || 5}번이면 그 주 수료증 (수료증 ${m.certs || 0}장)` : `${m.days.length}/${ch.days}일 · ${m.cert ? '🏅 수료증 발급됨' : `${ch.days}일을 채우면 수료증이 자동으로 나와요`}`}</p>
        ${ch.weekly ? `<div class="ld-seg ld-kp-weeks">${Array.from({ length: nW }, (_, k) => `<button type="button" class="ld-chip ${k === wkSel ? 'on' : ''}" data-kpw="${k}">${k + 1}주차 <small>${nIn(k)}번</small></button>`).join('')}</div>` : ''}
        <div class="ld-kp">${days.map((d) => {
          const x = by[d.iso];
          return `<div class="ld-kp-day ${x ? 'ok' : ''} ${d.iso === D.today ? 'now' : ''}">
            <b>${DOW[d.dow]} ${d.m}/${d.d}</b>
            <div class="ld-kp-pic" data-ld-kpic="${d.iso}">${x ? (x.photo ? '<span class="ld-muted ld-small">불러오는 중…</span>' : '<span class="ld-kp-ok">✅</span>') : '<span class="ld-kp-empty">＋</span>'}</div>
            <small>${x ? (x.method === 'manual' ? `선생님이 넣음${x.by ? ` · ${esc(x.by)}` : ''}` : '아이가 올림') : '아직 없어요'}</small>
            ${manual ? `<span class="ld-kp-btns"><label class="ld-chip ld-kp-up">📷 ${x && x.photo ? '바꾸기' : '넣기'}<input type="file" accept="image/*" data-ld-kpup="${d.iso}" hidden></label>
            ${x ? `<button type="button" class="ld-chip danger" data-ld-kpdel="${d.iso}">지우기</button>` : `<button type="button" class="ld-chip" data-ld-kpnone="${d.iso}">✅ 사진 없이</button>`}</span>` : ''}
          </div>`;
        }).join('')}</div>
        <p class="ld-err" hidden></p>`;
      m.days.filter((x) => x.photo && days.some((d) => d.iso === x.day)).forEach((x) => {
        api('a_photo', { at: at(), member_id: mid, day: x.day }).then((r) => {
          const c = box.querySelector(`[data-ld-kpic="${x.day}"]`);
          if (c && r.url) c.innerHTML = `<img src="${esc(r.url)}" alt="${md(x.day)} 인증 사진">`;
        }).catch(() => {});
      });
    };
    const save = async (day, file, del) => {
      const err = box.querySelector('.ld-err');
      const slot = box.querySelector(`[data-ld-kpic="${day}"]`);
      if (slot) slot.innerHTML = '<span class="ld-muted ld-small">⏳ 저장 중…</span>';
      try {
        adm.data = del ? await api('a_del', { at: at(), member_id: mid, day })
          : await api('a_add', { at: at(), member_id: mid, day, image: file ? await shrink(file) : undefined });
        draw();
        adminDraw();
      } catch (er) { draw(); err.hidden = false; err.innerHTML = errText(er); }
    };
    box.addEventListener('change', (e) => { const i = e.target.closest('[data-ld-kpup]'); if (i && i.files[0]) save(i.dataset.ldKpup, i.files[0]); });
    box.addEventListener('click', (e) => {
      const wb = e.target.closest('[data-kpw]');
      if (wb) { wkSel = Number(wb.dataset.kpw); draw(); return; }
      const pic = e.target.closest('.ld-kp-pic img');
      if (pic) { photoViewer([{ url: pic.src, label: pic.alt }], 0); return; }
      const n = e.target.closest('[data-ld-kpnone]');
      if (n) { save(n.dataset.ldKpnone); return; }
      const d = e.target.closest('[data-ld-kpdel]');
      if (d && confirm(`${md(d.dataset.ldKpdel)} 인증을 지울까요? 사진도 함께 지워져요.`)) save(d.dataset.ldKpdel, null, true);
    });
    draw();
  }

  async function cellClick(mid, day) {
    const D = adm.data;
    const m = D.members.find((x) => x.id === mid);
    const x = m.days.find((d) => d.day === day);
    const manual = D.role === 'leader_admin' || (D.scope || []).includes('manual');
    if (!x) {
      if (!manual) return;
      const el = modal(`<h3>${nm(m)} · ${md(day)} 인증 넣기</h3>
        <form class="ld-form col"><label>사진 (없으면 비워 두세요)<input type="file" name="photo" accept="image/*"></label><button class="ld-big" type="submit">인증 추가</button></form><p class="ld-err" hidden></p>`);
      el.querySelector('form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = '저장 중…';
        try {
          const f = e.target.photo.files[0];
          adm.data = await api('a_add', { at: at(), member_id: mid, day, image: f ? await shrink(f) : undefined });
          el.remove(); adminDraw();
        } catch (er) { const p = el.querySelector('.ld-err'); p.hidden = false; p.innerHTML = errText(er); btn.disabled = false; btn.textContent = '인증 추가'; }
      });
      return;
    }
    const el = modal(`<h3>${nm(m)} · ${md(day)}</h3><p class="ld-muted">${x.method === 'manual' ? `선생님이 넣은 기록${x.by ? ` (${esc(x.by)})` : ''}` : '아이가 직접 올렸어요'}</p>
      <div class="ld-modal-pic">${x.photo ? '<p class="ld-muted">사진 불러오는 중…</p>' : '<p class="ld-muted">사진 없이 인증했어요.</p>'}</div>
      ${manual ? '<button type="button" class="ld-chip danger" data-ld-del>이 날 인증 지우기</button>' : ''}`);
    if (x.photo) api('a_photo', { at: at(), member_id: mid, day }).then((r) => { el.querySelector('.ld-modal-pic').innerHTML = r.url ? `<img src="${esc(r.url)}" alt="인증 사진">` : ''; }).catch(() => {});
    const del = el.querySelector('[data-ld-del]');
    if (del) del.addEventListener('click', async () => {
      if (!confirm(`${m.name_ko} ${md(day)} 인증을 지울까요? 사진도 함께 지워져요.`)) return;
      try { adm.data = await api('a_del', { at: at(), member_id: mid, day }); el.remove(); adminDraw(); } catch (er) { alert(errText(er)); }
    });
  }

  function bindAdmin(root) {
    ['click', 'keydown', 'touchstart'].forEach((ev) => root.addEventListener(ev, () => { if (at()) touchIdle(); }, { passive: true }));
    root.addEventListener('submit', async (e) => {
      const f = e.target;
      e.preventDefault();
      const err = f.parentElement.querySelector('.ld-err');
      const show = (er) => { if (err) { err.hidden = false; err.innerHTML = errText(er); } else alert(errText(er).replace(/<[^>]+>/g, '')); };
      const btn = f.querySelector('button[type=submit]'); if (btn) btn.disabled = true;
      const done = () => { if (btn) btn.disabled = false; };
      try {
        if (f.matches('[data-ld-login]')) { const r = await api('login', { password: f.password.value }); ss.set('at', r.at); renderAdmin(); }
        else if (f.matches('[data-ld-setup]')) { const r = await api('setup', { setup_key: f.setup_key.value, name: f.name.value, password: f.password.value, code: f.code.value }); ss.set('at', r.at); renderAdmin(); }
        else if (f.matches('[data-ld-add-form]')) {
          const ph = f.photo.files[0];
          const who = f.member_id.selectedOptions[0].textContent;
          const when = f.day.selectedOptions[0].textContent;
          adm.data = await api('a_add', { at: at(), member_id: f.member_id.value, day: f.day.value, image: ph ? await shrink(ph) : undefined });
          adminDraw();
          const ok = adm.root.querySelector('.ld-ok'); if (ok) { ok.hidden = false; ok.textContent = `✅ ${who} · ${when} 인증을 넣었어요.`; }
        } else if (f.matches('[data-ld-ch-form]')) {
          const texts = f.texts.value.split('\n').filter((l) => l.trim()).map((l) => { const [en, ko, pray] = l.split('|').map((x) => (x || '').trim()); return { en, ko, pray }; });
          await api('a_challenge_save', { at: at(), title: f.title.value, title_en: f.title_en.value, start: f.start.value, days: f.days.value, texts });
          alert('챌린지를 만들었어요. 시작일부터 아이 화면에 나와요!'); renderAdmin();
        } else if (f.matches('[data-ld-code-set]')) { await api('a_code', { at: at(), code: f.code.value }); alert('YEM 인증 코드를 바꿨어요.'); f.reset(); done(); }
        else if (f.matches('[data-ld-pw]')) { await api('a_password', { at: at(), password: f.password.value }); alert('비밀번호를 바꿨어요.'); f.reset(); done(); }
        else if (f.matches('[data-ld-staff-form]')) {
          const scope = [...f.querySelectorAll('[name=sc]:checked')].map((x) => x.value);
          const r = await api('a_staff', { at: at(), name: f.name.value, role: f.role.value, password: f.password.value, scope });
          f.reset(); drawStaff(root, r.list); done();
        } else if (f.matches('[data-ld-shareform]')) { await doShare(f.title.value, f.body.value); f.reset(); tabShare(root.querySelector('[data-ld-body]'), adm.data); }
        else done();
      } catch (er) { show(er); done(); }
    });
    root.addEventListener('click', async (e) => {
      const t = e.target;
      const tb = t.closest('[data-ld-tab]');
      if (tb) {
        // 탭도 주소에 남겨요 → ← 뒤로 가기 = 바로 전 탭
        const h = `#admin/${tb.dataset.ldTab}`;
        if (location.hash !== h) { location.hash = h; return; }
        adm.tab = tb.dataset.ldTab; adminDraw(); return;
      }
      const fd = t.closest('[data-ld-fdept]');
      if (fd) { adm.dept = fd.dataset.ldFdept; adminDraw(); return; }
      const wkb = t.closest('[data-ld-week]');
      if (wkb) { adm.extra.week = Number(wkb.dataset.ldWeek); adminDraw(); return; }
      if (t.closest('[data-ld-raceimg]')) { raceShare(); return; }
      if (t.closest('[data-ld-wphotos]')) { weekGallery(); return; }
      const kb = t.closest('[data-ld-kid]');
      if (kb) { kidPanel(kb.dataset.ldKid); return; }
      const c = t.closest('[data-ld-cell]');
      if (c) { cellClick(c.dataset.ldCell, c.dataset.day); return; }
      if (t.closest('[data-ld-reload]')) { renderAdmin(); return; }
      if (t.closest('[data-ld-byname]')) { byNameModal(false); return; }
      if (t.closest('[data-ld-logout]')) { ss.del('at'); clearTimeout(adm.idle); adminGate(); return; }
      const sh = t.closest('[data-ld-share]');
      if (sh) { doShare(sh.dataset.title, sh.dataset.body); return; }
      if (t.closest('[data-ld-gm-copy]')) {
        const v = root.querySelector('[data-ld-gm]').value;
        const ok = await copyText(v);
        t.closest('button').textContent = ok ? '✅ 복사했어요!' : '복사가 안 돼요. 길게 눌러 복사해요';
        api('a_group_save', { at: at(), body: v, copied: true }).catch(() => {});
        return;
      }
      if (t.closest('[data-ld-gm-save]')) { try { await api('a_group_save', { at: at(), body: root.querySelector('[data-ld-gm]').value }); alert('오늘 문구를 저장했어요.'); } catch (x) { alert(errText(x)); } return; }
      const ad = t.closest('[data-ld-attday]');
      if (ad) { adm.extra.attDay = ad.dataset.ldAttday; adminDraw(); return; }
      const ab = t.closest('[data-ld-att]');
      if (ab) {
        const on = !ab.classList.contains('on');
        ab.classList.toggle('on', on);
        try { await api('a_attend', { at: at(), member_id: ab.dataset.ldAtt, day: ab.dataset.day, on }); } catch (x) { ab.classList.toggle('on', !on); alert(errText(x)); }
        return;
      }
      const ed = t.closest('[data-ld-edit]');
      if (ed) { memberModal(ed.dataset.ldEdit); return; }
      const ap = t.closest('[data-ld-approve]');
      if (ap) {
        const m = adm.extra.members.find((x) => x.id === ap.dataset.ldApprove);
        try { await api('a_member_save', { at: at(), id: m.id, name_ko: m.name_ko, name_en: m.name_en, birth_date: m.birth_date, age: m.birth_date ? '' : m.age, photo_consent: m.photo_consent, active: true, approved: true }); tabMembers(root.querySelector('[data-ld-body]')); } catch (x) { alert(errText(x)); }
        return;
      }
      if (t.closest('[data-ld-pairopen]')) { pairModal(); return; }
      if (t.closest('[data-ld-pinlist]')) { pinListModal(); return; }
      const ja = t.closest('[data-ld-jall]');
      if (ja) { adm.extra.jAll = ja.dataset.ldJall === '1'; tabJournal(root.querySelector('[data-ld-body]')); return; }
      const fb = t.closest('[data-ld-fb]');
      if (fb) { feedbackModal(fb.dataset.ldFb); return; }
      const pr = t.closest('[data-ld-pr]');
      if (pr) { prayerModal(pr.dataset.ldPr); return; }
      const sd = t.closest('[data-ld-staff-del]');
      if (sd && confirm('이 사람의 관리자 권한을 해제할까요?')) {
        try { drawStaff(root, (await api('a_staff_del', { at: at(), id: sd.dataset.ldStaffDel })).list); } catch (x) { alert(errText(x)); }
      }
    });
    root.addEventListener('input', (e) => {
      const q = e.target.closest('[data-ld-q]');
      if (!q) return;
      adm.extra.q = q.value;
      const pos = q.selectionStart;
      adminDraw();
      const nq = root.querySelector('[data-ld-q]');
      if (nq) { nq.focus(); nq.setSelectionRange(pos, pos); }
    });
    root.addEventListener('change', async (e) => {
      const bk = e.target.closest('[data-ld-bulk]');
      if (bk) { if (bk.files && bk.files.length) bulkModal(bk.files); bk.value = ''; return; }
      const wa = e.target.closest('[data-ld-waward]');
      if (wa) {
        try { adm.data = await api('a_week_award', { at: at(), member_id: wa.dataset.ldWaward, kind: wa.dataset.kind, week: Number(wa.dataset.week), on: wa.checked }); } catch (er) { alert(errText(er)); wa.checked = !wa.checked; }
        return;
      }
      const cb = e.target.closest('[data-ld-award]');
      if (cb) {
        try { adm.data = await api('a_award', { at: at(), member_id: cb.dataset.ldAward, awarded: cb.checked }); } catch (er) { alert(errText(er)); cb.checked = !cb.checked; }
        return;
      }
      const sc = e.target.closest('[data-ld-scope]');
      if (sc) {
        const id = sc.dataset.ldScope;
        const scope = [...root.querySelectorAll(`[data-ld-scope="${id}"]:checked`)].map((x) => x.value);
        try { drawStaff(root, (await api('a_staff_scope', { at: at(), id, scope })).list); } catch (er) { alert(errText(er)); }
      }
    });
  }

  setTimeout(() => { if (!/^#(challenge|admin)/.test(location.hash)) pingAll('site'); }, 3000);
  // 🎤 찬양 연습 기록 → 선생님 화면 (공부방 이름과 연결된 라운지 이름으로, 1.5초 모아서 한 번)
  window.YEM_LEAD = { linked: () => !!profileForStudy() };
  let pcTimer = null;
  function practiceSummary(sid) {
    const pc = (window.YEM_PRACTICE && window.YEM_PRACTICE.all()) || {};
    let pr = {};
    try { pr = JSON.parse(localStorage.getItem('yem.p:' + (sid || 'guest')) || '{}'); } catch (e) { /* 무시 */ }
    const out = {};
    const nos = new Set([...Object.keys(pc), ...Object.keys(pr).map((k) => k.split(':')[0])].filter((k) => /^\d{1,3}$/.test(k)));
    nos.forEach((no) => {
      const r = pc[no] || {};
      const st = [1, 2, 3, 4].filter((i) => pr[`${no}:${i}`]).length;
      const v = [r.h ? 1 : 0, (r.l || []).length, r.L || 0, st, pr[`${no}:complete`] ? 1 : 0];
      if (v.some(Boolean)) out[no] = v;
    });
    return out;
  }
  document.addEventListener('yem:practice', () => {
    clearTimeout(pcTimer);
    pcTimer = setTimeout(() => {
      const p = profileForStudy();
      if (!p) return;
      act('practice', { mt: p.mt, p: practiceSummary(p.sid) }).catch(() => {});
    }, 1500);
  });
  document.addEventListener('yem:stage-done', () => document.dispatchEvent(new CustomEvent('yem:practice')));

  /* 📊 사용 기록 (2026-12-08): 어느 화면을 몇 초 보는지만 모아요 (사진 · 글 내용은 안 보내요)
     기기 번호(무작위) + 로그인한 리더면 이름 → 관리자 📊 사용 현황 탭 */
  (function usage() {
    let dev = '';
    try { dev = localStorage.getItem('yem.dev') || ''; if (!dev) { dev = Math.random().toString(36).slice(2, 12); localStorage.setItem('yem.dev', dev); } } catch (e) { dev = 'x'; }
    const pages = {};
    let cur = null, t0 = Date.now();
    const key = () => {
      const h = (location.hash || '').replace(/^#\/?/, '').split('/');
      const a = (h[0] || 'home').replace(/[^a-z0-9_-]/gi, '').slice(0, 20) || 'home';
      const sub = ['challenge', 'admin', 'tuksong', 'xmas', 'books'].includes(a) && h[1] ? '/' + h[1].replace(/[^a-z0-9_-]/gi, '').slice(0, 16) : '';
      return a + sub;
    };
    const add = () => { const now = Date.now(); if (cur && document.visibilityState !== 'hidden') { const x = pages[cur] || (pages[cur] = { s: 0, n: 0 }); x.s += Math.min(600, (now - t0) / 1000); } t0 = now; };
    const go = () => { add(); cur = key(); (pages[cur] || (pages[cur] = { s: 0, n: 0 })).n++; };
    const send = () => {
      add();
      const pg = {};
      Object.keys(pages).forEach((k) => { if (pages[k].n || pages[k].s >= 2) pg[k] = { s: Math.round(pages[k].s), n: pages[k].n }; delete pages[k]; });
      if (!Object.keys(pg).length) return;
      let mt;
      try { const p = curProfile(); mt = p && p.mt; } catch (e) { mt = undefined; }
      const body = JSON.stringify({ a: 'use', device: dev, mt, pages: pg });
      try { if (!(navigator.sendBeacon && navigator.sendBeacon(API, new Blob([body], { type: 'text/plain' })))) fetch(API, { method: 'POST', body, keepalive: true }).catch(() => {}); } catch (e) { /* 무시 */ }
    };
    window.addEventListener('hashchange', go);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') send(); else t0 = Date.now(); });
    window.addEventListener('pagehide', send);
    go();
  })();

  return {
    kid(root, view) {
      const cp = curProfile();
      // 같은 아이 · 3분 안이면 다시 불러오지 않고 바로 그려요 (뒤로 가기가 빠르게)
      const reuse = kid.data && kid.data.me && cp && kid.data.me.id === cp.mid && Date.now() - (kid.dataAt || 0) < 3 * 60e3;
      kid.root = root; kid.view = ['challenge', 'badges', 'journal', 'inbox', 'practice'].includes(view) ? view : 'home';
      if (reuse) { kidDraw(); window.scrollTo(0, 0); } else { kid.data = null; renderKid(); }
      bindKid(root);
      root.addEventListener('click', (e) => { const o = e.target.closest('[data-yl-open]'); if (o) libOpen(o.dataset.ylOpen); });
      if (libRoute() !== null) libOpen(); else if (window.YEM_LIB) YEM_LIB.hide();
    },
    meCard,
    admin(root, tab) {
      const again = adm.data && at() && adm.root;
      adm.root = root;
      adm.tab = tab || 'home';
      if (again) { shellA('<div></div>'); adminDraw(); window.scrollTo(0, 0); } else { adm.extra = {}; renderAdmin(); }
      bindAdmin(root);
    },
  };
})();
