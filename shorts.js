/* 예수님 쇼츠 (#shorts): ▶ 한 번 누르면 15~20초짜리 장면이 저절로 쭉 이어져요.
   - 장면: 스토리북 그림(자르지 않고 그대로) + 소리 흉내말 + 원어민 한 문장(보통 → 천천히) + 우리말
   - 5편마다 윤희쌤 "같이 말해 볼까?", 10편마다 "오늘 들은 말씀"
   - 위로 밀면 다음, 아래로 밀면 앞 편, 화면을 톡 누르면 잠깐 멈춤
   - 하루 15분이 지나면 윤희쌤이 "눈 쉬고 내일 만나요" (5분 더 보기 한 번)
   그림 · 목소리는 storybooks-data.js(스토리북)와 people-data.js(성경 인물)에 이미 있는 것만 써요. */
window.SHORTS = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const LIMIT_MIN = 15;
  // [책, 쪽, 소리 흉내말, 묶음]
  const PICK = [
    ['1', 9, 'Sparkle! ✨', 'xmas'], ['1', 13, 'Bounce, bounce! 💗', 'xmas'], ['2', 4, 'Zzz… 🌙', 'xmas'], ['2', 10, 'Step, step, step! 👣', 'xmas'],
    ['2', 12, 'Knock, knock! 🚪', 'xmas'], ['2', 13, 'Waa! 👶', 'xmas'], ['3', 4, 'Baa, baa! 🐑', 'xmas'], ['3', 5, 'Whoosh! 👼', 'xmas'],
    ['3', 10, 'La la la! 🎶', 'xmas'], ['4', 4, 'Twinkle, twinkle! ⭐', 'xmas'], ['4', 13, 'Ta-da! 🎁', 'xmas'], ['4', 14, 'Hooray! 🎉', 'xmas'],
  ];
  const VERSE_BOOK = '4'; // "For God so loved the world…"

  function clips() {
    const SB = window.STORYBOOKS;
    if (!SB) return [];
    const out = [];
    PICK.forEach(([bk, n, sfx, g]) => {
      const b = SB.books[bk]; if (!b) return;
      const p = b.pages.find((x) => x.n === n); if (!p) return;
      out.push({ kind: 'clip', bk, n, sfx, g, en: p.en, ko: p.ko, img: p.img, a1: p.audio.drama || p.audio['en-f'], a2: p.audio.slow || p.audio['en-m'] });
    });
    return (window.SHORTS_EXTRA || []).length ? out.concat(window.SHORTS_EXTRA) : out;
  }
  // 5편마다 따라 말하기, 10편마다 말씀 카드를 끼워 넣어요
  function playlist() {
    const cs = clips();
    const SB = window.STORYBOOKS;
    const vb = SB && SB.books[VERSE_BOOK];
    const list = [];
    const Q = quizOrder();
    let qi = 0;
    cs.forEach((c, i) => {
      list.push(c);
      if ((i + 1) % 5 === 3 && Q.length) { list.push({ kind: 'quiz', q: Q[qi % Q.length] }); qi++; }
      if ((i + 1) % 10 === 0 && vb && vb.verse) list.push({ kind: 'verse', en: vb.verse.en, ref: vb.verse.enRef || 'John 3:16', ko: vb.verse.ko || '', a1: vb.verse.audio['en-f'] });
      else if ((i + 1) % 5 === 0) list.push({ kind: 'say', en: c.en, ko: c.ko, a1: c.a2 || c.a1, img: c.img });
    });
    return list;
  }

  function quizOrder() {
    const D = window.SHORTS_QUIZ_DATA || [];
    const mix = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
    return [...mix(D.filter((q) => q.easy)), ...mix(D.filter((q) => !q.easy))];
  }
  const who = (id) => (window.PEOPLE || []).find((p) => p.id === id) || { id, en: id, ko: '' };
  /* 누구게? 그림이 조금씩 보이다가 3초 뒤에 저절로 정답이 나와요. 알면 톡! */
  function quiz(st, c) {
    const D = window.SHORTS_QUIZ_DATA || [];
    const q = c.q;
    const others = D.filter((x) => x.id !== q.id).map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).slice(0, 2).map((x) => x[1]);
    const opts = [q, ...others].map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
    const p = who(q.id);
    st.innerHTML = `<div class="sh-card quiz">
        <p class="sh-say-h">🙋 누구게?</p>
        <div class="sh-qpic" data-step="0"><img src="assets/people/img/${esc(q.id)}.webp" alt=""></div>
        <p class="sh-en" lang="en">“${esc(q.en)}”</p><p class="sh-ko">${esc(q.ko)}</p>
        <div class="sh-quiz-os">${opts.map((x) => { const w = who(x.id); return `<button type="button" class="sh-quiz-o" data-q="${esc(x.id)}"><b lang="en">${esc(w.en)}</b><small>${esc(w.koMain || w.ko || '')}</small></button>`; }).join('')}</div>
        <p class="sh-qres" hidden></p>
      </div>`;
    const pic = st.querySelector('.sh-qpic');
    let done = false;
    const reveal = (msg) => {
      if (done || !P) return; done = true;
      pic.dataset.step = '3';
      st.querySelectorAll('.sh-quiz-o').forEach((b) => b.classList.toggle('ok', b.dataset.q === q.id));
      const r = st.querySelector('.sh-qres'); r.hidden = false; r.innerHTML = `${msg} <b lang="en">${esc(p.en)}</b> · ${esc(p.koMain || p.ko || '')}`;
      chime();
      play(q.name, () => later(next, 1500));
    };
    st.querySelector('.sh-quiz-os').addEventListener('click', (e) => {
      const b = e.target.closest('.sh-quiz-o'); if (!b || done) return;
      if (b.dataset.q === q.id) { if (window.YEM_HOOKS && window.YEM_HOOKS.addXp) window.YEM_HOOKS.addXp(3); reveal('정답! 🎉'); }
      else { b.classList.add('no'); reveal('Oops! 😆 정답은'); }
    });
    later(() => play(q.a, () => {
      later(() => { pic.dataset.step = '1'; }, 300);
      later(() => { pic.dataset.step = '2'; }, 1300);
      later(() => reveal('짠! 정답은'), 3200);
    }), 400);
  }

  /* ---------- 하루 시간 ---------- */
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
  const ls = {
    get(k, d) { try { const v = localStorage.getItem('yem.shorts.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('yem.shorts.' + k, JSON.stringify(v)); } catch (e) { /* 무시 */ } },
  };
  function usedMs() { const u = ls.get('used', {}); return u.day === today() ? u.ms : 0; }
  function addMs(ms) { ls.set('used', { day: today(), ms: usedMs() + ms, extra: ls.get('used', {}).day === today() ? !!ls.get('used', {}).extra : false }); }
  function limitMs() { const u = ls.get('used', {}); return (LIMIT_MIN + (u.day === today() && u.extra ? 5 : 0)) * 60000; }

  /* ---------- 효과음 (직접 합성: 반짝) ---------- */
  let ac = null;
  function chime() {
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      const t = ac.currentTime;
      [880, 1320, 1760].forEach((f, i) => {
        const o = ac.createOscillator(); const g = ac.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + i * 0.07); g.gain.exponentialRampToValueAtTime(0.12, t + i * 0.07 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 0.35);
        o.connect(g).connect(ac.destination); o.start(t + i * 0.07); o.stop(t + i * 0.07 + 0.4);
      });
    } catch (e) { /* 소리 없이 */ }
  }

  /* ---------- 시작 화면 (#shorts) ---------- */
  function render() {
    const cs = clips();
    const first = cs[0];
    return `
      <a class="back sb-back" href="#home">← 처음 화면</a>
      <section class="sh-start">
        <div class="sh-phone">
          ${first ? `<img src="${first.img}" alt="">` : ''}
          <button type="button" class="sh-go" data-sh-go aria-label="예수님 쇼츠 틀기"><span>▶</span></button>
        </div>
        <div class="sh-start-t">
          <p class="sh-k">JESUS SHORTS · 예수님 쇼츠</p>
          <h1>▶ 한 번만 누르면<br><em>쭉~ 이어져요</em></h1>
          <p>예수님 이야기를 짧은 영상처럼 하나씩 보여 줘요. 원어민이 영어 한 문장을 두 번 읽어 주니까, 보기만 해도 영어가 귀에 쏙 들어와요.</p>
          <ul><li>👆 위로 밀면 다음, 아래로 밀면 앞 편</li><li>✋ 화면을 톡 누르면 잠깐 멈춰요</li><li>⏰ 하루 15분이 지나면 눈을 쉬어요</li></ul>
          <button type="button" class="btn big-btn" data-sh-go>▶ 예수님 쇼츠 틀기 <small>${cs.length}편</small></button>
        </div>
      </section>`;
  }
  function bind(el) {
    el.addEventListener('click', (e) => { if (e.target.closest('[data-sh-go]')) open(); });
  }

  /* ---------- 플레이어 ---------- */
  let P = null;
  function open(startAt = 0) {
    close(true);
    const list = playlist();
    if (!list.length) return;
    const el = document.createElement('div');
    el.className = 'sh-player';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', '예수님 쇼츠');
    el.innerHTML = `
      <div class="sh-top"><div class="sh-bars">${list.filter((x) => x.kind === 'clip').map(() => '<i><b></b></i>').join('')}</div>
        <div class="sh-head"><span>예수님 쇼츠</span><button type="button" class="sh-x" data-sh-x aria-label="닫기">✕</button></div></div>
      <div class="sh-stage" data-sh-stage></div>
      <div class="sh-paused" hidden>⏸ 잠깐 멈췄어요 · 다시 누르면 이어져요</div>`;
    document.body.appendChild(el);
    document.documentElement.classList.add('sh-open');
    const audio = new Audio();
    P = { el, list, i: startAt, audio, paused: false, timers: [], startedAt: Date.now(), clipNo: 0 };
    wire(el);
    show(P.i);
  }
  function close(silent) {
    if (!P) return;
    flushTime();
    P.timers.forEach(clearTimeout);
    P.audio.pause();
    P.el.remove();
    document.documentElement.classList.remove('sh-open');
    P = null;
    if (!silent && (location.hash || '').startsWith('#shorts')) { /* 시작 화면에 그대로 */ }
  }
  function flushTime() { if (P && !P.paused) { addMs(Date.now() - P.startedAt); P.startedAt = Date.now(); } }
  const later = (fn, ms) => { if (!P) return; const t = setTimeout(() => { if (P && !P.paused) fn(); else if (P) P.resume = fn; }, ms); P.timers.push(t); };
  function play(src, then) {
    if (!P || !src) { if (then) later(then, 900); return; }
    const a = P.audio;
    a.onended = () => { if (then) later(then, 450); };
    a.onerror = () => { if (then) later(then, 900); };
    a.src = src;
    a.play().catch(() => { if (then) later(then, 1500); });
  }
  function bars() {
    const clipsBefore = P.list.slice(0, P.i + 1).filter((x) => x.kind === 'clip').length;
    P.el.querySelectorAll('.sh-bars i').forEach((b, k) => { b.className = k < clipsBefore - 1 ? 'done' : k === clipsBefore - 1 && P.list[P.i].kind === 'clip' ? 'now' : k < clipsBefore ? 'done' : ''; });
  }
  function show(i) {
    if (!P) return;
    flushTime();
    if (usedMs() >= limitMs()) return rest();
    P.timers.forEach(clearTimeout); P.timers = [];
    P.audio.pause();
    P.i = (i + P.list.length) % P.list.length;
    const c = P.list[P.i];
    const st = P.el.querySelector('[data-sh-stage]');
    bars();
    if (c.kind === 'clip') {
      st.innerHTML = `<div class="sh-card" data-k="clip">
          ${c.portrait
            ? `<div class="sh-pic portrait" style="--bg:${esc(c.bg || '#5a7bd0')}"><span class="sh-fx" aria-hidden="true">${[...(c.fx || '✨')].filter((x) => x.trim()).map((x, k) => `<i style="--k:${k}">${x}</i><i style="--k:${k + 2}">${x}</i><i style="--k:${k + 4}">${x}</i>`).join('')}</span><img src="${c.img}" alt=""></div>`
            : `<div class="sh-pic"><img src="${c.img}" alt=""></div>`}
          <div class="sh-sfx">${esc(c.sfx)}</div>
          <div class="sh-txt"><p class="sh-en" lang="en">${esc(c.en)}</p><p class="sh-ko">${esc(c.ko)}</p><p class="sh-slow" hidden>🐢 천천히 한 번 더</p></div>
        </div>`;
      chime();
      later(() => play(c.a1, () => {
        const s = st.querySelector('.sh-slow'); if (s) s.hidden = false;
        st.querySelector('.sh-card').classList.add('slow');
        play(c.a2, () => { if (window.YEM_HOOKS && window.YEM_HOOKS.addXp) window.YEM_HOOKS.addXp(2); next(); });
      }), 650);
    } else if (c.kind === 'say') {
      st.innerHTML = `<div class="sh-card say">
          <img class="sh-yh" src="assets/yunhee/guide/mic.webp" alt="슈퍼스타 윤희쌤">
          <p class="sh-say-h">같이 말해 볼까? 🎤</p>
          <p class="sh-en big" lang="en">${esc(c.en)}</p><p class="sh-ko">${esc(c.ko)}</p>
          <p class="sh-wait">따라 말해 봐요 · 안 해도 괜찮아요</p>
        </div>`;
      later(() => play(c.a1, () => later(next, 2600)), 500);
    } else if (c.kind === 'verse') {
      st.innerHTML = `<div class="sh-card verse">
          <p class="sh-say-h">⭐ 오늘 들은 말씀</p>
          <p class="sh-en big" lang="en">“${esc(c.en)}”</p><p class="sh-ref">${esc(c.ref)}</p>${c.ko ? `<p class="sh-ko">${esc(c.ko)}</p>` : ''}
        </div>`;
      chime();
      later(() => play(c.a1, () => later(next, 1800)), 700);
    } else if (c.kind === 'quiz') {
      quiz(st, c);
    } else next();
  }
  const next = () => P && show(P.i + 1);
  const prev = () => P && show(P.i - 1);
  function pause(on) {
    if (!P) return;
    if (on) { flushTime(); P.paused = true; P.audio.pause(); P.el.querySelector('.sh-paused').hidden = false; }
    else {
      P.paused = false; P.startedAt = Date.now(); P.el.querySelector('.sh-paused').hidden = true;
      if (P.audio.src && !P.audio.ended && P.audio.currentTime > 0) P.audio.play().catch(() => {});
      else if (P.resume) { const f = P.resume; P.resume = null; f(); }
    }
  }
  function rest() {
    P.timers.forEach(clearTimeout); P.audio.pause();
    const u = ls.get('used', {});
    const canExtra = !(u.day === today() && u.extra);
    P.el.querySelector('[data-sh-stage]').innerHTML = `<div class="sh-card rest">
        <img class="sh-yh" src="assets/yunhee/guide/sleepy.webp" alt="슈퍼스타 윤희쌤">
        <p class="sh-say-h">오늘 정말 잘했어요! 👏</p>
        <p class="sh-rest-t">예수님 이야기를 ${LIMIT_MIN}분 동안 봤어요.<br>이제 눈을 쉬고, 내일 또 만나요 👋</p>
        <div class="sh-rest-b"><a class="btn" href="#home" data-sh-x>처음 화면으로</a>${canExtra ? '<button type="button" class="ghost" data-sh-extra>5분만 더 볼래요</button>' : ''}</div>
      </div>`;
  }
  function wire(el) {
    let y0 = null; let moved = false;
    el.addEventListener('touchstart', (e) => { y0 = e.touches[0].clientY; moved = false; }, { passive: true });
    el.addEventListener('touchmove', (e) => { if (y0 != null && Math.abs(e.touches[0].clientY - y0) > 12) moved = true; }, { passive: true });
    el.addEventListener('touchend', (e) => {
      if (y0 == null) return;
      const dy = e.changedTouches[0].clientY - y0; y0 = null;
      if (dy < -50) next(); else if (dy > 50) prev();
    });
    let wheelT = 0;
    el.addEventListener('wheel', (e) => { const n = Date.now(); if (n - wheelT < 700) return; wheelT = n; if (e.deltaY > 20) next(); else if (e.deltaY < -20) prev(); }, { passive: true });
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-sh-x]')) { close(); return; }
      if (e.target.closest('[data-sh-extra]')) { const u = ls.get('used', {}); ls.set('used', { ...u, day: today(), extra: true }); show(P.i); return; }
      if (e.target.closest('a,button,.sh-quiz-o')) return;
      if (moved) return;
      if (P && P.el.querySelector('.sh-card.rest')) return;
      pause(!P.paused);
    });
  }
  document.addEventListener('keydown', (e) => {
    if (!P) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); next(); }
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    if (e.key === ' ') { e.preventDefault(); pause(!P.paused); }
    if (e.key === 'Escape') close();
  });
  window.addEventListener('hashchange', () => { if (P && !(location.hash || '').startsWith('#shorts')) close(true); });
  document.addEventListener('visibilitychange', () => { if (P && document.hidden && !P.paused) pause(true); });

  /* ---------- 모양 ---------- */
  const css = document.createElement('style');
  css.textContent = `
.sh-start{display:grid;grid-template-columns:minmax(220px,320px) 1fr;gap:28px;align-items:center;margin:8px 0 28px}
.sh-phone{position:relative;aspect-ratio:9/16;border-radius:28px;overflow:hidden;background:#1a1530;box-shadow:0 18px 40px rgba(26,21,48,.25);display:grid;place-items:center}
.sh-phone img{width:100%;height:auto;object-fit:contain}
.sh-go{position:absolute;inset:0;margin:auto;width:84px;height:84px;border-radius:50%;border:0;background:rgba(255,255,255,.92);color:#2f2160;font-size:34px;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.3);animation:shPulse 1.6s ease-in-out infinite}
.sh-go span{margin-left:6px}
@keyframes shPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.08)}}
.sh-k{font:900 13px/1 var(--font,inherit);letter-spacing:.18em;color:#c0542b;margin:0 0 10px}
.sh-start-t h1{font-size:clamp(28px,4vw,40px);line-height:1.2;margin:0 0 12px}.sh-start-t h1 em{font-style:normal;color:#7a4fd0}
.sh-start-t ul{list-style:none;padding:0;margin:14px 0 18px;display:grid;gap:6px;color:var(--muted)}
.sh-start-t .big-btn small{font-weight:600;opacity:.8;margin-left:6px}
@media(max-width:760px){.sh-start{grid-template-columns:1fr}.sh-phone{max-width:260px;margin:0 auto}}
html.sh-open{overflow:hidden}
.sh-player{position:fixed;inset:0;z-index:500;background:radial-gradient(120% 80% at 50% 0%,#3a2d7a 0%,#1a1530 60%);color:#fff;display:flex;flex-direction:column;user-select:none;-webkit-user-select:none}
.sh-top{padding:10px 14px 0;padding-top:calc(10px + env(safe-area-inset-top))}
.sh-bars{display:flex;gap:3px}.sh-bars i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.25);overflow:hidden}.sh-bars i.done{background:#fff}.sh-bars i.now b{display:block;height:100%;background:#ffd98a;animation:shBar 14s linear forwards}
@keyframes shBar{from{width:0}to{width:100%}}
.sh-head{display:flex;justify-content:space-between;align-items:center;margin-top:8px;font-weight:800;font-size:15px}
.sh-x{border:0;background:rgba(255,255,255,.15);color:#fff;width:38px;height:38px;border-radius:50%;font-size:18px;cursor:pointer}
.sh-stage{flex:1;min-height:0;display:flex;align-items:center;justify-content:center;padding:10px 16px 24px;padding-bottom:calc(24px + env(safe-area-inset-bottom));overflow:hidden}
.sh-card{width:100%;max-width:460px;min-width:0;display:flex;flex-direction:column;align-items:center;gap:14px;animation:shIn .45s ease}
@keyframes shIn{from{opacity:0;transform:translateY(40px)}to{opacity:1;transform:none}}
.sh-pic{max-width:100%;border-radius:24px;overflow:hidden;background:#fff;box-shadow:0 16px 40px rgba(0,0,0,.35);animation:shFloat 6s ease-in-out infinite}
.sh-pic img{display:block;max-width:100%;max-height:min(52vh,460px);width:auto;height:auto;object-fit:contain}
@keyframes shFloat{0%,100%{transform:translateY(0) scale(.97)}50%{transform:translateY(-6px) scale(1)}}
.sh-pic.portrait{position:relative;width:min(100%,380px);aspect-ratio:1;display:grid;place-items:center;background:radial-gradient(circle at 50% 40%,#fff 0 38%,var(--bg) 39%)}
.sh-pic.portrait img{width:78%;max-height:none;position:relative;z-index:1}
.sh-fx{position:absolute;inset:0;overflow:hidden}.sh-fx i{position:absolute;font-style:normal;font-size:28px;left:calc(8% + var(--k) * 14%);bottom:-40px;animation:shUp 4.5s linear infinite;animation-delay:calc(var(--k) * -.8s);opacity:.9}
@keyframes shUp{to{transform:translateY(-460px) rotate(25deg);opacity:0}}
.sh-sfx{margin-top:-46px;padding:8px 20px;border-radius:999px;background:#ffd98a;color:#2f2160;font:900 clamp(22px,6vw,30px)/1.1 var(--font,inherit);box-shadow:0 8px 20px rgba(0,0,0,.25);animation:shPop .6s cubic-bezier(.2,1.6,.4,1) both .15s;z-index:1}
@keyframes shPop{from{transform:scale(0) rotate(-12deg)}to{transform:scale(1) rotate(-3deg)}}
.sh-txt{text-align:center}
.sh-en{margin:0;font:800 clamp(20px,5.4vw,28px)/1.35 Fredoka,var(--font,inherit);color:#fff;text-wrap:balance}
.sh-en.big{font-size:clamp(24px,6.5vw,34px)}
.sh-ko{margin:8px 0 0;font-size:15px;color:#d9d1f0}
.sh-slow{margin:10px 0 0;display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(255,255,255,.14);font-size:13px;font-weight:700}
.sh-card.slow .sh-en{color:#ffd98a}
.sh-card.say,.sh-card.verse,.sh-card.rest{text-align:center;padding:26px 20px;border-radius:28px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.18)}
.sh-yh{width:120px;height:auto}
.sh-say-h{margin:0;font-size:20px;font-weight:900;color:#ffd98a}
.sh-wait{margin:6px 0 0;font-size:13px;color:#bdb3dc}
.sh-ref{margin:-4px 0 0;font-weight:800;color:#ffd98a}
.sh-rest-t{margin:0;font-size:17px;line-height:1.6}
.sh-rest-b{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-top:6px}
.sh-rest-b .ghost{color:#fff;border-color:rgba(255,255,255,.5)}
.sh-card.quiz{text-align:center}
.sh-qpic{width:min(62vw,240px);aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#fff 0 60%,#ffd98a 61%);display:grid;place-items:center;overflow:hidden}
.sh-qpic img{width:86%;transition:filter .8s ease}
.sh-qpic[data-step="0"] img{filter:brightness(0) opacity(.85)}.sh-qpic[data-step="1"] img{filter:brightness(.25) blur(2px)}.sh-qpic[data-step="2"] img{filter:brightness(.6) blur(1px)}.sh-qpic[data-step="3"] img{filter:none;animation:shPop .5s ease}
.sh-quiz-os{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;width:100%}
.sh-quiz-o{border:2px solid rgba(255,255,255,.3);background:rgba(255,255,255,.1);color:#fff;border-radius:16px;padding:10px 4px;cursor:pointer;font:inherit}
.sh-quiz-o b{display:block;font:800 16px Fredoka,var(--font,inherit)}.sh-quiz-o small{display:block;font-size:12px;color:#d9d1f0}
.sh-quiz-o.ok{background:#3f9b6e;border-color:#7fe0b0}.sh-quiz-o.no{background:#c0544b;border-color:#f0a09a}
.sh-qres{margin:0;font-size:17px;font-weight:800;color:#ffd98a}
.sh-paused{position:absolute;left:50%;bottom:calc(30px + env(safe-area-inset-bottom));transform:translateX(-50%);padding:10px 18px;border-radius:999px;background:rgba(0,0,0,.6);font-size:14px;font-weight:700}
.shorts-cta{display:flex;align-items:center;gap:14px;margin:14px 0 22px;padding:16px 20px;border-radius:22px;background:linear-gradient(135deg,#2f2160,#7a4fd0);color:#fff;box-shadow:0 10px 28px rgba(47,33,96,.3)}
.shorts-cta .play{flex:none;width:52px;height:52px;border-radius:50%;background:#ffd98a;color:#2f2160;display:grid;place-items:center;font-size:22px;padding-left:4px;animation:shPulse 1.6s ease-in-out infinite}
.shorts-cta b{display:block;font-size:19px}.shorts-cta small{display:block;font-size:13px;color:#d9d1f0;margin-top:2px}
`;
  document.head.appendChild(css);
  return { render, bind, open, clips };
})();
