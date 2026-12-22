/* YEM 바이블 스토리북 E-북: 책장(#books) · 책(#book/<책>/<쪽 1~20>)
   데이터: storybooks-data.js (1~5권 make_web_books.py, 6~20권 make_public_nt.py)
   책장 넘기기: vendor/page-flip.browser.js (St.PageFlip, MIT)
   화면은 표지와 영어 이야기 12쪽으로 구성해요. 주소와 저장된 진도에는 인쇄본 쪽 번호(1, 3~14)를 유지해요. */
window.BOOKS_UI = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const D = window.STORYBOOKS || { series: [], books: {} };
  const ar = (c) => `<span class="ar">${c}</span>`;
  const chev = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d === 'l' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const store = {
    get(k, d) { try { const v = localStorage.getItem('yem.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('yem.' + k, JSON.stringify(v)); } catch (e) { /* 저장 불가 무시 */ } },
  };
  const person = (id) => (window.PEOPLE_ART && PEOPLE_ART.byId.get(id)) || null;

  /* ---------- 소리 ---------- */
  let voice = null; // 읽어 주는 목소리
  let token = 0;
  const flipAudio = D.flip ? new Audio(D.flip) : null;
  let flipOn = store.get('flipSound', true);
  function flipSound() {
    if (!flipOn || !flipAudio) return;
    try { flipAudio.currentTime = 0; flipAudio.volume = 0.7; flipAudio.play().catch(() => {}); } catch (e) { /* 무시 */ }
  }
  function stopVoice() {
    token++;
    if (voice) { voice.onended = voice.onerror = null; voice.pause(); }
    if ('speechSynthesis' in window) speechSynthesis.cancel();
    document.querySelectorAll('.eb-speaking').forEach((e) => e.classList.remove('eb-speaking'));
  }
  /* 여러 소리를 차례로: [{src, text, lang}] */
  function playList(list, el, onEnd) {
    if (!R.audio.paused) R.audio.pause();
    vwPauseAll();
    stopVoice();
    const my = token;
    if (window.onVoicePlay && list[0]) window.onVoicePlay(list[0].text);
    if (el) el.classList.add('eb-speaking');
    let i = 0;
    const finish = () => { if (my !== token) return; if (el) el.classList.remove('eb-speaking'); if (onEnd) onEnd(); };
    const next = () => {
      if (my !== token) return;
      if (i >= list.length) return finish();
      const it = list[i++];
      const after = () => (document.visibilityState === 'hidden' ? next() : setTimeout(next, 450)); // 잠금 화면에선 쉬지 않고 바로 (타이머가 잠들어요)
      const fallback = () => {
        if (my !== token) return;
        if (!('speechSynthesis' in window)) return after();
        const u = new SpeechSynthesisUtterance(it.text);
        u.lang = it.lang; u.rate = it.slow ? 0.65 : 0.95;
        u.onend = after; u.onerror = after;
        speechSynthesis.speak(u);
      };
      if (!voice) voice = new Audio();
      voice.onended = after;
      voice.onerror = fallback;
      voice.src = it.src;
      voice.play().catch(fallback);
    };
    next();
  }

  /* ---------- 쪽 → 읽을 내용 ---------- */
  const storyPages = (b) => [1, ...b.pages.map((p) => p.n)];
  function readerPage(b, original) {
    const pages = storyPages(b);
    const i = pages.findIndex((n) => n >= original);
    return i < 0 ? pages.length : i + 1;
  }
  function readable(b, num) {
    if (num === 1) return { au: b.titleAudio, en: b.title, people: b.coverPeople };
    const p = b.pages.find((x) => x.n === num);
    return p ? { au: p.audio, en: p.en, people: p.people, slow: p.audio.slow } : null;
  }
  const enList = (r) => [{ src: r.au['en-f'], text: r.en, lang: 'en-US' }, { src: r.au['en-m'], text: r.en, lang: 'en-US' }];
  // 드라마식 낭독(해설자 + 등장인물 목소리)이 있으면 그것으로, 없으면 영어 여 → 남
  // 목소리 고르기: 'native' 원어민 드라마 · 'yh' 슈퍼스타 윤희쌤 목소리 (그 쪽에 있을 때만)
  let voicePick = store.get('voice', 'native');
  const storyList = (r) => {
    if (voicePick === 'yh' && r.au && r.au.yh) return [{ src: r.au.yh, text: r.en, lang: 'en-US' }];
    return r.au && r.au.drama ? [{ src: r.au.drama, text: r.en, lang: 'en-US' }] : enList(r);
  };
  const hasYh = (b) => !!((b.titleAudio && b.titleAudio.yh) || b.pages.some((p) => p.audio && p.audio.yh));

  /* 2026 대림절 영상은 그대로 보관하고 2027 영어 가로판은 별도의 경로에서 재생해요. */
  function videoAssets(bk, advent) {
    const base = `assets/books/nt2027/NT${bk.padStart(2, '0')}`;
    return advent
      ? { src: `assets/books/b${bk}/video-en.mp4`, poster: `assets/books/b${bk}/banner.webp` }
      : { src: base + '_en.mp4', poster: base + '_en.webp' };
  }
  function videoHeading(group, advent = false) {
    return `<p class="vw-k" lang="en">${advent ? 'ADVENT 2026' : 'NEW TESTAMENT 2027'} · ENGLISH</p>
      <h2 tabindex="-1">${esc(group.title)} <em>5편 이어 보기</em></h2>
      <p class="vw-lead">Book ${group.first}부터 Book ${group.last}까지 차례로 재생해요. 보고 싶은 책을 누르면 그 영상부터 시작해요.</p>`;
  }
  function videoChips(group, cur) {
    return group.series.map(({ bk }) => `<li><button type="button" class="vw-chip ${bk === cur ? 'on' : ''}" data-vw-pick="${bk}" aria-pressed="${bk === cur}">
      <img src="${D.books[bk].ebook[0]}" alt="" loading="lazy"><b>Book ${bk}</b><small>${esc(D.books[bk].ko)}</small></button></li>`).join('');
  }
  function videoNow(bk) {
    return `▶ 지금 <b>Book ${bk}</b> <span>${esc(D.books[bk].ko)}</span> · <span class="vw-now-l">English</span>`;
  }
  // Keep player controls below the English caption band, including full screen.
  function bindVideoBar(player) {
    const video = player.querySelector('video');
    const bar = player.querySelector('.vw-controls');
    const button = bar.querySelector('.vw-toggle');
    const mute = bar.querySelector('.vw-mute');
    const seek = bar.querySelector('.vw-seek');
    const time = bar.querySelector('time');
    const volume = bar.querySelector('.vw-volume');
    const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    const toggle = () => { if (video.paused) video.play().catch(() => {}); else video.pause(); };
    const tick = () => {
      const duration = Number.isFinite(video.duration) ? video.duration : 0;
      const now = video.currentTime;
      const elapsed = clock(now);
      seek.disabled = !duration;
      seek.max = duration || 1;
      seek.value = now;
      const label = duration ? `${elapsed} / ${clock(duration)}` : elapsed;
      if (time.textContent !== label) {
        time.textContent = label;
        seek.setAttribute('aria-valuetext', label);
      }
    };
    const state = () => {
      button.textContent = video.paused ? '▶' : '❚❚';
      button.setAttribute('aria-label', video.paused ? '재생' : '일시 정지');
      const muted = video.muted || video.volume === 0;
      mute.textContent = muted ? '🔇' : '🔊';
      mute.setAttribute('aria-label', muted ? '소리 켜기' : '음소거');
      volume.value = muted ? 0 : video.volume;
      tick();
    };
    for (const event of ['play', 'pause', 'volumechange', 'emptied', 'loadedmetadata', 'ended']) video.addEventListener(event, state);
    video.addEventListener('timeupdate', tick);
    button.addEventListener('click', toggle);
    video.addEventListener('click', toggle);
    seek.addEventListener('input', () => { video.currentTime = Number(seek.value); });
    mute.addEventListener('click', () => {
      video.muted = !video.muted && video.volume > 0;
      if (!video.volume) video.volume = 1;
    });
    volume.addEventListener('input', () => { video.muted = false; video.volume = Number(volume.value); });
    player.addEventListener('keydown', (event) => {
      if (event.target.matches('button,input')) return;
      if (event.key === ' ') { event.preventDefault(); toggle(); }
    });
    video.controls = false;
    player.classList.add('vw-captioned');
    bar.hidden = false;
    state();
  }
  function videoBox(kind, bk, { chooseGroup = false, advent = false } = {}) {
    const one = kind === 'one';
    const group = bk ? groupOf(bk) : groups[0];
    const cur = one ? bk : group.first;
    const media = videoAssets(cur, advent);
    const picker = chooseGroup ? `<div class="vw-groups" role="group" aria-label="영상 묶음 고르기">
      ${groups.map((g) => `<button type="button" data-vw-group="${g.first}" aria-pressed="${g === group}">${g.range}</button>`).join('')}
    </div>` : '';
    const head = one
      ? `<p class="vw-k" lang="en">${advent ? 'ADVENT 2026' : 'NEW TESTAMENT 2027'} · ENGLISH</p><h2>Book ${bk} <em>영상으로 보기</em></h2>
         <p class="vw-lead">책 속 장면을 보면서 등장인물의 목소리를 들어 보세요. 영어 자막을 보며 한 문장씩 따라 해 봐요.</p>`
      : videoHeading(group, advent);
    return `
      <section class="vw-box ${one ? 'vw-one' : 'vw-all'}" data-vw="${kind}" data-bk="${cur}" data-edition="${advent ? 'advent' : 'nt2027'}" ${one ? 'hidden' : ''} ${chooseGroup ? 'id="sb-videos"' : ''} aria-label="${one ? `Book ${bk} 영상` : '5편 한 번에 보기'}">
        ${picker}
        <div class="vw-head">${head}</div>
        <div class="vw-player">
          <video controls controlslist="nodownload" disablepictureinpicture oncontextmenu="return false" playsinline preload="none" poster="${media.poster}" src="${media.src}" lang="en"></video>
          ${advent ? '' : `<div class="vw-controls" hidden>
            <button type="button" class="vw-toggle" aria-label="재생">▶</button>
            <input class="vw-seek" type="range" aria-label="영상 재생 위치" min="0" max="1" value="0" step="0.1" disabled>
            <time>0:00</time>
            <button type="button" class="vw-mute" aria-label="음소거">🔊</button>
            <input class="vw-volume" type="range" aria-label="음량" min="0" max="1" value="1" step="0.05">
            <button type="button" class="vw-expand" aria-label="전체 화면" data-vw-full>⛶</button>
          </div>`}
        </div>
        <button type="button" class="vw-full" data-vw-full>⛶ 화면 가득 크게 보기${one ? '' : ' · 5편 계속 이어져요'}</button>
        ${one ? '' : `<p class="vw-now" aria-live="polite">${videoNow(cur)}</p>
          <ol class="vw-chips">${videoChips(group, cur)}</ol>`}
        <div class="vw-help">
          <img src="assets/yunhee/guide/yay.webp" alt="" width="54" height="80" loading="lazy">
          <div><b>이렇게 보세요 😊</b>
            <ul>
              <li>${one ? '화면 가득 크게 보기를 누르면 영상이 전체 화면으로 재생돼요.' : '전체 화면으로 보면 다음 편도 큰 화면으로 이어져요.'}</li>
              <li>영어 자막을 보며 <b>한 문장씩 따라 말해 보세요!</b></li>
              <li>휴대폰에서는 와이파이로 보는 걸 추천해요.</li>
              ${one ? '<li>단어를 보려면 위에서 📖 E-북으로 보기를 눌러 주세요.</li>' : ''}
            </ul>
            <small>그림과 목소리는 AI 도구의 도움을 받아 만들었어요. Scripture: NIV</small></div>
        </div>
      </section>`;
  }
  function vwLoad(box, bk, auto) {
    box.dataset.bk = bk;
    // 같은 <video> 를 그대로 쓰고 주소만 바꿔요 → 전체 화면으로 보던 중이면 다음 편도 전체 화면 그대로 (2026-11-29)
    const old = box.querySelector('.vw-player video');
    const media = videoAssets(bk, box.dataset.edition === 'advent');
    if (old) {
      const wasFull = old.webkitDisplayingFullscreen;
      old.poster = media.poster;
      old.preload = auto ? 'auto' : 'none';
      old.src = media.src;
      if (auto) {
        const p = old.play();
        if (p && p.catch) p.catch(() => {});
        if (wasFull && old.webkitEnterFullscreen) { try { old.webkitEnterFullscreen(); } catch (e) { /* 아이폰: 안 되면 그냥 이어서 */ } }
      }
    }
    box.querySelectorAll('.vw-chip').forEach((c) => {
      const on = c.dataset.vwPick === bk;
      c.classList.toggle('on', on);
      c.setAttribute('aria-pressed', String(on));
    });
    const now = box.querySelector('.vw-now');
    if (now) now.innerHTML = videoNow(bk);
  }
  function vwPauseAll(except) {
    document.querySelectorAll('.vw-box video').forEach((v) => { if (v !== except) v.pause(); });
  }
  document.addEventListener('click', (e) => {
    const choice = e.target.closest('[data-vw-group], [data-vw-start]');
    if (choice) {
      const box = document.getElementById('sb-videos');
      const start = choice.dataset.vwStart;
      const group = groupOf(start || choice.dataset.vwGroup);
      if (!box || !group || (!start && group === groupOf(box.dataset.bk))) return;
      vwPauseAll();
      box.querySelectorAll('[data-vw-group]').forEach((btn) => btn.setAttribute('aria-pressed', String(btn.dataset.vwGroup === group.first)));
      box.querySelector('.vw-head').innerHTML = videoHeading(group);
      box.querySelector('.vw-chips').innerHTML = videoChips(group, group.first);
      vwLoad(box, group.first, !!start);
      if (start) {
        box.querySelector('h2').focus({ preventScroll: true });
        box.querySelector('.vw-player').scrollIntoView({ block: 'center' });
      }
      return;
    }
    const sw = e.target.closest('[data-vw-view]');
    if (sw) {
      const video = sw.dataset.vwView === 'video';
      document.querySelectorAll('.vw-sw').forEach((x) => { const on = x === sw; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      const wrap = document.querySelector('.eb-wrap');
      const one = document.querySelector('.vw-one');
      if (wrap) wrap.hidden = video;
      if (one) one.hidden = !video;
      vwPauseAll();
      return;
    }
    const fb = e.target.closest('[data-vw-full]');
    if (fb) { // 영상 칸 전체를 크게: 다음 편으로 바뀌어도 작아지지 않아요
      const box = fb.closest('.vw-box');
      const pl = box.querySelector('.vw-player');
      const v = pl.querySelector('video');
      if (document.fullscreenElement === pl) { document.exitFullscreen(); return; }
      if (document.webkitFullscreenElement === pl) { document.webkitExitFullscreen(); return; }
      if (v && v.paused) { const p = v.play(); if (p && p.catch) p.catch(() => {}); }
      if (pl.requestFullscreen) pl.requestFullscreen().catch(() => { if (v && v.webkitEnterFullscreen) v.webkitEnterFullscreen(); });
      else if (pl.webkitRequestFullscreen) pl.webkitRequestFullscreen();
      else if (v && v.webkitEnterFullscreen) v.webkitEnterFullscreen();
      return;
    }
    const pk = e.target.closest('[data-vw-pick]');
    if (pk) { const box = pk.closest('.vw-box'); vwPauseAll(); vwLoad(box, pk.dataset.vwPick, true); }
  });
  document.addEventListener('play', (e) => { if (e.target.closest && e.target.closest('.vw-box')) { vwPauseAll(e.target); stopVoice(); } }, true);
  document.addEventListener('ended', (e) => { // 5편 이어 보기: 다음 편으로
    const box = e.target.closest && e.target.closest('.vw-all');
    if (!box) return;
    const group = groupOf(box.dataset.bk);
    if (!group) return;
    const i = group.series.findIndex((s) => s.bk === box.dataset.bk);
    const next = group.series[i + 1];
    if (next) vwLoad(box, next.bk, true);
  }, true);

  /* ---------- 책장 ---------- */
  const GROUP_SIZE = 5;
  const groupTitles = ['예수님 탄생 이야기', '예수님의 어린 시절과 첫 사역', '예수님의 가르침과 기적', '예수님이 보여 주신 사랑'];
  const groups = groupTitles.map((title, i) => {
    const series = D.series.slice(i * GROUP_SIZE, (i + 1) * GROUP_SIZE);
    if (!series.length) return null;
    const first = series[0].bk;
    const last = series[series.length - 1].bk;
    return { title, series, first, last, range: `${first}–${last}권` };
  }).filter(Boolean);
  const groupOf = (bk) => groups.find((g) => g.series.some((s) => s.bk === String(bk)));

  function shelfItems(series, advent = false) {
    const items = series.map((s) => {
      const b = D.books[s.bk];
      const pill = `<span class="sb-pill">Book ${s.bk}</span>`;
      if (!s.ready || !b) {
        return `<div class="sb-shelf-item soon"><div class="sb-cover-wrap sb-cover-soon">${pill}<span>📖<br>${esc(s.date)}<br>준비 중</span></div>
          <b lang="en">${esc(s.title)}</b><small>${esc(s.ko)}</small></div>`;
      }
      return `<a class="sb-shelf-item" href="#book/${s.bk}${advent ? '/1/advent' : ''}">
        <span class="sb-cover-wrap real"><img src="${b.ebook[0]}" alt="Book ${s.bk} ${esc(s.title)} · ${esc(s.ko)} 표지" loading="lazy"></span>
        <span class="sb-meta"><span class="sb-no">BOOK ${s.bk}</span><b lang="en">${esc(s.title)}</b><small>${esc(s.ko)} · ${esc(b.source.ko)}</small></span></a>`;
    }).join('');
    return `<section class="sb-shelf">${items}</section>`;
  }
  function shelfBanner(home) {
    return `
      <section class="sb-banner big" aria-label="YEM 바이블 스토리북">
        <img class="sb-banner-img" src="assets/books/banner-nativity.webp" alt="마구간 구유에 누운 아기 예수님과 기도하는 마리아와 요셉" width="900" height="768" fetchpriority="high">
        <div class="sb-banner-t">
          <p class="sb-banner-k sb-imprint"><img src="assets/books/nt2027/shine-backing.svg" alt="YEM"> BIBLE STORY BOOKS</p>
          <h1 class="sb-banner-big">YEM 바이블<br><em>스토리북</em></h1>
          <p class="sb-banner-q" lang="en">“There, baby Jesus was born!”</p>
          <p class="sb-banner-ko">“아기 예수님이 태어나셨어요!”</p>
          ${home ? '<p class="sb-banner-pill">✨ 예수님 탄생 이야기 <em>5권</em></p>' :
            `<a class="sb-banner-pill sb-new-edition" href="2027/">${document.documentElement.classList.contains('lang-en') ? '2027 New Edition' : '2027 신간 교재 소개'} ${ar('→')}</a>`}
        </div>
      </section>`;
  }
  function followButton() {
    return `<button class="sb-play-group sb-follow" type="button" data-radio="en" data-all-books data-follow>
      <span aria-hidden="true">📖</span> 신약 1–${D.series.length}권 E-북 이어 듣기
      <small>영어 낭독에 맞춰 책장이 자동으로 넘어가요</small>
    </button>`;
  }
  function renderShelf() {
    const ready = D.series.filter((s) => s.ready).length;
    return `${shelfBanner(false)}
      ${followButton()}
      <nav class="sb-jump" aria-label="신약 책장 바로가기">
        ${groups.map((g) => `<button type="button" data-shelf-jump="${g.first}">${g.range}</button>`).join('')}
      </nav>
      ${groups.map((g) => `
        <section class="sb-group" id="sb-group-${g.first}" aria-labelledby="sb-title-${g.first}">
          <div class="sb-group-head">
            <div><p class="bp-kicker">신약 ${g.range}</p><h2 id="sb-title-${g.first}" tabindex="-1">${g.title}</h2></div>
            <div class="sb-group-actions">
              <button type="button" class="sb-play-group" data-radio="en" data-from="${g.first}" aria-label="신약 ${g.range} 이어 듣기">▶ 5권 이어 듣기</button>
              <button type="button" class="sb-play-group sb-watch-group" data-vw-start="${g.first}" aria-controls="sb-videos" aria-label="신약 ${g.range} 영상 이어 보기">🎬 5편 이어 보기</button>
            </div>
          </div>
          ${shelfItems(g.series)}
        </section>`).join('')}
      ${radioHTML(null)}
      ${videoBox('all', null, { chooseGroup: true })}
      <details class="sb-advent" open>
        <summary>2026 대림절 영상 · 1–5주차</summary>
        ${videoBox('all', null, { advent: true })}
      </details>
      <section class="sb-intro">
        <div><p class="bp-kicker">New Testament · Bible Stories</p>
          <h2>신약 스토리북 ${ready}권</h2>
          <p>표지부터 열두 장면까지 영어로 읽는 그림책이에요. 해설자와 <b>등장인물마다 다른 원어민 목소리</b>로 실감 나게 읽어 줘요.<br>
          책장은 <b>오른쪽 · 왼쪽 동그라미</b>를 눌러 넘기고, <b>자동 넘기기</b>를 켜면 저절로 넘어가요.</p></div>
        <div class="sb-intro-act"><a class="btn" href="#books/about">스토리북 소개 보기 ${ar('→')}</a><span class="sb-ready">지금 읽을 수 있어요 · ${ready}권</span></div>
      </section>`;
  }

  /* ---------- 책마다 맨 위 배너 (그 책의 대표 장면) ---------- */
  const BANNER_PAGE = { 1: 10, 2: 13, 3: 5, 4: 13, 5: 7 };
  function bookBanner(b) {
    const p = b.pages.find((x) => x.n === (b.bannerPage || BANNER_PAGE[b.bk])) || b.pages[0];
    const q = (s) => String(s || '').replace(/^["“](.*)["”]$/, '$1');
    return `
      <section class="sb-banner book big" aria-label="Book ${b.bk} ${esc(b.title)}">
        <img class="sb-banner-img" src="assets/books/b${b.bk}/banner.webp" alt="" width="900" height="768" fetchpriority="high">
        <div class="sb-banner-t">
          <p class="sb-banner-k">BOOK ${b.bk} · ${esc(b.source.short || 'NEW TESTAMENT')}</p>
          <h1 class="sb-banner-big"><em>Book ${b.bk}</em><br>${esc(b.ko)}</h1>
          <p class="sb-banner-q" lang="en">“${esc(q(p.en))}”</p>
          <p class="sb-banner-pill" lang="en">📖 ${esc(b.title)}</p>
        </div>
      </section>`;
  }

  /* ---------- E-북 ---------- */
  function renderBook(b, advent) {
    const originals = storyPages(b);
    const pages = originals.map((n, i) => {
      const src = b.ebook[n - 1];
      const text = readable(b, n).en;
      return `<div class="eb-page" lang="en" data-original="${n}" ${i === 0 ? 'data-density="hard"' : ''}><img src="${src}" alt="${esc(text)}" ${i < 4 ? '' : 'loading="lazy"'} draggable="false"></div>`;
    }).join('');
    const words = b.words.map((w, i) => `<button type="button" class="sb-word" data-word="${i}">
      <b lang="en">${esc(w.en)}</b><span class="ipa">/${esc(w.ipa)}/</span><span class="ko">${esc(w.ko)}</span></button>`).join('');
    const nextBook = advent && b.bk === '5' ? null : D.books[String(Number(b.bk) + 1)];
    return `
      <a class="back sb-back" href="#books">${ar('←')} 스토리북 책장</a>
      ${bookBanner(b)}
      <div class="vw-switch" role="group" aria-label="보는 방법 고르기">
        <button type="button" class="vw-sw on" data-vw-view="book" aria-pressed="true"><span>📖</span><b>E-북으로 보기</b><small>영어 이야기 한 장씩 따라 읽기</small></button>
        <button type="button" class="vw-sw" data-vw-view="video" aria-pressed="false"><span>🎬</span><b>영상으로 보기</b><small>${advent ? '2026 대림절 영상' : '2027 영어판 · 가로 영상'}</small></button>
      </div>
      ${videoBox('one', b.bk, { advent })}
      <section class="eb-wrap">
        ${followButton()}
        <div class="eb-stage at-cover">
          <button type="button" class="eb-hint" data-hint-next aria-label="책 펼치기">
            <span class="eb-hint-ico" aria-hidden="true">📖</span>
            <b>E-북으로 읽어요!</b>
            <span>오른쪽 <i>›</i> 를 누르거나 책장을 넘기면<br>한 장씩 넘기며 읽을 수 있어요</span>
            <em>🎭 원어민이 영어로 읽어 줘요</em>
            <strong>책 펼치기 →</strong>
          </button>
          <button type="button" class="eb-arrow left" data-flip="prev" aria-label="이전 쪽">${chev('l')}</button>
          <div class="eb-book" id="eb-book" style="--ratio:${b.pageW}/${b.pageH}">${pages}</div>
          <button type="button" class="eb-arrow right" data-flip="next" aria-label="다음 쪽">${chev('r')}</button>
        </div>
        ${hasYh(b) ? `<div class="eb-voice" role="group" aria-label="목소리 고르기">
          <span class="eb-voice-l">목소리</span>
          <button type="button" class="eb-vbtn ${voicePick !== 'yh' ? 'on' : ''}" data-voice="native" aria-pressed="${voicePick !== 'yh'}">🎭 원어민 드라마</button>
          <button type="button" class="eb-vbtn yh ${voicePick === 'yh' ? 'on' : ''}" data-voice="yh" aria-pressed="${voicePick === 'yh'}"><img src="assets/yunhee/guide/yay.webp" alt="" width="34" height="50">슈퍼스타 윤희쌤 목소리</button>
        </div>` : ''}
        <div class="eb-bar">
          <span class="eb-count" id="eb-count">1 / ${originals.length}</span>
          <div class="eb-tools" id="eb-read">
            <button type="button" class="listen-btn" data-say="story"><span>🎭</span>이야기 듣기</button>
            <button type="button" class="mini-btn" data-say="en">🔊 영어 <small>여·남</small></button>
            <button type="button" class="mini-btn" data-say="slow">🐢 천천히</button>
          </div>
          <div class="eb-tools">
            <button type="button" class="ghost sm eb-toggle" data-mode="auto" aria-pressed="false">▶ 자동 넘기기</button>
            <button type="button" class="ghost sm eb-toggle" data-mode="listen" aria-pressed="false">🎧 처음부터 끝까지 듣기</button>
            <button type="button" class="ghost sm eb-toggle ${flipOn ? 'on' : ''}" data-mode="sound" aria-pressed="${flipOn}">${flipOn ? '🔔 넘기는 소리 켜짐' : '🔕 넘기는 소리 꺼짐'}</button>
          </div>
        </div>
        <div class="eb-under">
          <div id="eb-people"></div>
        </div>
      </section>
      ${videoBox('all', b.bk, { advent })}
      ${radioHTML(b.bk)}
      <section class="eb-down">
        <a class="btn" href="${b.mp3}" download="${b.mp3.split('/').pop()}">⬇ 전체 음성 MP3 받기</a>
        ${b.pdf ? `<a class="btn alt" href="${b.pdf}" download="${b.pdf.split('/').pop()}">🖨️ 인쇄용 PDF 받기</a>` : ''}
        <small>MP3: 쪽마다 책장 넘기는 소리 → 영어 이야기 낭독(해설 + 등장인물 목소리) · 외울 말씀까지 ·
          PDF: A4 가로 양면 인쇄 → 반으로 접어 가운데를 스테이플러로 묶어요 <b class="eb-wip">작업 중 · 완성 전</b></small>
      </section>
      ${bookDetail(b)}
      <details class="card eb-words"><summary>📝 이 책의 단어 ${b.words.length}개 <small>(누르면 영어로 들려줘요)</small></summary><div class="sb-words">${words}</div></details>
      <nav class="sb-nav"><a class="ghost sm" href="#books">${ar('←')} 책장</a>
        ${nextBook ? `<a class="btn sm" href="#book/${nextBook.bk}${advent ? '/1/advent' : ''}">Book ${nextBook.bk} 읽으러 가기 ${ar('→')}</a>` : ''}</nav>`;
  }


  /* ---------- 스토리북 소개 (#books/about) ---------- */
  /* ---------- 스토리북 상세 소개 (#books/about) · 상품 상세페이지처럼 ---------- */
  const WEEKS = { 1: '11/29 · 대림절 1주 · 소망', 2: '12/6 · 대림절 2주 · 평화', 3: '12/13 · 대림절 3주 · 기쁨', 4: '12/20 · 대림절 4주 · 사랑', 5: '12/27 · 성탄 후 주일' };
  const AB = 'assets/books/about/';
  const yhSay = (pic, html, r) => `<div class="pd-say ${r ? 'r' : ''}"><img src="assets/yunhee/guide/${pic}.webp" alt=""><p><b>슈퍼스타 윤희쌤</b>${html}</p></div>`;
  const zoom = (src, alt, cls = '') => `<button type="button" class="pd-zoom ${cls}" data-zoom="${src}" aria-label="${esc(alt)} 크게 보기"><img src="${src}" alt="${esc(alt)}" loading="lazy"><span class="pd-zoom-ico" aria-hidden="true">⤢</span></button>`;

  function renderAbout() {
    const list = D.series.filter((s) => s.ready && D.books[s.bk]).map((s) => D.books[s.bk]);
    const wordsN = list.reduce((n, b) => n + b.words.length, 0);
    const scenes = list.reduce((n, b) => n + b.pages.length, 0);
    const series = (b) => `
      <article class="pd-book">
        <a class="pd-book-cover" href="#book/${b.bk}"><img src="${b.ebook[0]}" alt="Book ${b.bk} 표지" loading="lazy"></a>
        <div class="pd-book-t">
          <p class="pd-book-no">BOOK ${b.bk} · ${esc(b.source.ko)}</p>
          <h3 lang="en">${esc(b.title)}</h3>
          <p class="pd-book-sub">${esc(b.ko)}</p>
          <blockquote lang="en">“${esc(b.verse.en)}”<cite>${esc(b.verse.enRef)}</cite></blockquote>
          <p class="pd-book-meta">${WEEKS[b.bk] ? `<span>🗓️ ${WEEKS[b.bk]}</span>` : ''}<span>🖼️ ${b.pages.length}장면</span><span>🔤 단어 ${b.words.length}</span></p>
          <div class="pd-book-btns"><a class="btn sm" href="#book/${b.bk}">📖 E-북 읽기</a><a class="ghost sm" href="#book/${b.bk}" data-goto-detail="${b.bk}">상세 보기 →</a></div>
        </div>
        ${zoom(`assets/books/b${b.bk}/sheet.webp`, `Book ${b.bk} 한 장으로 읽기`, 'pd-book-sheet')}
      </article>`;
    const inside = [['b1_01', '1쪽 · 표지', '신약 · 책 번호 · 성경 출처'], ['b1_02', '2쪽 · 단어', '발음기호 · 한국어 뜻'], ['b1_05', '3~14쪽 · 이야기', '그림 한 장, 영어 한 문장'],
      ['b1_15', '15~16쪽 · 한국어', '작은 그림과 한국어 풀이로 복습'], ['b1_17', '17쪽 · 암송 · 쓰기', 'NIV · 따라 쓰기 5줄'], ['b1_18', '18쪽 · 퀴즈 · 기도', '인물 · 그림 퀴즈 3문제 · 기도'],
      ['b1_19', '19쪽 · 색칠', '암송 말씀과 이어지는 색칠 도안'], ['b1_20', '20쪽 · 뒷표지', '다섯 권 이야기 · 영어예배 안내 · QR']]
      .map(([f, t, d]) => `<figure>${zoom(AB + f + '.webp', t)}<figcaption><b>${t}</b><span>${d}</span></figcaption></figure>`).join('');
    return `
      <section class="pd-hero">
        <a class="back pd-back" href="#books">${ar('←')} 스토리북 책장</a>
        <p class="pd-k">YEM BIBLE STORY BOOKS · NEW TESTAMENT</p>
        <h1><span lang="en">New Testament Story Books</span>신약 스토리북 ${list.length}권</h1>
        <p class="pd-lead">인천영락교회 영어예배부가 성경 말씀으로 새로 쓰고 그린 어린이 영어 성경 이야기책</p>
        <img class="pd-mock" src="${AB}mockup.webp" alt="인쇄한 예수님 탄생 이야기 5권이 나무 책상 위에 부채꼴로 놓인 모습" width="1400" height="933" fetchpriority="high">
        <ul class="pd-badges"><li>📖 성경 그대로 <small>NIV</small></li><li>🌏 영어 · 한국어 <small>English · 한국어</small></li><li>🎨 쪽마다 새 그림 <small>${scenes}장면</small></li><li>✏️ 쓰기 · 퀴즈 · 색칠 <small>권마다 20쪽</small></li></ul>
        <div class="pd-cta"><a class="hud-go" href="#book/${list[0] ? list[0].bk : 1}">📖 Book 1부터 읽기</a><a class="pd-ghost" href="#pd-series" data-pd-jump>${list.length}권 자세히 보기 ↓</a></div>
      </section>

      <section class="pd-spec" aria-label="제품 정보">
        <div><b>${list.length}</b><span>권 시리즈</span></div><div><b>20</b><span>쪽 · 권마다</span></div><div><b>${scenes}</b><span>장면 그림</span></div>
        <div><b>2</b><span>개 언어</span></div><div><b>${wordsN}</b><span>핵심 단어</span></div><div><b>A5</b><span>중철 · 컬러</span></div>
      </section>

      <section class="pd-sec">
        <p class="pd-k">WHY YEM BOOKS</p>
        <h2>성경을 잘 모르는 아이도<br><em>그림 한 장</em>으로 이야기를 기억해요</h2>
        <p class="pd-p">한 쪽에 그림 한 장, 영어 한 문장. 영어를 처음 배우는 유치 · 초등 아이도 혼자 읽을 수 있게 만들었어요.</p>
        ${yhSay('heart', '성경을 잘 몰라도 괜찮아요! 그림만 봐도 이야기가 떠오르도록 <b>표정 하나, 눈길 하나</b>까지 꼼꼼히 골랐답니다 😊')}
        <div class="pd-feat">
          <article><span>📖</span><b>성경을 따라 읽어요</b><p>예수님의 탄생부터 가르침과 기적까지 복음서 이야기를 만나요. 암송 구절은 NIV 영어 성경에서 골랐어요.</p></article>
          <article><span>🌏</span><b>영어 · 한국어로 함께</b><p>영어를 가장 크게, 한국어 풀이는 책 뒤쪽에 따로 모았어요.</p></article>
          <article><span>😊</span><b>표정이 살아 있는 그림</b><p>110명의 YEM 성경 인물이 놀라고, 웃고, 기도해요. 누가 누구에게 말하는지 시선까지 맞췄어요.</p></article>
          <article><span>✏️</span><b>읽고, 쓰고, 기도해요</b><p>단어장 · 따라 쓰기 · 그림 퀴즈 · 색칠 · 기도로 한 권을 끝까지 즐겨요.</p></article>
        </div>
      </section>

      <section class="pd-sec dark" id="pd-series">
        <p class="pd-k">THE SERIES · ${list.length} BOOKS</p>
        <h2>신약 이야기 <em>다섯 권씩 만나요</em></h2>
        <p class="pd-p">책마다 <b>한 장으로 읽는 전체 이야기</b>가 있어요. 그림을 누르면 영어 · 한국어 전체 글과 암송 말씀, 기도를 크게 볼 수 있어요.</p>
        ${groups.map((g) => `<h3 class="sb-series-title">신약 ${g.range} · ${g.title}</h3>
          <div class="pd-books">${g.series.filter((s) => s.ready && D.books[s.bk]).map((s) => series(D.books[s.bk])).join('')}</div>`).join('')}
      </section>

      <section class="pd-sec">
        <p class="pd-k">INSIDE A BOOK</p>
        <h2>인쇄용 소책자 20쪽, <em>이렇게 구성돼요</em></h2>
        ${yhSay('surprise', '얇아 보여도 한 권에 이만큼 들어 있어요! 단어 · 따라 쓰기 · 퀴즈 · 기도 · 색칠까지 <b>꽉꽉!</b>', true)}
        <div class="pd-inside">${inside}</div>
        <p class="pd-note">A4를 반으로 접은 A5 크기 · 가운데 스테이플러 제본 · 컬러 인쇄</p>
      </section>

      <section class="pd-sec soft">
        <p class="pd-k">2 LANGUAGES</p>
        <h2>한 문장을 <em>영어와 한국어</em>로</h2>
        <div class="pd-lang">
          <figure>${zoom(AB + 'b3_16.webp', '한국어로 읽어요 쪽')}<figcaption>한국어로 읽어요 — 그림 순서를 따라 한국어 풀이</figcaption></figure>
          <div class="pd-lang-t">
            <div><b lang="en">English</b><span>쉬운 영어 한 문장 · 단어마다 발음기호</span></div>
            <div><b>한국어</b><span>쉬운 우리말 풀이 · 뜻이 끊기지 않는 줄바꿈</span></div>
            ${yhSay('cheer', '영어 한 문장을 원어민 목소리로 듣고, 한국어로 뜻을 확인해요 ✨')}
          </div>
        </div>
      </section>

      <section class="pd-sec">
        <p class="pd-k">MORE TOGETHER</p>
        <h2>책과 <em>함께 쓰는 자료</em></h2>
        <div class="pd-more">
          <article>${zoom(AB + 'big1_04.webp', '교사용 큰 책')}<b>교사용 큰 책 · 슬라이드</b><p>A4 가로로 크게 인쇄하거나 화면에 띄워요. 소책자와 쪽 번호가 같아 함께 펴고 읽어요.</p></article>
          <article><a class="pd-more-img" href="#book/1"><img src="${list[0] ? list[0].ebook[0] : ''}" alt="" loading="lazy"><span>▶ E-BOOK</span></a><b>홈페이지 E-북 · 원어민 음성</b><p>QR을 찍으면 책장을 넘기며 해설과 등장인물마다 다른 원어민 목소리로 들어요.</p></article>
          <article><span class="pd-cards"><img src="${AB}card_000.webp" alt="" loading="lazy"><img src="${AB}card_097.webp" alt="" loading="lazy"></span><b>YEM 성경 인물 카드 110장</b><p>구약은 금색, 신약은 파란색. 앞면은 3개국어 이름, 뒷면은 성경 구절과 이야기 풀이예요.</p></article>
          <article><span class="pd-stk">${[1, 2, 3, 4, 5].map((n) => `<img src="${AB}stk${n}.webp" alt="" loading="lazy">`).join('')}</span><b>모으는 재미 · 원형 스티커</b><p>권마다 표지 그림 스티커를 붙이며 다섯 권을 모아요.</p></article>
        </div>
      </section>

      <section class="pd-sec soft">
        <p class="pd-k">SCHEDULE</p>
        <h2>2026 대림절 · <em>매주 주일 한 권</em></h2>
        <ol class="pd-sched">${list.filter((b) => WEEKS[b.bk]).map((b) => `<li><a href="#book/${b.bk}/1/advent"><img src="${b.ebook[0]}" alt="" loading="lazy"><b>Book ${b.bk}</b><span>${WEEKS[b.bk]}</span></a></li>`).join('')}</ol>
        ${yhSay('armup', '주일 오후 2시, <b>2층 다윗홀</b>에서 만나요! 찬양하고, 읽고, 함께 기도해요 🙌', true)}
      </section>

      <section class="pd-maker">
        <img src="assets/yunhee/guide/pray.webp" alt="">
        <div><p class="pd-k">MADE WITH LOVE</p><h2>만든 사람 · 슈퍼스타 윤희쌤</h2>
          <p>YEM 영어예배부 찬양팀 리더예요. 아이들이 성경 말씀을 영어로 즐겁게 만나도록 이야기를 쓰고 그림을 골라 책으로 엮었어요.
            한 장 한 장, 한 문장 한 문장 <b>가장 귀한 선물을 준비하는 마음</b>으로 만들었어요 💕</p>
          <p class="pd-credit">Incheon Younglak Church English Ministry (YEM) · Scripture: NIV<br>그림과 목소리는 AI 도구의 도움을 받아 만들고, 선생님들이 한 장씩 확인하고 다듬었어요.</p>
          <div class="pd-cta"><a class="hud-go" href="#book/1">📖 지금 Book 1 읽기</a><a class="pd-ghost dark" href="#books">책장 보기</a></div></div>
      </section>`;
  }

  /* ---------- 책마다 상세 정보 (책 페이지 아래) ---------- */
  function bookDetail(b) {
    return `
      <section class="pd-detail" id="pd-detail">
        <div class="pd-detail-h">
          <img src="${b.ebook[0]}" alt="Book ${b.bk} 표지" loading="lazy">
          <div><p class="pd-k">BOOK ${b.bk} · DETAIL</p><h2 lang="en">${esc(b.title)}</h2>
            <p class="pd-book-sub">${esc(b.ko)}</p>
            <p class="pd-book-meta"><span>📜 ${esc(b.source.ko)}</span>${WEEKS[b.bk] ? `<span>🗓️ ${WEEKS[b.bk]}</span>` : ''}<span>📖 영어 E-북 13쪽</span><span>📄 인쇄용 20쪽 · A5</span><span>🖼️ ${b.pages.length}장면</span><span>🔤 단어 ${b.words.length}</span></p>
            <blockquote lang="en">“${esc(b.verse.en)}”<cite>${esc(b.verse.enRef)}</cite></blockquote>
            <p class="pd-talk"><b>함께 나눠요</b> ${esc(b.talk.ko)} <span lang="en">${esc(b.talk.en)}</span></p></div>
        </div>
        <div class="pd-sheet">
          <p class="pd-k">READ IT ON ONE PAGE</p>
          <h3>한 장으로 읽는 Book ${b.bk}</h3>
          <p class="pd-p">이 책의 이야기 12장면을 영어 · 한국어로, 암송 말씀과 기도까지 한 장에 담았어요. 누르면 크게 볼 수 있어요.</p>
          ${zoom(`assets/books/b${b.bk}/sheet.webp`, `Book ${b.bk} 전체 이야기 한 장`, 'pd-sheet-img')}
        </div>
      </section>`;
  }

  /* 그림 크게 보기 (상세페이지 공통) */
  document.addEventListener('click', (e) => {
    const jump = e.target.closest('[data-shelf-jump]');
    if (jump) {
      const group = document.getElementById('sb-group-' + jump.dataset.shelfJump);
      group.querySelector('h2').focus({ preventScroll: true });
      group.scrollIntoView({ block: 'start' });
      return;
    }
    const z = e.target.closest('[data-zoom]');
    if (z) {
      const box = document.createElement('div');
      box.className = 'pd-lightbox';
      box.innerHTML = `<button type="button" class="pd-lb-x" aria-label="닫기">✕</button><div class="pd-lb-in"><img src="${z.dataset.zoom}" alt=""></div>`;
      document.body.appendChild(box);
      document.documentElement.classList.add('dl-lock');
      const close = () => { box.remove(); document.documentElement.classList.remove('dl-lock'); window.removeEventListener('hashchange', close); };
      box.addEventListener('click', (ev) => { if (ev.target === box || ev.target.closest('.pd-lb-x')) close(); });
      window.addEventListener('hashchange', close);
      return;
    }
    const j = e.target.closest('[data-pd-jump]');
    if (j) { e.preventDefault(); const t = document.querySelector(j.getAttribute('href')); if (t) t.scrollIntoView({ behavior: 'smooth' }); return; }
    const g = e.target.closest('[data-goto-detail]');
    if (g) { setTimeout(() => { const d = document.getElementById('pd-detail'); if (d) d.scrollIntoView({ behavior: 'smooth' }); }, 700); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const lb = document.querySelector('.pd-lightbox'); if (lb) lb.querySelector('.pd-lb-x').click(); } });

  /* ---------- 📻 전체 듣기: 책장 전체 또는 선택한 다섯 권을 반복 ----------
     쪽마다 있는 음성 파일을 차례로 이어 틀어요. 페이지를 옮겨도 화면 아래 막대에서 계속 나와요. */
  const LANGS = { en: '영어' };
  function radioHTML(bk) {
    const range = bk ? groupOf(bk).range : `1–${D.series.length}권`;
    return `
      <section class="radio-box" aria-label="전체 듣기">
        <div class="radio-h"><p class="radio-k">📻 LISTEN ALL · 전체 듣기</p>
          <h3>한 번 틀어 두면 <em>쭉~</em> 들어요</h3>
          <p>신약 ${range}을 Book ${bk || 1}부터 차례로 반복해요.</p></div>
        <div class="radio-btns">
          <button type="button" class="radio-go en" data-radio="en" data-from="${bk || 1}" ${bk ? '' : 'data-all-books'}><span>🇬🇧</span><b>영어로 듣기</b><small>등장인물마다 다른 원어민 목소리</small></button>
        </div>
      </section>`;
  }
  const R = { list: [], i: 0, lang: 'en', title: '', gap: 0, loop: true, audio: new Audio(), bar: null, follow: false, timer: null };
  let reader = null;
  function radioList(series, from) {
    const out = [];
    const bks = series.filter((x) => x.ready && D.books[x.bk]).map((x) => x.bk);
    const order = [...bks.slice(bks.indexOf(String(from))), ...bks.slice(0, bks.indexOf(String(from)))];
    order.forEach((bk) => {
      const b = D.books[bk];
      const en = (au) => au && (au.drama || au['en-f']);
      const add = (au, label, page) => {
        const base = { bk, page, thumb: `assets/books/b${bk}/banner.webp`, href: `#book/${bk}/${page}`, sub: `${b.ko} · ${b.title}` };
        if (en(au)) out.push({ ...base, src: en(au), label: `${label} · English` });
      };
      add(b.titleAudio, `Book ${bk} 제목`, 1);
      b.pages.forEach((p, i) => add(p.audio, `Book ${bk} · ${i + 2}쪽`, p.n));
    });
    return out;
  }
  function radioBar() {
    if (R.bar) return R.bar;
    const el = document.createElement('div');
    el.id = 'radio-player';
    el.hidden = true;
    el.innerHTML = `<a class="rp-thumb" href="#books" aria-label="지금 나오는 곳 보기"><img src="" alt=""></a>
      <button type="button" class="rp-pp" aria-label="재생 / 멈춤"></button>
      <a class="rp-t" href="#books"><b></b><small></small></a>
      <span class="rp-ctl"><button type="button" class="rp-prev" aria-label="이전">⏮</button><button type="button" class="rp-next" aria-label="다음">⏭</button><button type="button" class="rp-loop on" aria-label="반복">🔁</button></span>
      <div class="rp-bar"><i></i></div>
      <button type="button" class="rp-x" aria-label="닫기">✕</button>`;
    document.body.appendChild(el);
    el.addEventListener('click', (e) => {
      if (e.target.closest('.rp-x')) return radioStop();
      if (e.target.closest('.rp-pp')) { if (R.audio.paused) R.audio.play().catch(() => {}); else R.audio.pause(); return; }
      if (e.target.closest('.rp-next')) return radioGo(R.i + 1);
      if (e.target.closest('.rp-prev')) return radioGo(Math.max(0, R.i - 1));
      if (e.target.closest('.rp-loop')) { R.loop = !R.loop; radioPaint(); }
    });
    R.bar = el;
    return el;
  }
  function radioPaint() {
    const el = radioBar();
    const it = R.list[R.i];
    el.hidden = !it;
    document.documentElement.classList.toggle('has-radio', !!it);
    if (!it) return;
    el.querySelector('.rp-loop').classList.toggle('on', R.loop);
    el.querySelector('.rp-loop').setAttribute('aria-pressed', String(R.loop));
    el.querySelector('.rp-pp').innerHTML = R.audio.paused ? '▶' : '❚❚';
    el.querySelector('.rp-pp').classList.toggle('playing', !R.audio.paused);
    el.querySelector('.rp-t b').textContent = it.label;
    el.querySelector('.rp-t small').textContent = `${R.title} · ${R.i + 1} / ${R.list.length}${it.sub ? ` · ${it.sub}` : ''}`;
    el.querySelector('.rp-t').setAttribute('href', it.href || '#books');
    el.querySelector('.rp-thumb').setAttribute('href', it.href || '#books');
    const im = el.querySelector('.rp-thumb img');
    if (it.thumb && im.getAttribute('src') !== it.thumb) im.setAttribute('src', it.thumb);
    el.querySelector('.rp-bar i').style.width = `${((R.i + 1) / R.list.length) * 100}%`;
    if ('mediaSession' in navigator && window.MediaMetadata) {
      navigator.mediaSession.metadata = new MediaMetadata({ title: it.label, artist: 'YEM 영어예배부', album: R.title, artwork: it.thumb ? [{ src: it.thumb, sizes: '900x768', type: 'image/webp' }] : [] });
    }
  }
  // 같은 책 안에서는 PageFlip만 이동해요. 다음 책을 열어도 오디오 요소는 그대로 써요.
  function followCurrent() {
    const it = R.list[R.i];
    if (!R.follow || !it) return;
    if (reader && reader.bk === it.bk && !reader.advent) reader.follow(it.page);
    else if (location.hash !== it.href) {
      if (reader) location.replace(it.href);
      else location.hash = it.href;
    }
  }
  function radioGo(i) {
    clearTimeout(R.timer);
    if (!R.list.length) return;
    if (i >= R.list.length) {
      if (!R.loop) {
        if (R.follow) return radioStop();
        R.audio.pause(); radioPaint(); return;
      }
      i = 0;
    }
    R.i = i;
    R.audio.src = R.list[i].src;
    R.audio.play().catch(() => {});
    radioPaint();
    followCurrent();
  }
  function radioStop() {
    clearTimeout(R.timer);
    R.follow = false;
    reader?.clearFollow();
    R.audio.pause(); R.list = []; R.i = 0;
    radioPaint();
  }
  R.audio.preload = 'auto';
  // 잠금 화면(화면 꺼짐)에서는 타이머가 잠들어서 다음 곡이 안 넘어가요 → 끝나자마자 바로 다음 곡 (2026-12-07 학부모 제보)
  // 화면이 켜져 있을 때만 곡 사이에 잠깐 쉬어요
  R.audio.addEventListener('ended', () => {
    if (document.visibilityState === 'hidden' || !R.gap) radioGo(R.i + 1);
    else R.timer = setTimeout(() => radioGo(R.i + 1), R.gap);
  });
  R.audio.addEventListener('play', () => { vwPauseAll(); radioPaint(); if ('mediaSession' in navigator) navigator.mediaSession.playbackState = 'playing'; });
  R.audio.addEventListener('pause', () => { radioPaint(); if ('mediaSession' in navigator && !R.audio.ended) navigator.mediaSession.playbackState = 'paused'; });
  if ('mediaSession' in navigator) {
    try {
      navigator.mediaSession.setActionHandler('nexttrack', () => radioGo(R.i + 1));
      navigator.mediaSession.setActionHandler('previoustrack', () => radioGo(Math.max(0, R.i - 1)));
      navigator.mediaSession.setActionHandler('play', () => { R.audio.play().catch(() => {}); });
      navigator.mediaSession.setActionHandler('pause', () => R.audio.pause());
    } catch (e) { /* 지원 안 하면 그냥 넘어가요 */ }
  }
  // 다른 소리(찬양 · 책 읽어 주기)가 나오면 전체 듣기는 잠시 멈춰요
  document.addEventListener('play', (e) => {
    if (e.target === R.audio) return;
    if (R.follow) radioStop();
    else if (!R.audio.paused) R.audio.pause();
  }, true);
  document.addEventListener('click', (e) => {
    const g = e.target.closest('[data-radio]');
    if (!g) return;
    R.lang = g.dataset.radio;
    const group = g.hasAttribute('data-all-books') ? null : groupOf(g.dataset.from);
    if (R.follow) radioStop();
    R.follow = g.hasAttribute('data-follow');
    R.loop = !R.follow;
    R.title = R.follow ? '📖 E-북 이어 듣기' : `📻 스토리북 ${group ? group.range : LANGS[R.lang]} 전체 듣기`;
    R.gap = 0;
    R.list = radioList(group ? group.series : D.series, g.dataset.from || 1);
    radioGo(0);
  });
  /* 다른 페이지(찬양)에서도 같은 플레이어를 써요: YEM_RADIO.start(list, title, gap) */
  window.YEM_RADIO = { start(list, title, gap = 1200) {
    if (R.follow) radioStop();
    R.loop = true; R.title = title; R.gap = gap; R.list = list; radioGo(0);
  } };

  function render(parts) {
    if (parts[0] === 'books' && parts[1] === 'about') return { html: renderAbout() };
    if (parts[0] === 'books') return { html: renderShelf() };
    const b = D.books[parts[1]];
    if (!b) return { html: renderShelf() };
    const start = readerPage(b, parts[2] === 'end' ? Infinity : Number(parts[2]) || 1);
    const advent = parts[3] === 'advent' && !!WEEKS[b.bk];
    return { html: renderBook(b, advent), b, start, advent };
  }

  /* ---------- 움직임 ---------- */
  let pf = null; // PageFlip
  let autoTimer = null;
  let earnTimer = null; // 이 쪽을 4초 보면 카드
  let flipReadTimer = null; // 넘긴 쪽 읽기 예약
  let readTimer = null;
  let mode = null; // 'auto' | 'listen' | null
  function stop() {
    if (R.follow && location.hash !== R.list[R.i]?.href) radioStop();
    reader = null;
    stopVoice();
    clearTimeout(readTimer);
    clearTimeout(autoTimer);
    clearTimeout(earnTimer);
    clearTimeout(flipReadTimer);
    mode = null;
    if (pf) { try { pf.destroy(); } catch (e) { /* 무시 */ } pf = null; }
  }

  function bind(el, r) {
    stop();
    el.querySelectorAll('[data-edition="nt2027"] .vw-player').forEach(bindVideoBar);
    const { b, start, advent } = r || {};
    const archive = el.querySelector('.sb-advent');
    if (archive) archive.addEventListener('toggle', () => {
      if (!archive.open) archive.querySelector('video').pause();
    });
    if (!b) return;
    const bookEl = el.querySelector('#eb-book');
    if (!window.St || !bookEl) return;
    const originals = storyPages(b);
    const total = originals.length;

    pf = new St.PageFlip(bookEl, {
      width: b.pageW, height: b.pageH, size: 'stretch',
      minWidth: 240, maxWidth: 620, minHeight: 340, maxHeight: 880,
      showCover: true, usePortrait: true, mobileScrollSupport: false,
      flippingTime: 750, drawShadow: true, maxShadowOpacity: 0.35, startPage: start - 1,
    });
    pf.loadFromHTML(bookEl.querySelectorAll('.eb-page'));

    const visible = () => {
      const i = pf.getCurrentPageIndex();
      if (pf.getOrientation() === 'portrait' || i === 0) return [i + 1];
      return [i + 1, i + 2].filter((n) => n <= total);
    };
    const readablePages = () => visible().map((n) => readable(b, originals[n - 1])).filter(Boolean);

    function update(selected) {
      if (!bookEl.isConnected) return;
      const vs = visible();
      const sourcePages = vs.map((n) => originals[n - 1]);
      const track = R.follow && R.list[R.i]?.bk === b.bk ? R.list[R.i] : null;
      const requested = track ? track.page : selected;
      const page = sourcePages.includes(requested) ? requested : sourcePages[0];
      const stg = el.querySelector('.eb-stage');
      if (stg) { stg.classList.toggle('at-cover', vs[0] === 1); stg.classList.toggle('portrait', pf.getOrientation() === 'portrait'); }
      el.querySelector('#eb-count').textContent = `${track ? readerPage(b, page) : vs.join('–')} / ${total}`;
      history.replaceState(null, '', `#book/${b.bk}/${page}${advent ? '/advent' : ''}`);
      store.set('lastBook:' + H().who(), { bk: b.bk, page }); // 내 공부방 '이어 읽기'
      const seen = store.get('bkSeen:' + H().who(), {}); // 진도표: 이 책에서 본 쪽
      const was = (seen[b.bk] || []).length;
      seen[b.bk] = [...new Set([...(seen[b.bk] || []), ...(track ? [page] : sourcePages)])].sort((x, y) => x - y);
      if (seen[b.bk].length !== was) store.set('bkSeen:' + H().who(), seen);
      const rs = readablePages();
      el.querySelector('#eb-read').classList.toggle('off', !rs.length);
      el.querySelector('[data-say="slow"]').disabled = !rs.some((x) => x.slow);
      el.querySelector('[data-say="en"]').disabled = el.querySelector('[data-say="story"]').disabled = !rs.length;
      const ids = [...new Set(rs.flatMap((x) => x.people || []))].map(person).filter(Boolean);
      el.querySelector('#eb-people').innerHTML = ids.length ? `<div class="sb-people"><span class="sb-people-t">이 쪽에 나오는 친구</span>${ids.map((p) =>
        `<button type="button" class="sb-chip" data-person="${p.id}" aria-label="${esc(p.koMain)} 인물 카드 보기"><img src="${p.img}" alt="" loading="lazy"><span>${esc(p.koMain)}</span></button>`).join('')}</div>` : '';
      clearTimeout(earnTimer);
      if (track) earn(readable(b, page).people || []);
      else earnTimer = setTimeout(() => earn(rs.flatMap((x) => x.people || [])), 4000);
      el.querySelector('.eb-arrow.left').disabled = vs[0] <= 1;
      el.querySelector('.eb-arrow.right').disabled = vs[vs.length - 1] >= total;
    }

    pf.on('changeState', (e) => {
      if (e.data !== 'flipping') return;
      if (R.follow) radioStop(); // 손으로 책장을 넘기면 직접 읽기로 돌아가요.
      flipSound();
    });
    const hint = el.querySelector('[data-hint-next]');
    if (hint) hint.addEventListener('click', () => pf.flipNext());
    const readSoon = (ms) => { clearTimeout(readTimer); if (document.visibilityState === 'hidden') return readThenTurn(); readTimer = setTimeout(readThenTurn, ms); };
    pf.on('flip', () => {
      if (R.follow || !bookEl.isConnected) return;
      update();
      if (mode === 'listen') readSoon(500);
      else readOnFlip();
    });
    pf.on('changeOrientation', () => { if (R.follow) followCurrent(); else update(); });
    const stage = el.querySelector('.eb-stage');
    reader = {
      bk: b.bk, advent,
      follow(page) {
        const first = !stage.classList.contains('eb-following');
        stage.classList.add('eb-following');
        const target = readerPage(b, page);
        if (!visible().includes(target)) pf.turnToPage(target - 1);
        bookEl.querySelectorAll('[data-original]').forEach((node) => {
          node.classList.toggle('eb-current', Number(node.dataset.original) === page);
        });
        update(page);
        if (first) requestAnimationFrame(() => {
          if (R.follow && stage.isConnected) stage.scrollIntoView({ block: 'center', behavior: 'instant' });
        });
      },
      clearFollow() {
        stage.classList.remove('eb-following');
        bookEl.querySelectorAll('.eb-current').forEach((node) => node.classList.remove('eb-current'));
        if (bookEl.isConnected) el.querySelector('#eb-count').textContent = `${visible().join('–')} / ${total}`;
      },
    };
    if (R.follow) followCurrent();
    else update(originals[start - 1]);

    /* 책장을 넘기면 그 쪽을 바로 읽어 줘요 (영어 여 → 남). 또 넘기면 이전 소리는 멈추고 새 쪽을 읽어요.
       자동 넘기기 중에는 다 읽은 뒤 잠깐 쉬고 다음 쪽으로 */
    function readOnFlip() {
      clearTimeout(flipReadTimer);
      clearTimeout(autoTimer);
      stopVoice();
      flipReadTimer = setTimeout(() => {
        const rs = readablePages();
        const list = rs.flatMap(storyList);
        if (list.length) {
          earn(rs.flatMap((x) => x.people || []));
          playList(list, el.querySelector('.eb-stage'), () => { if (mode === 'auto') scheduleAuto(1500); });
        } else if (mode === 'auto') scheduleAuto(4000);
      }, 650); // 넘기는 소리가 끝난 뒤
    }

    // 자동 넘기기: 읽기가 끝나면 다음 쪽 (읽을 글이 없는 쪽은 잠깐 보여 주고)
    function scheduleAuto(ms = 4000) {
      clearTimeout(autoTimer);
      autoTimer = setTimeout(() => {
        if (mode !== 'auto') return;
        if (visible().slice(-1)[0] >= total) return setMode(null);
        pf.flipNext();
      }, ms);
    }
    // 처음부터 끝까지 듣기: 보이는 쪽을 영어로 읽고 → 넘기기
    function readThenTurn() {
      if (mode !== 'listen') return;
      const list = readablePages().flatMap((x) => storyList(x));
      const turn = () => {
        if (mode !== 'listen') return;
        if (visible().slice(-1)[0] >= total) return setMode(null);
        // 잠금 화면: 넘기는 그림(애니메이션)이 멈춰 있어서 바로 다음 쪽으로 (2026-12-07 학부모 제보 · 이어 듣기)
        if (document.visibilityState === 'hidden') pf.turnToPage(visible().slice(-1)[0]);
        else pf.flipNext();
      };
      const hid = () => document.visibilityState === 'hidden';
      if (list.length) { earn(readablePages().flatMap((x) => x.people || [])); playList(list, el.querySelector('.eb-stage'), () => (hid() ? turn() : setTimeout(turn, 900))); }
      else if (hid()) turn();
      else autoTimer = setTimeout(turn, 2500);
    }
    function setMode(m) {
      clearTimeout(autoTimer);
      clearTimeout(flipReadTimer);
      stopVoice();
      mode = m;
      el.querySelectorAll('[data-mode="auto"], [data-mode="listen"]').forEach((t) => {
        const on = t.dataset.mode === m;
        t.classList.toggle('on', on);
        t.setAttribute('aria-pressed', String(on));
        t.innerHTML = t.dataset.mode === 'auto' ? (on ? '⏸ 자동 넘기기 멈춤' : '▶ 자동 넘기기') : (on ? '⏸ 듣기 멈춤' : '🎧 처음부터 끝까지 듣기');
      });
      if (m === 'auto') readOnFlip(); // 지금 쪽부터 읽고 넘기기
      if (m === 'listen') {
        if (pf.getCurrentPageIndex() !== 0) { pf.turnToPage(0); update(); }
        readSoon(400);
      } else clearTimeout(readTimer);
    }

    // 영상 재생 중에는 자동 낭독이나 다음 쪽으로 넘기기가 다시 시작되지 않게 해요.
    el.querySelectorAll('.vw-box video').forEach((v) => v.addEventListener('play', () => setMode(null)));
    el.onclick = (e) => {
      // 직접 선택한 소리가 책장을 넘긴 직후 예약된 자동 낭독에 끊기지 않게 해요.
      if (!bookEl.isConnected) return;
      if (R.follow && e.target.closest('[data-word], [data-say], [data-voice], [data-vw-view], [data-mode="auto"], [data-mode="listen"]')) radioStop();
      if (e.target.closest('[data-word], [data-say], [data-voice], [data-radio], [data-vw-view]')) setMode(null);
      const vb = e.target.closest('[data-voice]');
      if (vb) {
        voicePick = vb.dataset.voice; store.set('voice', voicePick);
        el.querySelectorAll('[data-voice]').forEach((x) => { const on = x.dataset.voice === voicePick; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
        const rs = readablePages();
        if (rs.length) playList(rs.flatMap(storyList), el.querySelector('[data-say="story"]'));
        return;
      }
      const t = e.target.closest('[data-flip], [data-say], [data-mode], [data-person], [data-word]');
      if (!t) return;
      if (t.dataset.flip) return t.dataset.flip === 'next' ? pf.flipNext() : pf.flipPrev();
      if (t.dataset.person) { setMode(null); PEOPLE_ART.openDetail(t.dataset.person); return; }
      if (t.dataset.word !== undefined) {
        const w = b.words[Number(t.dataset.word)];
        return playList([{ src: w.audio, text: w.en, lang: 'en-US' }], t);
      }
      if (t.dataset.mode === 'sound') {
        flipOn = !flipOn; store.set('flipSound', flipOn);
        t.classList.toggle('on', flipOn); t.setAttribute('aria-pressed', String(flipOn));
        t.textContent = flipOn ? '🔔 넘기는 소리 켜짐' : '🔕 넘기는 소리 꺼짐';
        return;
      }
      if (t.dataset.mode) return setMode(mode === t.dataset.mode ? null : t.dataset.mode);
      const rs = readablePages();
      if (!rs.length) return;
      earn(rs.flatMap((x) => x.people || []));
      if (t.dataset.say === 'story') playList(rs.flatMap(storyList), t);
      if (t.dataset.say === 'en') playList(rs.flatMap(enList), t);
      if (t.dataset.say === 'slow') playList(rs.filter((x) => x.slow).map((x) => ({ src: x.slow, text: x.en, lang: 'en-US', slow: true })), t);
    };
  }

  // 키보드 ← → 로 넘기기 (인물 소개 창이 열려 있지 않을 때)
  document.addEventListener('keydown', (e) => {
    if (!pf || !/^#book\//.test(location.hash) || document.querySelector('#modal-root .bp-modal')) return;
    if (e.target.closest?.('input, textarea, .vw-box') || document.querySelector('.eb-wrap[hidden]')) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); pf.flipNext(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); pf.flipPrev(); }
  });

  /* ---------- 바이블 포토카드 (포켓몬 카드처럼 모으기) ----------
     스토리북에 나오는 인물 = 모을 수 있는 카드. 그 쪽을 4초 보거나 들으면 카드가 생겨요.
     ★★★ 예수님 · ★★ 여러 쪽에 나오는 친구 · ★ 그 밖의 친구 */
  const COLLECT = (() => {
    const m = new Map();
    Object.values(D.books).forEach((b) => {
      const add = (id, n) => {
        if (!m.has(id)) m.set(id, { id, bk: b.bk, n, count: 0 });
        m.get(id).count++;
      };
      b.coverPeople.forEach((id) => add(id, 1));
      b.pages.forEach((p) => p.people.forEach((id) => add(id, p.n)));
    });
    return [...m.values()].filter((c) => person(c.id)).map((c) => ({ ...c, stars: c.id === 'jesus' ? 3 : c.count >= 4 ? 2 : 1 }))
      .sort((a, b) => Number(a.bk) - Number(b.bk) || a.n - b.n);
  })();
  const H = () => window.YEM_HOOKS || { who: () => 'guest', addXp() {}, sparkle() {}, touch() {} };
  const myCards = () => store.get('cards:' + H().who(), {});
  function cardHTML(c, owned, mini) {
    const p = person(c.id);
    const stars = '★'.repeat(c.stars);
    const where = `Book ${c.bk}${c.n > 1 ? ` · ${readerPage(D.books[c.bk], c.n)}쪽` : ' · 표지'}`;
    if (!owned) {
      return `<div class="pk-card locked t-${p.t}" aria-label="아직 못 모은 카드"><div class="pk-top"><span class="pk-name">? ? ?</span><span class="pk-stars">${stars}</span></div>
        <div class="pk-art"><img src="${p.img}" alt="" loading="lazy"></div><div class="pk-type">${p.t === 'OT' ? '구약' : '신약'} · No.${String(p.no).padStart(2, '0')}</div>
        <div class="pk-desc">📚 ${where}에서 만나요</div></div>`;
    }
    return `<button type="button" class="pk-card t-${p.t} r${c.stars} ${mini ? 'mini' : ''}" data-person="${p.id}" aria-label="${esc(p.koMain)} 카드">
      <div class="pk-top"><span class="pk-name" lang="en">${esc(p.en)}</span><span class="pk-stars">${stars}</span></div>
      <div class="pk-art"><img src="${p.img}" alt="" loading="lazy"></div>
      <div class="pk-type">${p.t === 'OT' ? '구약' : '신약'} · No.${String(p.no).padStart(2, '0')} · ${esc(p.koMain)}</div>
      ${mini ? '' : `<div class="pk-desc">${esc(p.desc)}</div><div class="pk-foot">📚 ${where}</div>`}
    </button>`;
  }
  let toastTimer = null;
  function earn(ids) {
    const have = myCards();
    const fresh = [...new Set(ids)].filter((id) => !have[id] && COLLECT.some((c) => c.id === id));
    if (!fresh.length) return;
    fresh.forEach((id) => { have[id] = Date.now(); });
    store.set('cards:' + H().who(), have);
    H().addXp(5 * fresh.length);
    H().touch();
    return; // 책 읽는 중에는 카드 알림을 띄우지 않아요 (2026-11-29). 카드는 카드첩에 조용히 모여요.
    let t = document.getElementById('pk-toast');
    if (!t) { t = document.createElement('div'); t.id = 'pk-toast'; t.className = 'pk-toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
    const got = Object.keys(have).length;
    t.innerHTML = `<div class="pk-toast-cards">${fresh.map((id) => cardHTML(COLLECT.find((c) => c.id === id), true, true)).join('')}</div>
      <p><b>새 포토카드${fresh.length > 1 ? ` ${fresh.length}장` : ''}!</b> ${fresh.map((id) => esc(person(id).koMain)).join(', ')} <small>+${5 * fresh.length} XP · ${got}/${COLLECT.length} 모음</small></p>
      <a class="ghost sm" href="#board">📒 카드첩 보기</a>`;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 4200);
  }
  function albumHTML() {
    const have = myCards();
    const got = COLLECT.filter((c) => have[c.id]).length;
    const byBook = Object.values(D.books).map((b) => {
      const cs = COLLECT.filter((c) => c.bk === b.bk);
      if (!cs.length) return '';
      return `<div class="pk-book"><h3>📖 Book ${b.bk} · <span lang="en">${esc(b.title)}</span> <small>${cs.filter((c) => have[c.id]).length}/${cs.length}</small>
        <a class="ghost sm" href="#book/${b.bk}">읽으러 가기 ${ar('→')}</a></h3>
        <div class="pk-grid">${cs.map((c) => cardHTML(c, !!have[c.id])).join('')}</div></div>`;
    }).join('');
    return `<section class="card pk-album">
      <div class="pk-head"><div><p class="bp-kicker">YEM Bible Photo Cards</p><h2>📒 내 바이블 포토카드첩</h2>
        <p>스토리북을 읽거나 들으면 그 쪽에 나오는 포토카드가 생겨요. 카드 한 장에 <b>+5 XP</b>!<br>★★★ 예수님 · ★★ 반짝 카드 · ★ 친구 카드</p></div>
        <div class="pk-count"><b>${got}</b><span>/ ${COLLECT.length}</span><small>모았어요</small></div></div>
      <div class="pk-bar"><i style="width:${Math.round((got / Math.max(1, COLLECT.length)) * 100)}%"></i></div>
      ${byBook}</section>`;
  }

  /* 성경 인물 → 나오는 이야기 (인물 소개 창에서 씀) */
  function storiesOf(id) {
    const out = [];
    Object.values(D.books).forEach((b) => {
      const pg = b.pages.find((p) => p.people.includes(id));
      if (pg || b.coverPeople.includes(id)) out.push({ bk: b.bk, title: b.title, ko: b.ko, key: pg ? String(pg.n) : '1', cover: b.cover });
    });
    return out;
  }

  /* 진도표에서 쓰는 책 통계: 본 쪽 · 모은 카드 */
  function bookStats(bk) {
    const book = D.books[String(bk)];
    if (!book) return null;
    const pages = storyPages(book);
    const visited = new Set((store.get('bkSeen:' + H().who(), {})[book.bk] || []).map(Number));
    const seen = pages.filter((n) => visited.has(n)).length;
    const have = myCards();
    const cs = COLLECT.filter((c) => c.bk === book.bk);
    return { seen, total: pages.length, cards: cs.filter((c) => have[c.id]).length, cardsTotal: cs.length, title: book.title, ko: book.ko, cover: book.ebook[0] };
  }
  /* 홈 맨 위: 예수님 탄생 배너 + 12월 추천 스토리북 (책장 페이지와 같은 모양) */
  function homeTop() {
    const head = `<div class="home-rec"><div><p class="home-rec-k">🎄 DECEMBER PICK</p><h2>12월 추천<span class="home-rec-dot"> · </span><br class="m-br">예수님 탄생 이야기</h2></div>
      <a class="home-rec-all" href="#books">전체 보기 ${ar('→')}</a></div>`;
    return shelfBanner(true) + head + shelfItems(groups[0].series, true) + videoBox('all', null, { advent: true }) + radioHTML('1');
  }

  return { render, bind, stop, storiesOf, albumHTML, bookStats, homeTop, collectCount: () => COLLECT.length };
})();
