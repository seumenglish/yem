/* YEM 사진 꾸미기 (리더 라운지 인증 사진)
   찍거나 고른 사진을 둥근 네모 프레임에 넣고, 날마다 다른 예수님(7가지)이 축복해 줘요.
   프레임 색 · 무늬 · 스티커는 아이 마음대로. 아기들도 누르기만 하면 돼요.
   PHOTO_FRAME.open(file, { day: 1~7, name }) → 꾸민 사진(dataURL) 또는 취소하면 null */
window.PHOTO_FRAME = (() => {
  const A = 'assets/frame/';
  const JESUS = [
    ['j1', 'God bless you!', '오늘도 축복해'],
    ['j2', 'Grow strong!', '쑥쑥 자라라'],
    ['j3', 'I love you!', '너를 사랑해'],
    ['j4', 'Well done!', '참 잘했어'],
    ['j5', 'I pray for you!', '너를 위해 기도해'],
    ['j6', 'You can do it!', '힘내, 할 수 있어'],
    ['j7', 'I am always with you!', '언제나 함께해'],
  ];
  const COLORS = [['#fff4d6', '#e9b64f'], ['#ffd6e3', '#f08cab'], ['#d9f0ff', '#6fb4e6'], ['#dff5e6', '#6cc48e'], ['#e8dcff', '#9a7be0'], ['#1a1530', '#ffd98a']];
  const PATTERNS = ['none', 'dots', 'stars', 'hearts'];
  const PAT_NAME = { none: '무늬 없음', dots: '땡땡이', stars: '별', hearts: '하트' };
  const STICKERS = ['s-heart', 's-sun', 's-flower', 's-rainbow', 's-dove', 's-pray'];
  const S = 1080; // 결과 사진 너비 (높이는 사진 비율대로)
  // 맨 위 그림 띠 (바이블 그래머 그림, 원래 비율 그대로) · 아래 춤추는 친구들
  // 11/22(추수감사 챌린지)까지는 추수 · 감사 그림, 그 뒤에는 크리스마스 그림이 저절로 나와요
  const XMAS = new Date() > new Date('2026-11-22T23:59:59+09:00');
  const BANDS = XMAS
    ? [['xband2', '베들레헴 마구간'], ['xband1', '노을 진 베들레헴'], ['xband3', '목자들의 밤'], ['xband4', '동방박사의 별'], ['xband5', '성전 가는 길']]
    : [['band5', '포도나무 예수님'], ['band4', '다윗과 룻의 추수'], ['band6', '약속의 땅 열매'], ['band3', '노아의 감사'], ['band1', '함께 자라요'], ['band2', '사계절 감사']];
  // 추수감사 때는 평상복 친구들, 크리스마스 때는 트리 스웨터 친구들
  const KIDS = XMAS ? ['kid1', 'kid5', 'kid8', 'kid2'] : ['kid3', 'kid6', 'kid4', 'kid7'];
  const cache = {};
  const load = (src) => cache[src] || (cache[src] = new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }));

  function rr(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  function star(g, cx, cy, R) {
    g.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5; const rr2 = i % 2 ? R * 0.45 : R; g.lineTo(cx + rr2 * Math.cos(a), cy + rr2 * Math.sin(a)); }
    g.closePath(); g.fill();
  }
  function heart(g, cx, cy, s) {
    g.beginPath(); g.moveTo(cx, cy + s * 0.35);
    g.bezierCurveTo(cx - s, cy - s * 0.35, cx - s * 0.45, cy - s, cx, cy - s * 0.45);
    g.bezierCurveTo(cx + s * 0.45, cy - s, cx + s, cy - s * 0.35, cx, cy + s * 0.35); g.fill();
  }

  // 2026-12-07 윤희쌤: "틀이 너무 커서 아이들 얼굴이 작아요" → 사진은 거의 꽉 차게(원래 비율), 얇은 테두리만.
  // 친구 · 예수님 · 몇 주차 이름표 · 말씀은 사진 아래 띠에만 (인물을 절대 가리지 않아요). 스티커는 계속 붙일 수 있어요.
  const B = 22, FOOT = 210;
  function layout(st) {
    const pw = S - B * 2;
    const ph = Math.round(pw * Math.min(4 / 3, Math.max(3 / 4, st.photo.height / st.photo.width)));
    st.IN = { x: B, y: B, w: pw, h: ph, r: 36 };
    st.H = B + ph + FOOT;
  }
  async function draw(cv, st) {
    const g = cv.getContext('2d');
    const [bg, accent] = COLORS[st.color];
    const IN = st.IN, H = st.H;
    if (cv.height !== H) cv.height = H;
    // 테두리 바탕 + 무늬
    g.fillStyle = bg; g.fillRect(0, 0, S, H);
    g.save(); g.globalAlpha = st.color === 5 ? 0.35 : 0.45; g.fillStyle = accent;
    for (let y = 18, row = 0; y < H; y += 64, row++) {
      for (let x = row % 2 ? 50 : 18; x < S; x += 64) {
        if (st.pattern === 'dots') { g.beginPath(); g.arc(x, y, 9, 0, Math.PI * 2); g.fill(); }
        if (st.pattern === 'stars') star(g, x, y, 13);
        if (st.pattern === 'hearts') heart(g, x, y + 4, 14);
      }
    }
    g.restore();
    // 사진: 크게, 원래 비율 (아주 길쭉한 사진만 가운데를 조금 맞춰요)
    const p = st.photo;
    g.save(); rr(g, IN.x, IN.y, IN.w, IN.h, IN.r); g.clip();
    const k = Math.max(IN.w / p.width, IN.h / p.height);
    g.drawImage(p, IN.x + (IN.w - p.width * k) / 2, IN.y + (IN.h - p.height * k) / 2, p.width * k, p.height * k);
    g.restore();
    g.lineWidth = 6; g.strokeStyle = '#fff'; rr(g, IN.x, IN.y, IN.w, IN.h, IN.r); g.stroke();
    // 아래 띠: 친구(왼쪽) · 이름표+말씀(가운데) · 예수님(오른쪽) — 사진 위로 올라가지 않아요
    const fy = IN.y + IN.h, fh = FOOT;
    const font = '"Pretendard Variable", Pretendard, "Malgun Gothic", sans-serif';
    const fit = async (src, maxW, maxH, cx) => {
      const im = await load(src); const sc = Math.min(maxW / im.width, maxH / im.height);
      const w = im.width * sc, h = im.height * sc;
      g.save(); g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = 10; g.drawImage(im, cx - w / 2, fy + fh - 8 - h, w, h); g.restore();
    };
    await fit(A + KIDS[(st.day - 1) % KIDS.length] + '.webp', 150, fh - 20, 22 + 75);
    const J = JESUS[st.jesus];
    await fit(A + J[0] + '.webp', 170, fh - 14, S - 22 - 85);
    const cx = S / 2, tag = st.tag || `YEM 감사기도 · DAY ${st.day}${st.name ? ` · ${st.name}` : ''}`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    let fs = 38; g.font = `900 ${fs}px ${font}`;
    while (g.measureText(tag).width > 620 && fs > 24) { fs -= 2; g.font = `900 ${fs}px ${font}`; }
    const tw = g.measureText(tag).width + 48;
    g.fillStyle = '#1a1530'; rr(g, cx - tw / 2, fy + 22, tw, fs + 24, (fs + 24) / 2); g.fill();
    g.fillStyle = '#ffd98a'; g.fillText(tag, cx, fy + 22 + (fs + 24) / 2 + 1);
    const ink = st.color === 5 ? '#ffd98a' : '#6b4a2a';
    g.fillStyle = st.color === 5 ? '#fff' : '#b5740f'; g.font = `900 32px ${font}`; g.fillText(`${J[1]} ${J[2]}`, cx, fy + 118);
    g.fillStyle = ink; g.font = `800 24px ${font}`;
    g.fillText(XMAS ? 'Today a Savior has been born to you. · 누가복음 2:11' : 'Give thanks to the LORD, for he is good. · 시편 107:1', cx, fy + 168);
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    // 스티커 (사진 위 어디든 · 끌어서 옮겨요)
    for (const s of st.stickers) { const im = await load(A + s.id + '.webp'); const w = s.size; g.drawImage(im, s.x - w / 2, s.y - (w * im.height / im.width) / 2, w, w * im.height / im.width); }
  }

  function open(file, opt = {}) {
    return new Promise(async (resolve) => {
      let photo;
      try { photo = await createImageBitmap(file); } catch (e) {
        try { photo = await load(URL.createObjectURL(file)); } catch (e2) { resolve(null); return; }
      }
      const st = { photo, day: opt.day || 1, name: opt.name || '', tag: opt.tag || '', jesus: ((opt.day || 1) - 1) % 7, color: 0, pattern: 'none', stickers: [] };
      layout(st);
      const el = document.createElement('div');
      el.className = 'pf';
      el.innerHTML = `<div class="pf-in" role="dialog" aria-modal="true" aria-label="사진 꾸미기">
        <p class="pf-h">예쁘게 꾸며요!</p>
        <div class="pf-cv"><canvas width="${S}" height="${st.H}"></canvas></div>
        <div class="pf-row" aria-label="프레임 색">${COLORS.map((c, i) => `<button type="button" class="pf-col ${i ? '' : 'on'}" data-col="${i}" style="--c:${c[0]};--a:${c[1]}" aria-label="색 ${i + 1}"></button>`).join('')}</div>
        <div class="pf-row" aria-label="무늬">${PATTERNS.map((p) => `<button type="button" class="pf-pat ${p === 'none' ? 'on' : ''}" data-pat="${p}">${PAT_NAME[p]}</button>`).join('')}</div>
        <div class="pf-row pf-st" aria-label="스티커 붙이기">${STICKERS.map((s) => `<button type="button" data-st="${s}"><img src="${A}${s}.webp" alt=""></button>`).join('')}<button type="button" class="pf-undo" data-undo>하나 빼기</button></div>
        <div class="pf-row pf-j" aria-label="예수님 고르기">${JESUS.map((j, i) => `<button type="button" class="${i === st.jesus ? 'on' : ''}" data-j="${i}"><img src="${A}${j[0]}.webp" alt="${j[2]}"></button>`).join('')}</div>
        <p class="pf-tip">스티커를 눌러 붙이고, 손가락으로 끌어서 옮겨요 (얼굴을 가리면 옆으로!)</p>
        <div class="pf-btns"><button type="button" class="pf-no" data-cancel>그만할래요</button><button type="button" class="pf-ok" data-ok>이대로 올리기</button></div>
      </div>`;
      document.body.appendChild(el);
      document.documentElement.classList.add('pf-lock');
      const cv = el.querySelector('canvas');
      let busy = false, again = false;
      const redraw = async () => { if (busy) { again = true; return; } busy = true; await draw(cv, st); busy = false; if (again) { again = false; redraw(); } };
      if (document.fonts && document.fonts.ready) await document.fonts.ready;
      redraw();
      const done = (v) => { el.remove(); document.documentElement.classList.remove('pf-lock'); resolve(v); };
      el.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (!b) return;
        if (b.dataset.col) { st.color = +b.dataset.col; el.querySelectorAll('.pf-col').forEach((x) => x.classList.toggle('on', x === b)); redraw(); }
        else if (b.dataset.pat) { st.pattern = b.dataset.pat; el.querySelectorAll('.pf-pat').forEach((x) => x.classList.toggle('on', x === b)); redraw(); }
        else if (b.dataset.st) {
          const n = st.stickers.length;
          const IN = st.IN; st.stickers.push({ id: b.dataset.st, size: 150, x: n % 2 ? IN.x + IN.w - 100 : IN.x + 100, y: IN.y + 100 + (Math.floor(n / 2) * 160) % Math.max(160, IN.h - 200) });
          redraw();
        }
        else if (b.dataset.undo !== undefined) { st.stickers.pop(); redraw(); }
        else if (b.dataset.j) { st.jesus = +b.dataset.j; el.querySelectorAll('.pf-j button').forEach((x) => x.classList.toggle('on', x === b)); redraw(); }
        else if (b.dataset.cancel !== undefined) done(null);
        else if (b.dataset.ok !== undefined) done(cv.toDataURL('image/jpeg', 0.86));
      });
      // 스티커 끌어서 옮기기
      let drag = null;
      const pos = (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * S, y: ((e.clientY - r.top) / r.height) * st.H }; };
      cv.addEventListener('pointerdown', (e) => {
        const p = pos(e);
        for (let i = st.stickers.length - 1; i >= 0; i--) {
          const s = st.stickers[i];
          if (Math.hypot(p.x - s.x, p.y - s.y) < s.size * 0.6) { drag = { s, dx: p.x - s.x, dy: p.y - s.y }; st.stickers.splice(i, 1); st.stickers.push(s); cv.setPointerCapture(e.pointerId); e.preventDefault(); return; }
        }
      });
      cv.addEventListener('pointermove', (e) => {
        if (!drag) return; const p = pos(e);
        drag.s.x = p.x - drag.dx; drag.s.y = p.y - drag.dy;
        redraw();
      });
      const end = () => { drag = null; };
      cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    });
  }
  return { open, JESUS };
})();
