/* 오늘의 깜짝 선물 상자: 하루 한 번, 톡 누르면 선물이 터져요 (처음 화면)
   - 선물: 성경 인물 포토카드 40% · 오늘의 쇼츠 25% · 윤희쌤 응원 + 영어 한 줄 20% · 반짝 보너스 XP 15%
   - 연속으로 열면 상자가 예뻐져요: 1~2일 종이 상자 → 3~6일 리본 상자 → 7일~ 황금 상자 (7일째 예수님 카드)
   - 하루를 빠뜨려도 처음부터가 아니라 한 단계만 내려가요. 주일에는 '주일 특별 상자'
   카드는 스토리북 카드첩과 같은 곳(yem.cards:<이름>)에 들어가요. */
window.GIFT = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k, d) { try { const v = localStorage.getItem('yem.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('yem.' + k, JSON.stringify(v)); } catch (e) { /* 무시 */ } },
  };
  const H = () => window.YEM_HOOKS || { who: () => 'guest', addXp() {} };
  const dk = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = () => dk(new Date());
  const yesterday = () => { const d = new Date(); d.setDate(d.getDate() - 1); return dk(d); };
  const key = () => 'gift:' + H().who();

  const CHEER = [
    ['오늘도 하나님이 너를 정말 기뻐하셔! 💛', '1', 14], ['무서울 때도 예수님이 함께 계셔요.', '3', 8], ['너는 하나님이 주신 최고의 선물이야!', '4', 14],
    ['한 뼘씩 자라는 네가 참 자랑스러워!', '5', 13], ['예수님은 언제나 약속을 지키셔요.', '1', 14], ['오늘 하루도 기쁜 소식을 전해 볼까?', '3', 14],
  ];
  function people() {
    const SB = window.STORYBOOKS; const P = window.PEOPLE || [];
    if (!SB) return [];
    const ids = new Set();
    Object.values(SB.books).forEach((b) => { (b.coverPeople || []).forEach((i) => ids.add(i)); b.pages.forEach((p) => (p.people || []).forEach((i) => ids.add(i))); });
    return [...ids].map((id) => P.find((p) => p.id === id)).filter(Boolean);
  }
  function level(streak) { return streak >= 7 ? 'gold' : streak >= 3 ? 'ribbon' : 'paper'; }
  const LV = { paper: ['종이 상자', '📦'], ribbon: ['리본 상자', '🎀'], gold: ['황금 상자', '👑'] };
  function state() {
    const s = store.get(key(), { last: '', streak: 0, got: null });
    let streak = s.streak;
    if (s.last !== today()) streak = s.last === yesterday() ? s.streak + 1 : Math.max(1, s.streak - 1) || 1;
    return { ...s, nextStreak: streak, opened: s.last === today() };
  }

  function pick(st) {
    const ppl = people();
    const cards = store.get('cards:' + H().who(), {});
    const missing = ppl.filter((p) => !cards[p.id]);
    const sunday = new Date().getDay() === 0;
    if (st.nextStreak === 7 && ppl.some((p) => p.id === 'jesus')) return { t: 'card', p: ppl.find((p) => p.id === 'jesus'), special: true };
    const r = Math.random();
    if (r < 0.4 && ppl.length) { const pool = missing.length ? missing : ppl; return { t: 'card', p: pool[Math.floor(Math.random() * pool.length)] }; }
    if (r < 0.65) return { t: 'shorts' };
    if (r < 0.85) { const c = CHEER[Math.floor(Math.random() * CHEER.length)]; return { t: 'cheer', c }; }
    return { t: 'xp', n: sunday ? 30 : 20 };
  }
  function giftView(g) {
    if (!g) return '';
    if (g.t === 'card') return `<div class="gf-got card"><img src="${esc(g.p.img || `assets/people/img/${g.p.id}.webp`)}" alt=""><div><b>${g.special ? '🎉 7일 연속! 예수님 특별 카드' : '새 포토카드!'}</b><span lang="en">${esc(g.p.en)}</span><small>${esc(g.p.koMain || g.p.ko)} · 카드첩에 들어갔어요 (+5 XP)</small><a class="ghost sm" href="#board">📒 카드첩 보기</a></div></div>`;
    if (g.t === 'shorts') return `<div class="gf-got"><span class="gf-big">🎬</span><div><b>오늘의 예수님 쇼츠!</b><small>한 번 누르면 예수님 이야기가 쭉~ 이어져요</small><a class="btn sm" href="#shorts">▶ 지금 보기</a></div></div>`;
    if (g.t === 'cheer') {
      const SB = window.STORYBOOKS; const b = SB && SB.books[g.c[1]]; const p = b && b.pages.find((x) => x.n === g.c[2]);
      return `<div class="gf-got"><img class="gf-yh" src="assets/yunhee/guide/heart.webp" alt="슈퍼스타 윤희쌤"><div><b>윤희쌤의 응원</b><small>${esc(g.c[0])}</small>${p ? `<button type="button" class="gf-say" data-gf-say="${esc(p.audio.drama || p.audio['en-f'])}" lang="en">🔊 ${esc(p.en)}</button>` : ''}</div></div>`;
    }
    return `<div class="gf-got"><span class="gf-big">⭐</span><div><b>반짝 보너스 +${g.n} XP!</b><small>${g.n > 20 ? '주일 특별 보너스예요 🙌' : '내일은 무엇이 나올까요?'}</small></div></div>`;
  }
  function html() {
    if (!window.STORYBOOKS) return '';
    const st = state();
    const lv = level(st.opened ? st.streak : st.nextStreak);
    const sunday = new Date().getDay() === 0;
    const done = st.opened ? st.streak : st.nextStreak - 1;
    const fill = done <= 0 ? 0 : done % 7 === 0 ? 7 : done % 7;
    const dots = Array.from({ length: 7 }, (_, i) => `<i class="${i < fill ? 'on' : ''}"></i>`).join('');
    if (st.opened) {
      return `<section class="gf ${lv} done" data-gf>
        <div class="gf-h"><b>🎁 오늘의 선물을 받았어요!</b><small>${st.streak}일 연속 · 내일 또 열어요</small></div>
        ${giftView(st.got)}
        <div class="gf-dots" aria-label="연속 ${st.streak}일">${dots}</div></section>`;
    }
    return `<section class="gf ${lv}" data-gf>
      <button type="button" class="gf-box" data-gf-open aria-label="오늘의 선물 상자 열기">
        <span class="gf-ico" aria-hidden="true">${sunday ? '⛪' : LV[lv][1]}</span>
        <span class="gf-t"><b>${sunday ? '주일 특별 상자' : `오늘의 ${LV[lv][0]}`}</b><small>톡 누르면 선물이 나와요!${st.nextStreak > 1 ? ` · ${st.nextStreak}일째` : ''}</small></span>
        <span class="gf-tap" aria-hidden="true">👆</span>
      </button>
      <div class="gf-dots" aria-label="연속으로 열면 상자가 예뻐져요">${dots}</div></section>`;
  }
  function open(sec) {
    const st = state();
    if (st.opened) return;
    const g = pick(st);
    if (g.t === 'card') {
      const cards = store.get('cards:' + H().who(), {});
      cards[g.p.id] = cards[g.p.id] || Date.now();
      store.set('cards:' + H().who(), cards);
      H().addXp(5);
    }
    if (g.t === 'xp') H().addXp(g.n);
    const saved = { t: g.t, special: g.special, n: g.n, c: g.c, p: g.p ? { id: g.p.id, en: g.p.en, koMain: g.p.koMain, ko: g.p.ko, img: g.p.img } : null };
    store.set(key(), { last: today(), streak: st.nextStreak, got: saved });
    sec.classList.add('pop');
    burst(sec);
    setTimeout(() => { sec.outerHTML = html(); }, 650);
  }
  function burst(sec) {
    const r = sec.getBoundingClientRect();
    for (let i = 0; i < 18; i++) {
      const s = document.createElement('span');
      s.className = 'gf-spark';
      s.textContent = ['✨', '⭐', '💛', '🎉'][i % 4];
      s.style.left = `${r.left + r.width / 2}px`; s.style.top = `${r.top + r.height / 2}px`;
      s.style.setProperty('--dx', `${Math.cos(i / 18 * 6.28) * (80 + Math.random() * 60)}px`);
      s.style.setProperty('--dy', `${Math.sin(i / 18 * 6.28) * (60 + Math.random() * 50)}px`);
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 900);
    }
  }
  const au = new Audio();
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-gf-open]');
    if (o) { open(o.closest('[data-gf]')); return; }
    const sy = e.target.closest('[data-gf-say]');
    if (sy) { au.src = sy.dataset.gfSay; au.play().catch(() => {}); }
  });

  const css = document.createElement('style');
  css.textContent = `
.gf{margin:0 0 22px;padding:14px;border-radius:24px;background:#fff8ee;border:2px solid #f0dcc0;box-shadow:0 8px 22px rgba(120,80,30,.08)}
.gf.ribbon{background:#fff1f5;border-color:#f6c6d6}.gf.gold{background:linear-gradient(135deg,#fff7d6,#ffe9a8);border-color:#e9c27a}
.gf-box{width:100%;display:flex;align-items:center;gap:14px;border:0;background:transparent;cursor:pointer;text-align:left;padding:4px;font:inherit;color:inherit}
.gf-ico{flex:none;width:64px;height:64px;border-radius:18px;display:grid;place-items:center;font-size:38px;background:#fff;box-shadow:0 6px 16px rgba(0,0,0,.08);animation:gfWig 1.4s ease-in-out infinite}
@keyframes gfWig{0%,100%{transform:rotate(0)}20%{transform:rotate(-8deg)}40%{transform:rotate(8deg)}60%{transform:rotate(-4deg)}80%{transform:rotate(4deg)}}
.gf-t b{display:block;font-size:19px}.gf-t small{display:block;font-size:13.5px;color:var(--muted);margin-top:2px}
.gf-tap{margin-left:auto;font-size:26px;animation:gfTap 1s ease-in-out infinite}
@keyframes gfTap{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
.gf.pop .gf-ico{animation:gfPop .6s ease forwards}@keyframes gfPop{to{transform:scale(1.6) rotate(20deg);opacity:0}}
.gf-dots{display:flex;gap:6px;justify-content:center;margin-top:10px}.gf-dots i{width:9px;height:9px;border-radius:50%;background:#e8dccb}.gf-dots i.on{background:#e9a35a}
.gf-h b{display:block;font-size:16px}.gf-h small{color:var(--muted);font-size:13px}
.gf-got{display:flex;gap:14px;align-items:center;margin-top:10px;padding:12px;border-radius:18px;background:#fff}
.gf-got img{width:84px;height:auto;border-radius:14px;flex:none}.gf-got .gf-yh{width:64px}
.gf-got b{display:block;font-size:16px}.gf-got span[lang]{display:block;font:800 18px Fredoka,var(--font,inherit);color:#2f2160}.gf-got small{display:block;font-size:13px;color:var(--muted);margin:2px 0 8px}
.gf-big{font-size:44px;flex:none}
.gf-say{border:0;background:#f4f0fb;color:#2f2160;border-radius:999px;padding:6px 12px;font:700 14px var(--font,inherit);cursor:pointer;text-align:left}
.gf-spark{position:fixed;z-index:600;pointer-events:none;font-size:22px;animation:gfSp .9s ease-out forwards}
@keyframes gfSp{from{transform:translate(-50%,-50%) scale(.4);opacity:1}to{transform:translate(calc(-50% + var(--dx)),calc(-50% + var(--dy))) scale(1.1);opacity:0}}
`;
  document.head.appendChild(css);
  return { html };
})();
