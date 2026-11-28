/* YEM 바이블 스토리북 서재 (리더 라운지 안) · library.js
   leaders.js 가 처음 열 때만 library.css · library-data.js · library.js 를 불러와요.
   주소: #challenge/library/nt (책장) · #challenge/library/nt6 (책) · #challenge/library/nt6/5 (5쪽)
   window.YEM_LIBRARY = { updated, nt:[40], ot:[40] } 는 library-data.js 가 만들어요. */
window.YEM_LIB = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = {
    nt: { ko: '신약', en: 'New Testament', ab: 'NT' },
    ot: { ko: '구약', en: 'Old Testament', ab: 'OT' },
  };
  const AUTO_MS = 4000; // 소리 없는 쪽은 4초 뒤에 넘어가요
  const VIEW_MS = 5000; // 전체 보기: 한 쪽에 5초
  const DATA = () => window.YEM_LIBRARY || null;
  const list = (t) => ((DATA() || {})[t] || []).slice().sort((a, b) => a.no - b.no);
  const ready = (b) => !!(b && b.ready && b.pages && b.pages.length);
  const byKey = (k) => { const m = /^(nt|ot)(\d+)$/.exec(k || ''); return m ? list(m[1]).find((b) => Number(b.no) === Number(m[2])) || null : null; };
  const num = (b) => `${T[b.key.slice(0, 2)].ab} ${String(b.no).padStart(2, '0')}`;
  const fmt = (s) => { s = Math.max(0, Math.round(Number(s) || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  const st = { ov: null, route: '', t: '', book: null, page: 1, mode: '', timer: 0, pl: null, showKo: false, pushed: 0 };
  const au = new Audio();
  au.preload = 'none';

  /* ---------- 주소 ---------- */
  const routeFromHash = () => { const m = /^#challenge\/library\/?(.*)$/.exec(location.hash || ''); return m ? m[1] : null; };
  function go(route, push = true) {
    const h = '#challenge/library' + (route ? '/' + route : '');
    if (location.hash !== h) {
      if (push) { history.pushState({ yl: 1 }, '', h); st.pushed++; }
      else history.replaceState(history.state, '', h);
    }
    show(route);
  }
  function back(parent) {
    if (st.pushed > 0) { st.pushed--; history.back(); return; } // hashchange → leaders.js → sync()
    if (parent === null) { history.replaceState(null, '', '#challenge'); hide(); return; }
    go(parent, false);
  }
  function sync() {
    const r = routeFromHash();
    if (r === null) hide(); else show(r);
  }

  /* ---------- 오버레이 ---------- */
  function ensureOv() {
    if (st.ov && document.body.contains(st.ov)) return st.ov;
    const ov = document.createElement('div');
    ov.className = 'yl-ov';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'YEM 바이블 스토리북 서재');
    document.body.appendChild(ov);
    ov.addEventListener('click', onClick);
    ov.addEventListener('input', onInput);
    bindSwipe(ov);
    st.ov = ov;
    return ov;
  }
  function hide() {
    stopAll();
    stopPlaylist();
    if (st.ov) { st.ov.remove(); st.ov = null; }
    document.documentElement.classList.remove('yl-lock');
    st.route = ''; st.book = null; st.t = '';
    document.removeEventListener('keydown', onKey);
  }
  function show(route) {
    route = String(route || '').replace(/\/+$/, '');
    if (!DATA()) { ensureOv().innerHTML = `<div class="yl-box"><div class="yl-top"><span></span><button type="button" class="yl-x" data-yl-close aria-label="닫기">✕</button></div><p class="yl-empty">책 목록을 아직 불러오지 못했어요.<br>잠시 후 다시 열어 주세요.</p></div>`; return; }
    const [k, pg] = route.split('/');
    document.documentElement.classList.add('yl-lock');
    document.removeEventListener('keydown', onKey);
    document.addEventListener('keydown', onKey);
    if (k === 'nt' || k === 'ot') {
      if (st.mode) stopAll();
      st.book = null; st.t = k; st.route = k;
      drawShelf();
      return;
    }
    const b = byKey(k);
    if (b && ready(b)) {
      if (st.pl) stopPlaylist();
      const same = st.book && st.book.key === b.key;
      if (!same) { stopAll(); st.showKo = false; }
      st.book = b; st.t = b.key.slice(0, 2); st.route = k;
      const p = Math.min(Math.max(Number(pg) || (same ? st.page : 1), 1), b.pages.length);
      st.page = p;
      drawBook();
      return;
    }
    // 준비 안 된 책이나 잘못된 주소는 책장으로
    const t = /^(nt|ot)/.test(k || '') ? k.slice(0, 2) : 'nt';
    go(t, false);
  }

  /* ---------- 책장 ---------- */
  function drawShelf() {
    const t = st.t;
    const books = list(t);
    const done = books.filter(ready);
    const withFull = done.filter((b) => b.full);
    const ov = ensureOv();
    ov.dataset.t = t;
    ov.innerHTML = `<div class="yl-box">
      <div class="yl-top">
        <button type="button" class="yl-back" data-yl-close>← 라운지로</button>
        <div class="yl-tabs" role="tablist">
          <button type="button" role="tab" class="yl-tab ot ${t === 'ot' ? 'on' : ''}" aria-selected="${t === 'ot'}" data-yl-go="ot">구약</button>
          <button type="button" role="tab" class="yl-tab nt ${t === 'nt' ? 'on' : ''}" aria-selected="${t === 'nt'}" data-yl-go="nt">신약</button>
        </div>
        <button type="button" class="yl-x" data-yl-close aria-label="닫기">✕</button>
      </div>
      <header class="yl-head">
        <p class="yl-kicker" lang="en">${T[t].en}</p>
        <h2>${T[t].ko} 스토리북 <span>${books.length || 40}권</span></h2>
        <p class="yl-count"><b>완성 ${done.length}</b> / ${books.length || 40}권</p>
        ${withFull.length ? `<button type="button" class="yl-btn main" data-yl-pl>${T[t].ko} 전체 듣기 <small>완성된 ${withFull.length}권을 차례로</small></button>` : ''}
      </header>
      <ul class="yl-grid">${books.map((b) => tile(b)).join('')}</ul>
      <div class="yl-pl" data-yl-plbar ${st.pl ? '' : 'hidden'}></div>
    </div>`;
    if (st.pl) drawPlBar();
  }
  function tile(b) {
    const ok = ready(b);
    const inner = `<span class="yl-no">${num(b)}</span>
      <span class="yl-cov">${ok && b.cover ? `<img src="${esc(b.cover)}" alt="" loading="lazy" decoding="async">` : '<i class="yl-cov-empty" aria-hidden="true"></i>'}</span>
      <b lang="en">${esc(b.title)}</b>
      <span class="yl-ko">${esc(b.ko)}</span>
      <small class="yl-ref">${esc(b.ref)}</small>
      ${ok ? '' : '<em class="yl-wait">그림 준비 중</em>'}`;
    const playing = st.pl && st.pl.list[st.pl.i] && st.pl.list[st.pl.i].key === b.key;
    return ok
      ? `<li><button type="button" class="yl-tile ${playing ? 'playing' : ''}" data-yl-go="${esc(b.key)}" aria-label="${esc(num(b))} ${esc(b.ko)} 열기">${inner}</button></li>`
      : `<li><div class="yl-tile off" aria-disabled="true">${inner}</div></li>`;
  }

  /* ---------- 책 보기 ---------- */
  const pageAudio = (b, p) => (b.audio && b.audio[String(p)]) || '';
  function drawBook() {
    const b = st.book;
    const ov = ensureOv();
    ov.dataset.t = st.t;
    ov.innerHTML = `<div class="yl-box yl-bookbox">
      <div class="yl-top">
        <button type="button" class="yl-back" data-yl-shelf>← 책장으로</button>
        <div class="yl-btitle"><small>${esc(num(b))} · ${esc(b.ref)}</small><b lang="en">${esc(b.title)}</b><span>${esc(b.ko)}</span></div>
        <button type="button" class="yl-x" data-yl-close aria-label="닫기">✕</button>
      </div>
      <div class="yl-stage" data-yl-stage>
        <button type="button" class="yl-arrow prev" data-yl-prev aria-label="앞 쪽">‹</button>
        <div class="yl-page" data-yl-page></div>
        <button type="button" class="yl-arrow next" data-yl-next aria-label="다음 쪽">›</button>
      </div>
      <div class="yl-pagebar">
        <span class="yl-pc" data-yl-pc aria-live="polite"></span>
        <input type="range" class="yl-seek" min="1" max="${b.pages.length}" value="${st.page}" data-yl-seek aria-label="쪽 고르기">
      </div>
      <p class="yl-kotext" data-yl-ko hidden></p>
      <div class="yl-ctrl">
        <button type="button" class="yl-btn listen" data-yl-listen>듣기</button>
        <button type="button" class="yl-btn ko" data-yl-kotog>우리말 뜻</button>
        <button type="button" class="yl-btn" data-yl-auto>자동으로 넘기며 듣기</button>
        <button type="button" class="yl-btn" data-yl-view>전체 보기</button>
        ${b.full ? '<button type="button" class="yl-btn main" data-yl-full>전체 듣기</button>' : ''}
      </div>
      <p class="yl-status" data-yl-status aria-live="polite"></p>
      <div class="yl-full" data-yl-fullbar hidden>
        <button type="button" class="yl-play" data-yl-fplay aria-label="재생">▶</button>
        <input type="range" min="0" max="${Math.max(1, Math.round(b.seconds || 1))}" value="0" step="1" data-yl-fseek aria-label="전체 듣기 위치">
        <span class="yl-time" data-yl-ftime>0:00 / ${fmt(b.seconds)}</span>
      </div>
    </div>`;
    drawPage();
  }
  function drawPage() {
    const b = st.book;
    if (!b || !st.ov) return;
    const p = st.page;
    const n = b.pages.length;
    const box = st.ov.querySelector('[data-yl-page]');
    if (!box) return;
    // 지금 쪽만 바로 불러오고, 다음 쪽 하나만 미리 받아 둬요
    box.innerHTML = `<img src="${esc(b.pages[p - 1])}" alt="${esc(b.title)} ${p}쪽" decoding="async">`;
    if (p < n) { const pre = new Image(); pre.decoding = 'async'; pre.src = b.pages[p]; }
    st.ov.querySelector('[data-yl-pc]').textContent = `${p} / ${n}쪽`;
    const seek = st.ov.querySelector('[data-yl-seek]');
    if (seek) seek.value = p;
    st.ov.querySelector('[data-yl-prev]').disabled = p <= 1;
    st.ov.querySelector('[data-yl-next]').disabled = p >= n;
    const a = pageAudio(b, p);
    const lb = st.ov.querySelector('[data-yl-listen]');
    lb.hidden = !a;
    lb.classList.toggle('on', st.mode === 'page' && !au.paused);
    lb.textContent = st.mode === 'page' && !au.paused ? '멈추기' : '듣기';
    const tx = b.text && b.text[String(p)];
    const kb = st.ov.querySelector('[data-yl-kotog]');
    kb.hidden = !(tx && tx.ko);
    kb.classList.toggle('on', st.showKo);
    const ko = st.ov.querySelector('[data-yl-ko]');
    ko.hidden = !(st.showKo && tx && tx.ko);
    ko.textContent = tx && tx.ko ? tx.ko : '';
    const ab = st.ov.querySelector('[data-yl-auto]');
    ab.classList.toggle('on', st.mode === 'auto');
    ab.textContent = st.mode === 'auto' ? '자동 넘기기 멈추기' : '자동으로 넘기며 듣기';
    const vb = st.ov.querySelector('[data-yl-view]');
    vb.classList.toggle('on', st.mode === 'view');
    vb.textContent = st.mode === 'view' ? '전체 보기 멈추기' : '전체 보기';
    const fb = st.ov.querySelector('[data-yl-full]');
    if (fb) { fb.classList.toggle('on', st.mode === 'full'); fb.textContent = st.mode === 'full' ? '전체 듣기 끄기' : '전체 듣기'; }
    const status = st.ov.querySelector('[data-yl-status]');
    status.textContent = st.mode === 'auto' ? '소리를 다 들으면 다음 쪽으로 넘어가요' : st.mode === 'view' ? '5초마다 한 쪽씩 넘어가요' : '';
    if (st.route) {
      const h = `#challenge/library/${b.key}${p > 1 ? '/' + p : ''}`;
      if (location.hash !== h) history.replaceState(history.state, '', h);
    }
  }
  function turn(d, keepMode) {
    const b = st.book;
    if (!b) return;
    const np = st.page + d;
    if (np < 1 || np > b.pages.length) return;
    if (!keepMode) stopAll();
    st.page = np;
    drawPage();
  }

  /* ---------- 소리 ---------- */
  function clearTimer() { if (st.timer) { clearTimeout(st.timer); st.timer = 0; } }
  function stopAll() {
    clearTimer();
    au.onended = null; au.ontimeupdate = null; au.onloadedmetadata = null; au.onplay = null; au.onpause = null;
    if (!au.paused) au.pause();
    st.mode = '';
    if (st.ov) { const fbar = st.ov.querySelector('[data-yl-fullbar]'); if (fbar) fbar.hidden = true; }
  }
  function playSrc(src) {
    if (au.getAttribute('src') !== src) { au.src = src; }
    const pr = au.play();
    if (pr && pr.catch) pr.catch(() => { if (st.ov) { const s = st.ov.querySelector('[data-yl-status]'); if (s) s.textContent = '소리를 틀지 못했어요. 한 번 더 눌러 주세요.'; } });
  }
  function listenPage() {
    const b = st.book;
    const a = pageAudio(b, st.page);
    if (!a) return;
    if (st.mode === 'page' && !au.paused) { stopAll(); drawPage(); return; }
    stopAll();
    st.mode = 'page';
    au.onended = () => { st.mode = ''; drawPage(); };
    au.currentTime = 0;
    playSrc(a);
    drawPage();
  }
  // 자동으로 넘기며 듣기: 소리 있는 쪽은 다 듣고, 없는 쪽은 4초 뒤에 넘어가요
  function autoStep() {
    const b = st.book;
    if (!b || st.mode !== 'auto') return;
    clearTimer();
    const a = pageAudio(b, st.page);
    const next = () => {
      if (st.mode !== 'auto') return;
      if (st.page >= b.pages.length) { stopAll(); drawPage(); return; }
      st.page++; drawPage(); autoStep();
    };
    if (a) { au.onended = next; au.currentTime = 0; playSrc(a); }
    else st.timer = setTimeout(next, AUTO_MS);
  }
  function toggleAuto() {
    if (st.mode === 'auto') { stopAll(); drawPage(); return; }
    stopAll();
    st.mode = 'auto';
    if (st.page >= st.book.pages.length) st.page = 1;
    drawPage();
    autoStep();
  }
  // 전체 보기: 첫 쪽부터 끝까지 저절로 넘겨요
  function viewStep() {
    if (st.mode !== 'view') return;
    clearTimer();
    st.timer = setTimeout(() => {
      if (st.mode !== 'view') return;
      if (st.page >= st.book.pages.length) { stopAll(); drawPage(); return; }
      st.page++; drawPage(); viewStep();
    }, VIEW_MS);
  }
  function toggleView() {
    if (st.mode === 'view') { stopAll(); drawPage(); return; }
    stopAll();
    st.mode = 'view';
    st.page = 1;
    drawPage();
    viewStep();
  }
  // 전체 듣기: 책 한 권 전체 mp3
  function toggleFull() {
    const b = st.book;
    if (!b || !b.full) return;
    if (st.mode === 'full') { stopAll(); drawPage(); return; }
    stopAll();
    st.mode = 'full';
    const bar = st.ov.querySelector('[data-yl-fullbar]');
    bar.hidden = false;
    bindBar(bar, b.seconds, '[data-yl-fplay]', '[data-yl-fseek]', '[data-yl-ftime]');
    au.onended = () => { const pb = bar.querySelector('[data-yl-fplay]'); if (pb) { pb.textContent = '▶'; pb.setAttribute('aria-label', '재생'); } };
    if (au.getAttribute('src') !== b.full) { au.src = b.full; }
    au.currentTime = 0;
    playSrc(b.full);
    drawPage();
    try { bar.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } catch (x) { /* 옛 브라우저 */ }
  }
  function bindBar(bar, seconds, playSel, seekSel, timeSel) {
    const pb = bar.querySelector(playSel);
    const sk = bar.querySelector(seekSel);
    const tm = bar.querySelector(timeSel);
    const dur = () => (isFinite(au.duration) && au.duration > 0 ? au.duration : Number(seconds) || 0);
    const paint = () => {
      if (!bar.isConnected) return;
      sk.max = Math.max(1, Math.round(dur()));
      if (!sk.dataset.drag) sk.value = Math.round(au.currentTime || 0);
      tm.textContent = `${fmt(au.currentTime)} / ${fmt(dur())}`;
      pb.textContent = au.paused ? '▶' : '❚❚';
      pb.setAttribute('aria-label', au.paused ? '재생' : '잠깐 멈춤');
    };
    au.ontimeupdate = paint; au.onloadedmetadata = paint; au.onplay = paint; au.onpause = paint;
    paint();
  }

  /* ---------- 서재 전체 듣기 (재생 목록) ---------- */
  function startPlaylist(t) {
    stopAll();
    const l = list(t).filter((b) => ready(b) && b.full);
    if (!l.length) return;
    st.pl = { t, list: l, i: 0 };
    plPlay();
  }
  function plPlay() {
    const pl = st.pl;
    if (!pl) return;
    const b = pl.list[pl.i];
    au.onended = () => { if (!st.pl) return; if (st.pl.i < st.pl.list.length - 1) { st.pl.i++; plPlay(); } else { au.currentTime = 0; drawPlBar(); } };
    au.src = b.full;
    playSrc(b.full);
    if (st.ov && !st.book) {
      const bar = st.ov.querySelector('[data-yl-plbar]');
      if (bar) bar.hidden = false;
      drawPlBar();
      st.ov.querySelectorAll('.yl-tile.playing').forEach((x) => x.classList.remove('playing'));
      const tl = st.ov.querySelector(`.yl-tile[data-yl-go="${b.key}"]`);
      if (tl) tl.classList.add('playing');
    }
  }
  function drawPlBar() {
    const pl = st.pl;
    const bar = st.ov && st.ov.querySelector('[data-yl-plbar]');
    if (!pl || !bar) return;
    const b = pl.list[pl.i];
    bar.hidden = false;
    bar.innerHTML = `${b.cover ? `<img src="${esc(b.cover)}" alt="" loading="lazy">` : ''}
      <div class="yl-pl-info"><small>${T[pl.t].ko} 전체 듣기 · ${pl.i + 1} / ${pl.list.length}권</small><b>${esc(num(b))} ${esc(b.ko)}</b><span lang="en">${esc(b.title)}</span></div>
      <div class="yl-pl-btns">
        <button type="button" class="yl-ico" data-yl-plprev aria-label="앞 책" ${pl.i <= 0 ? 'disabled' : ''}>⏮</button>
        <button type="button" class="yl-play" data-yl-plplay aria-label="재생">▶</button>
        <button type="button" class="yl-ico" data-yl-plnext aria-label="다음 책" ${pl.i >= pl.list.length - 1 ? 'disabled' : ''}>⏭</button>
        <button type="button" class="yl-ico" data-yl-plstop aria-label="전체 듣기 끄기">✕</button>
      </div>
      <div class="yl-pl-seek"><input type="range" min="0" max="${Math.max(1, Math.round(b.seconds || 1))}" value="0" step="1" data-yl-plseek aria-label="듣는 위치"><span class="yl-time" data-yl-pltime></span></div>`;
    bindBar(bar, b.seconds, '[data-yl-plplay]', '[data-yl-plseek]', '[data-yl-pltime]');
  }
  function stopPlaylist() {
    if (!st.pl) return;
    st.pl = null;
    au.onended = null; au.ontimeupdate = null;
    if (!au.paused) au.pause();
    if (st.ov) {
      const bar = st.ov.querySelector('[data-yl-plbar]');
      if (bar) { bar.hidden = true; bar.innerHTML = ''; }
      st.ov.querySelectorAll('.yl-tile.playing').forEach((x) => x.classList.remove('playing'));
    }
  }

  /* ---------- 입력 ---------- */
  function onClick(e) {
    const t = e.target;
    if (t.closest('[data-yl-close]')) { back(null); return; }
    if (t.closest('[data-yl-shelf]')) { back(st.t); return; }
    const g = t.closest('[data-yl-go]');
    if (g) {
      const k = g.dataset.ylGo;
      if (k === 'nt' || k === 'ot') { if (k !== st.t) go(k, false); return; }
      go(k, true);
      return;
    }
    if (t.closest('[data-yl-prev]')) { turn(-1); return; }
    if (t.closest('[data-yl-next]')) { turn(1); return; }
    if (t.closest('[data-yl-listen]')) { listenPage(); return; }
    if (t.closest('[data-yl-kotog]')) { st.showKo = !st.showKo; drawPage(); return; }
    if (t.closest('[data-yl-auto]')) { toggleAuto(); return; }
    if (t.closest('[data-yl-view]')) { toggleView(); return; }
    if (t.closest('[data-yl-full]')) { toggleFull(); return; }
    if (t.closest('[data-yl-fplay]') || t.closest('[data-yl-plplay]')) { if (au.paused) playSrc(au.getAttribute('src')); else au.pause(); return; }
    if (t.closest('[data-yl-pl]')) { if (st.pl && st.pl.t === st.t) { stopPlaylist(); } else startPlaylist(st.t); return; }
    if (t.closest('[data-yl-plprev]')) { if (st.pl && st.pl.i > 0) { st.pl.i--; plPlay(); } return; }
    if (t.closest('[data-yl-plnext]')) { if (st.pl && st.pl.i < st.pl.list.length - 1) { st.pl.i++; plPlay(); } return; }
    if (t.closest('[data-yl-plstop]')) { stopPlaylist(); }
  }
  function onInput(e) {
    const t = e.target;
    if (t.matches('[data-yl-seek]')) { stopAll(); st.page = Number(t.value) || 1; drawPage(); return; }
    if (t.matches('[data-yl-fseek]') || t.matches('[data-yl-plseek]')) { try { au.currentTime = Number(t.value) || 0; } catch (x) { /* 아직 못 불러옴 */ } }
  }
  function onKey(e) {
    if (!st.ov) return;
    if (e.key === 'Escape') { back(st.book ? st.t : null); return; }
    if (!st.book || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) return;
    if (e.key === 'ArrowLeft') turn(-1);
    if (e.key === 'ArrowRight') turn(1);
  }
  function bindSwipe(ov) {
    let x0 = null, y0 = 0;
    ov.addEventListener('touchstart', (e) => {
      if (!e.target.closest('[data-yl-stage]')) { x0 = null; return; }
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    }, { passive: true });
    ov.addEventListener('touchend', (e) => {
      if (x0 === null) return;
      const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) turn(dx < 0 ? 1 : -1);
    }, { passive: true });
  }

  return { show, hide, sync, go, routeFromHash, _st: st, _au: au };
})();
