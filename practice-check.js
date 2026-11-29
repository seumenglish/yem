/* 🎤 찬양팀 연습 인증 (곡 듣기 화면 #listen/<묶음>/<곡>)
   1단계 · 한 곡 끝까지 듣기: 실제로 들은 시간이 곡 길이의 90%가 되면 저절로 ✅
   2단계 · 한 소절씩 읽기: 가사 줄마다 "✓ 읽었어요"를 누르면 쌓여요 → 다 누르면 ✅
   기록: 이 기기 localStorage 'yem.pc:<공부방 이름>' = { 곡번호: { h: 1(다 들음), l: [읽은 줄], L: 줄 수, t } }
   리더 라운지에 내 이름으로 들어가 있으면 leaders.js 가 'yem:practice' 를 받아 선생님 화면으로 보내요. */
(() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const who = () => { try { return JSON.parse(localStorage.getItem('yem.cur') || 'null') || 'guest'; } catch (e) { return 'guest'; } };
  const key = () => 'yem.pc:' + who();
  const all = () => { try { return JSON.parse(localStorage.getItem(key()) || '{}'); } catch (e) { return {}; } };
  const songNo = () => { const m = /^#listen\/[^/]+\/(\d+)/.exec(location.hash || ''); return m ? Number(m[1]) : null; };
  function save(no, fn) {
    const o = all();
    const r = o[no] || {};
    fn(r);
    r.t = Date.now();
    o[no] = r;
    try { localStorage.setItem(key(), JSON.stringify(o)); } catch (e) { /* 저장 불가 */ }
    document.dispatchEvent(new CustomEvent('yem:practice', { detail: { no } }));
  }
  window.YEM_PRACTICE = { all, who };

  let cur = null; // { no, heard(초), dur }
  function draw() {
    const box = document.querySelector('[data-pc]');
    if (!box || !cur) return;
    const r = all()[cur.no] || {};
    const total = document.querySelectorAll('#app .kline').length;
    const lines = (r.l || []).filter((i) => i < total).length;
    const h = !!r.h;
    const l = total > 0 && lines >= total;
    const hp = h ? 100 : cur.dur ? Math.min(99, Math.round((cur.heard / cur.dur) * 100)) : 0;
    const linked = window.YEM_LEAD && window.YEM_LEAD.linked && window.YEM_LEAD.linked();
    box.classList.toggle('all', h && l);
    box.innerHTML = `
      <div class="pc-h"><b>🎤 찬양팀 연습 인증</b><small>두 가지를 다 하면 이 곡 연습 완료! 선생님이 리더 라운지에서 확인해요</small></div>
      <ol class="pc-steps">
        <li class="${h ? 'ok' : ''}"><span class="pc-ic">${h ? '✅' : '🎧'}</span><div><b>1. 한 곡 끝까지 듣기</b>
          <small>${h ? '다 들었어요! 잘했어요 👏' : '아래 ▶ 를 눌러 끝까지 들으면 저절로 체크돼요'}</small><i class="pc-bar"><em style="width:${hp}%"></em></i></div></li>
        <li class="${l ? 'ok' : ''}"><span class="pc-ic">${l ? '✅' : '📖'}</span><div><b>2. 한 소절씩 소리 내어 읽기</b>
          <small>${l ? '모든 소절을 읽었어요! 👏' : `가사 줄마다 <b>✓ 읽었어요</b>를 눌러요 · ${lines}/${total}줄`}</small><i class="pc-bar"><em style="width:${total ? Math.round((lines / total) * 100) : 0}%"></em></i></div></li>
      </ol>
      ${h && l ? '<p class="pc-done">🎉 이 곡 연습 완료! 하나님께 드리는 찬양, 정말 멋져요</p>' : ''}
      ${linked ? '<p class="pc-note">✔ 리더 라운지 이름으로 선생님께 기록이 가요</p>' : '<p class="pc-note">💡 <a href="#challenge">리더 라운지</a>에 내 이름으로 들어가 있어야 선생님께 기록이 가요</p>'}`;
    document.querySelectorAll('#app .kline').forEach((k) => {
      const i = Number(k.dataset.li);
      const b = k.querySelector('.pc-ok');
      if (b) { const on = (r.l || []).includes(i); b.classList.toggle('on', on); b.textContent = on ? '✓ 읽음' : '✓ 읽었어요'; }
    });
  }
  function init() {
    const no = songNo();
    const player = document.querySelector('#app .player');
    if (no === null || !player || document.querySelector('[data-pc]')) return;
    const a = document.getElementById('song-audio');
    cur = { no, heard: 0, dur: 0 };
    const box = document.createElement('section');
    box.className = 'pc-card';
    box.dataset.pc = '';
    player.insertAdjacentElement('beforebegin', box);
    // 가사 줄마다 "✓ 읽었어요"
    document.querySelectorAll('#app .kline').forEach((k) => {
      if (k.querySelector('.pc-ok')) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pc-ok';
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const i = Number(k.dataset.li);
        const total = document.querySelectorAll('#app .kline').length;
        save(no, (r) => { const s = new Set(r.l || []); if (s.has(i)) s.delete(i); else s.add(i); r.l = [...s].sort((x, y) => x - y); r.L = total; });
        draw();
        const r = all()[no] || {};
        if ((r.l || []).length === total) cheer('📖 모든 소절을 읽었어요!');
      });
      k.appendChild(b);
    });
    if (a) {
      let last = null;
      a.addEventListener('loadedmetadata', () => { cur.dur = a.duration || 0; draw(); });
      if (a.duration) cur.dur = a.duration;
      a.addEventListener('timeupdate', () => {
        if (!cur || cur.no !== no) return;
        const t = a.currentTime;
        if (last !== null && !a.paused) { const d = t - last; if (d > 0 && d < 1.6) cur.heard += d; }
        last = t;
        cur.dur = a.duration || cur.dur;
        const r = all()[no] || {};
        if (!r.h && cur.dur && cur.heard >= cur.dur * 0.9) { save(no, (x) => { x.h = 1; }); cheer('🎧 한 곡 끝까지 들었어요!'); }
        if (Math.random() < 0.15) draw();
      });
      a.addEventListener('seeking', () => { last = null; });
      a.addEventListener('ended', () => { last = null; draw(); });
    }
    draw();
  }
  function cheer(msg) {
    const el = document.createElement('div');
    el.className = 'pc-toast';
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('out'), 2200);
    setTimeout(() => el.remove(), 2700);
  }
  const css = document.createElement('style');
  css.textContent = `
.pc-card{margin:14px 0;padding:16px 18px;border-radius:22px;background:linear-gradient(135deg,#fff7e6,#ffeef4);border:2px solid #f3c66b;box-shadow:0 8px 20px rgba(180,120,40,.12)}
.pc-card.all{background:linear-gradient(135deg,#eafaf0,#fff7e6);border-color:#7fd0a0}
.pc-h b{display:block;font-size:19px;color:#5b2a3a}.pc-h small{color:#8a6a55;font-size:13.5px}
.pc-steps{list-style:none;padding:0;margin:12px 0 0;display:grid;gap:10px}
.pc-steps li{display:grid;grid-template-columns:44px 1fr;gap:10px;align-items:center;padding:10px 12px;border-radius:16px;background:#fff}
.pc-steps li.ok{background:#eafaf0}
.pc-ic{font-size:28px;text-align:center}
.pc-steps b{display:block;font-size:16px}.pc-steps small{display:block;color:#6b5a4a;font-size:13.5px;margin:2px 0 6px}
.pc-bar{display:block;height:10px;border-radius:999px;background:#f1e7da;overflow:hidden}.pc-bar em{display:block;height:100%;background:linear-gradient(90deg,#ffb84d,#ff7a8a);border-radius:999px;transition:width .4s}
.pc-steps li.ok .pc-bar em{background:#3fb37a}
.pc-done{margin:10px 0 0;font-weight:900;color:#2f7a4f;text-align:center;font-size:16px}
.pc-note{margin:8px 0 0;font-size:12.5px;color:#8a6a55}
.kline .pc-ok{justify-self:start;border:2px solid #f3c66b;background:#fff;color:#a0661a;border-radius:999px;padding:3px 10px;font:inherit;font-size:12.5px;font-weight:800;cursor:pointer}
.kline .pc-ok.on{background:#3fb37a;border-color:#3fb37a;color:#fff}
.pc-toast{position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:600;padding:12px 20px;border-radius:999px;background:#2f2160;color:#ffd98a;font-weight:900;font-size:16px;box-shadow:0 10px 24px rgba(0,0,0,.25);transition:opacity .4s}
.pc-toast.out{opacity:0}`;
  document.head.appendChild(css);
  let q = false;
  const go = () => { if (q) return; q = true; setTimeout(() => { q = false; if (songNo() !== null) init(); else cur = null; }, 60); };
  window.addEventListener('hashchange', go);
  new MutationObserver(go).observe(document.documentElement, { childList: true, subtree: true });
  go();
})();
