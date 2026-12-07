/* 성경 인물 릴스 (2026-12-07 윤희쌤: "핸드폰만 켜 놓아도 릴스처럼 쭉 넘어가며 이름을 많이 듣게")
   한 사람 약 16초: Who's our Bible friend? → 이름 → 따라 하기(띵 · 쉼) → 천천히(띵 · 쉼) → 한 줄 이야기 → 친구들 합창
   음원: assets/people/reel/<id>.mp3 (tools/make_people_reels.py) · 끝나면 다음 사람으로 저절로, 끝까지 가면 처음부터 다시
   손가락으로 위아래로 밀어도 돼요. 화면이 꺼져도(잠금 화면) 다음 사람으로 계속 넘어가요. */
(() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DIR = 'assets/people/reel/';
  const R = { el: null, list: [], i: 0, au: null, io: null, on: false, paused: false, t: 'OT', lock: 0 };
  const TABS = { OT: '📜 구약', NT: '✝️ 신약', all: '전체' };
  const listOf = (t) => (window.PEOPLE || []).filter((p) => t === 'all' || p.t === t);

  function slide(p, k) {
    return `<section class="pr-slide" data-k="${k}" style="--band:${p.band}">
      <div class="pr-bg" style="background-image:url(${p.img})"></div>
      <div class="pr-card">
        <span class="pr-tag">${esc(p.tag)}</span>
        <img class="pr-img" src="${p.img}" alt="${esc(p.koMain)}" loading="${k < 2 ? 'eager' : 'lazy'}" decoding="async" width="512" height="512">
        <h2 class="pr-en" lang="en">${esc(p.en)}</h2>
        <p class="pr-ipa">${esc(p.ipa)}${p.read ? ` · ${esc(p.read)}` : ''}</p>
        <p class="pr-ko">${esc(p.koMain)}${p.koSub ? ` <small>${esc(p.koSub)}</small>` : ''}</p>
        ${p.desc ? `<p class="pr-desc">${esc(p.desc)}</p>` : ''}
        <div class="pr-bar"><i></i></div>
      </div>
    </section>`;
  }

  function open(t) {
    close();
    R.t = TABS[t] ? t : 'OT';
    R.list = listOf(R.t);
    if (!R.list.length) return;
    R.i = 0; R.on = true; R.paused = false;
    const el = document.createElement('div');
    el.className = 'pr-root'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '성경 인물 릴스');
    el.innerHTML = `
      <div class="pr-top">
        <button type="button" class="pr-x" data-pr-x aria-label="닫기">✕</button>
        <div class="pr-tabs">${Object.keys(TABS).map((k) => `<button type="button" data-pr-t="${k}" class="${k === R.t ? 'on' : ''}">${TABS[k]}</button>`).join('')}</div>
        <span class="pr-count" aria-live="polite"></span>
      </div>
      <div class="pr-scroll">${R.list.map(slide).join('')}</div>
      <div class="pr-bottom">
        <button type="button" class="pr-play" data-pr-play aria-label="멈추기 · 다시 듣기">⏸</button>
        <p class="pr-hint">저절로 다음 친구로 넘어가요 · 띵! 소리가 나면 따라 말해요</p>
      </div>`;
    document.body.appendChild(el);
    document.documentElement.classList.add('pr-open');
    R.el = el;
    el.addEventListener('click', onClick);
    const sc = el.querySelector('.pr-scroll');
    R.io = new IntersectionObserver((es) => {
      es.forEach((e) => {
        if (!e.isIntersecting || e.intersectionRatio < 0.6) return;
        const k = Number(e.target.dataset.k);
        if (k !== R.i && Date.now() > R.lock) { R.i = k; play(true); }
      });
    }, { root: sc, threshold: [0.6] });
    sc.querySelectorAll('.pr-slide').forEach((s) => R.io.observe(s));
    R.au = R.au || new Audio();
    R.au.onended = () => go(R.i + 1);
    R.au.onerror = () => setTimeout(() => go(R.i + 1), 800);
    R.au.ontimeupdate = bar;
    // 처음 한 번: "Let's meet our Bible friends! Ready? Go!"
    R.au.src = DIR + '_start.mp3';
    R.starting = true;
    R.au.onended = () => { R.starting = false; R.au.onended = () => go(R.i + 1); play(); };
    R.au.play().catch(() => { R.starting = false; R.au.onended = () => go(R.i + 1); play(); });
    count(); media();
    document.addEventListener('keydown', onKey);
  }

  function count() {
    if (!R.el) return;
    R.el.querySelector('.pr-count').textContent = `${R.i + 1} / ${R.list.length}`;
    R.el.querySelectorAll('.pr-slide').forEach((s) => s.classList.toggle('now', Number(s.dataset.k) === R.i));
  }
  function bar() {
    if (!R.el || R.starting) return;
    const s = R.el.querySelector(`.pr-slide[data-k="${R.i}"] .pr-bar i`);
    if (s && R.au.duration) s.style.width = `${Math.min(100, (R.au.currentTime / R.au.duration) * 100)}%`;
  }
  function play(fromSwipe) {
    if (!R.on) return;
    const p = R.list[R.i];
    R.starting = false;
    R.au.onended = () => go(R.i + 1);
    R.au.src = DIR + p.id + '.mp3';
    R.paused = false; btn();
    R.au.play().catch(() => { R.paused = true; btn(); });
    if (window.onVoicePlay && !fromSwipe) window.onVoicePlay(p.en);
    count(); media();
    // 다음 그림 미리 받기
    const nx = R.list[(R.i + 1) % R.list.length];
    if (nx) { const im = new Image(); im.src = nx.img; }
  }
  function go(k) {
    if (!R.on) return;
    R.i = (k + R.list.length) % R.list.length;
    const s = R.el && R.el.querySelector(`.pr-slide[data-k="${R.i}"]`);
    R.lock = Date.now() + 1200; // 저절로 넘길 때는 화면 움직임을 '밀었다'로 착각하지 않게
    if (s) s.scrollIntoView({ behavior: document.visibilityState === 'hidden' ? 'auto' : 'smooth', block: 'start' });
    play();
  }
  function toggle() {
    if (!R.au) return;
    if (R.au.paused) { R.au.play().catch(() => {}); R.paused = false; } else { R.au.pause(); R.paused = true; }
    btn();
  }
  function btn() {
    const b = R.el && R.el.querySelector('[data-pr-play]');
    if (b) { b.textContent = R.paused ? '▶' : '⏸'; b.classList.toggle('paused', R.paused); }
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = R.paused ? 'paused' : 'playing';
  }
  function media() {
    if (!('mediaSession' in navigator) || !R.list[R.i]) return;
    const p = R.list[R.i];
    try {
      navigator.mediaSession.metadata = new MediaMetadata({ title: `${p.en} · ${p.koMain}`, artist: 'YEM 성경 인물 릴스', album: TABS[R.t], artwork: [{ src: p.img, sizes: '512x512', type: 'image/webp' }] });
      navigator.mediaSession.setActionHandler('nexttrack', () => go(R.i + 1));
      navigator.mediaSession.setActionHandler('previoustrack', () => go(R.i - 1));
      navigator.mediaSession.setActionHandler('play', () => { if (R.au.paused) toggle(); });
      navigator.mediaSession.setActionHandler('pause', () => { if (!R.au.paused) toggle(); });
    } catch (e) { /* */ }
  }
  function onClick(e) {
    const t = e.target;
    if (t.closest('[data-pr-x]')) { close(); return; }
    const tb = t.closest('[data-pr-t]');
    if (tb) { open(tb.dataset.prT); return; }
    if (t.closest('[data-pr-play]') || t.closest('.pr-card')) toggle();
  }
  function onKey(e) {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowDown') go(R.i + 1);
    if (e.key === 'ArrowUp') go(R.i - 1);
    if (e.key === ' ') { e.preventDefault(); toggle(); }
  }
  function close() {
    R.on = false;
    if (R.au) { R.au.onended = R.au.onerror = R.au.ontimeupdate = null; R.au.pause(); }
    if (R.io) R.io.disconnect();
    if (R.el) R.el.remove();
    R.el = null;
    document.documentElement.classList.remove('pr-open');
    document.removeEventListener('keydown', onKey);
  }
  window.addEventListener('hashchange', () => { if (R.on) close(); });
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-reel]');
    if (!b) return;
    e.preventDefault();
    if (window.PEOPLE_ART) PEOPLE_ART.stopName();
    open(b.dataset.reel);
  });

  /* 성경 인물 페이지 맨 위에 넣는 '릴스로 듣기' 카드 */
  window.PEOPLE_REELS = {
    open, close,
    entry(counts) {
      return `<section class="pr-entry">
        <div class="pr-entry-t"><p class="pr-entry-k" lang="en">BIBLE FRIENDS REELS</p>
          <h2>누르기만 하면 <em>쭉~</em> 넘어가요</h2>
          <p>핸드폰을 켜 두기만 해도 성경 친구 이름이 차례로 나와요. <b>띵!</b> 소리가 나면 따라 말해요. 화면이 꺼져도 계속 들려요.</p></div>
        <div class="pr-entry-b">
          <button type="button" class="pr-go ot" data-reel="OT"><span>📜</span><b>구약 친구들</b><small>${counts.OT}명 · 아담부터</small></button>
          <button type="button" class="pr-go nt" data-reel="NT"><span>✝️</span><b>신약 친구들</b><small>${counts.NT}명 · 마리아부터</small></button>
        </div>
      </section>`;
    },
  };
})();
