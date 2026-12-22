/* 홈 화면에 YEM 앱 만들기 (#addhome) · 아이폰 / 안드로이드
   스토리북 인물과 슈퍼스타 윤희쌤이 한 단계씩 알려 줘요. [앱 설치] 단추: 안드로이드 · 컴퓨터 크롬은 누르면 바로 설치 창이 떠요.
   아이폰은 애플이 홈페이지에서 바로 설치하는 것을 막아 두어서, 누를 곳을 짚어 주는 창이 떠요.
   카카오톡 안에서 열었으면 사파리 · 크롬으로 먼저 옮겨 줘요. (주소 뒤 ?install=1 이면 열자마자 설치 창) */
window.ADDHOME = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const URL_TXT = 'yem-brown.vercel.app';
  const ua = navigator.userAgent || '';
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  const isInApp = /KAKAOTALK|NAVER\(inapp|Instagram|FBAN|FBAV|BAND\/|DaumApps|\bLine\/|; wv\)/i.test(ua);
  const isKakao = /KAKAOTALK/i.test(ua);
  let deferred = null, installed = false, waiting = [];
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; waiting.splice(0).forEach((f) => f()); });
  window.addEventListener('appinstalled', () => { installed = true; deferred = null; document.querySelectorAll('.ah-cta').forEach((x) => x.remove()); doneSheet(); });

  const ICON = 'assets/app/icon-192.png';
  const ppl = (id) => `assets/people/img/${id}.webp`;
  const yh = (pic) => `assets/yunhee/guide/${pic}.webp`;

  /* 휴대폰 그림: 화면 안에 누를 곳만 반짝여요 */
  const phone = (inner, cls = '') => `<div class="ah-phone ${cls}" aria-hidden="true"><div class="ah-scr">${inner}</div></div>`;
  const urlBar = (pos) => `<div class="ah-url ${pos}"><span>🔒 ${URL_TXT}</span></div>`;
  const page = '<div class="ah-page"><i></i><i></i><i class="s"></i><i></i><i class="s"></i></div>';
  const MOCK = {
    ios1: phone(`${page}${urlBar('bottom')}<div class="ah-bar bottom"><b>‹</b><b>›</b><b class="ah-hot">⬆︎</b><b>📖</b><b>⧉</b></div>`),
    ios2: phone(`${page}${urlBar('bottom')}<div class="ah-bar bottom"><b>‹</b><b>›</b><b class="ah-hot big">⬆︎</b><b>📖</b><b>⧉</b></div>`),
    ios3: phone(`<div class="ah-sheet"><p>공유</p><span>복사</span><span>읽기 목록에 추가</span><span>즐겨찾기 추가</span><span class="ah-hot row">홈 화면에 추가 <em>⊞</em></span><span>인쇄</span></div>`),
    ios4: phone(`<div class="ah-add"><p><span>취소</span><b>홈 화면에 추가</b><span class="ah-hot txt">추가</span></p><div class="ah-add-row"><img src="${ICON}" alt=""><div><b>YEM</b><small>${URL_TXT}</small></div></div></div>`),
    and1: phone(`${urlBar('top')}<div class="ah-bar top"><b class="ah-hot">⋮</b></div>${page}`),
    and2: phone(`${urlBar('top')}${page}<div class="ah-menu"><span>새 탭</span><span>북마크</span><span>방문 기록</span><span>페이지에서 찾기</span><span class="ah-hot row">설치 및 바로가기 만들기</span><span>번역…</span></div>`),
    and3: phone(`${page}<div class="ah-dialog"><p>설치 및 바로가기 만들기</p><div class="ah-add-row ah-hot row"><img src="${ICON}" alt=""><b>설치</b></div><div class="ah-add-row"><img src="${ICON}" alt=""><b>바로가기 만들기</b></div></div>`),
    done: phone(`<div class="ah-home">${'<i></i>'.repeat(5)}<span class="ah-myicon"><img src="${ICON}" alt=""><b>YEM</b></span>${'<i></i>'.repeat(6)}</div>`),
  };

  const step = (n, mock, who, say, title, desc) => `
    <li class="ah-step">
      <div class="ah-step-t"><span class="ah-no">${n}</span><div><h3>${title}</h3><p>${desc}</p></div></div>
      <div class="ah-step-v">${mock}<div class="ah-say"><img src="${who}" alt=""><p>${say}</p></div></div>
    </li>`;

  function iosHTML() {
    return `
      <div class="ah-pre">${'<img src="' + yh('oops') + '" alt="">'}<div><b>먼저 확인! 카카오톡에서 링크를 열었나요?</b>
        <p>오른쪽 아래 <b>⋯</b> 또는 <b>나침반 🧭</b> 버튼을 눌러 <b>“Safari로 열기”</b>를 골라요. 홈 화면 추가는 <b>Safari</b>에서만 돼요!</p></div></div>
      <ol class="ah-steps">
        ${step(1, MOCK.ios1, ppl('mary-mother'), '주소를 열었으면 준비 끝! 아래쪽을 봐요 😊', 'Safari로 YEM 홈페이지 열기', `주소창에 <b>${URL_TXT}</b> 가 보이면 돼요.`)}
        ${step(2, MOCK.ios2, ppl('gabriel'), '여기예요! 네모에서 화살표가 위로 쏙 나온 버튼!', '아래 가운데 <span class="ah-key">⬆︎ 공유</span> 버튼 누르기', '네모 위로 화살표가 나온 모양이에요. 안 보이면 화면을 살짝 위로 올려 봐요. (최신 아이폰은 <b>⋯</b> 를 누른 뒤 <b>공유</b>)')}
        ${step(3, MOCK.ios3, ppl('shepherds'), '목록을 위로 쭉~ 올려서 찾아봐요!', '<span class="ah-key">⊞ 홈 화면에 추가</span> 누르기', '메뉴를 위로 밀어 올리면 아래쪽에 있어요.')}
        ${step(4, MOCK.ios4, ppl('wise-men'), '이름은 YEM! 오른쪽 위 추가를 눌러요', '오른쪽 위 <span class="ah-key">추가</span> 누르기', '이름이 <b>YEM</b> 인지 확인하고 누르면 끝!')}
        ${step(5, MOCK.done, yh('yay'), '짜잔~! 이제 아기 예수님을 누르면 바로 열려요 🎉', '홈 화면에 <b>아기 예수님 YEM 앱</b> 완성!', '앱처럼 한 번에 열리고, 공부한 기록도 그대로 이어져요.')}
      </ol>`;
  }
  function androidHTML() {
    return `
      <div class="ah-pre"><img src="${yh('oops')}" alt=""><div><b>먼저 확인! 카카오톡에서 링크를 열었나요?</b>
        <p>오른쪽 위 <b>⋮</b> 를 눌러 <b>“다른 브라우저로 열기”</b> → <b>Chrome</b>(또는 삼성 인터넷)을 골라요.</p></div></div>
      <ol class="ah-steps">
        ${step(1, MOCK.and1, ppl('mary-mother'), '크롬으로 열었으면 오른쪽 위를 봐요!', 'Chrome으로 YEM 홈페이지 열기', `주소창에 <b>${URL_TXT}</b> 가 보이면 돼요.`)}
        ${step(2, MOCK.and1.replace('ah-phone ', 'ah-phone zoom-tr '), ppl('gabriel'), '점 세 개가 세로로 있는 버튼이에요!', '오른쪽 위 <span class="ah-key">⋮</span> 누르기', '점 세 개가 세로로 서 있는 버튼이에요.')}
        ${step(3, MOCK.and2, ppl('shepherds'), '설치 및 바로가기 만들기! 찾았나요?', '<span class="ah-key">설치 및 바로가기 만들기</span> 누르기', '휴대폰에 따라 <b>“홈 화면에 추가”</b> 또는 <b>“앱 설치”</b>로 보일 수도 있어요. 모두 같은 버튼이에요!')}
        ${step(4, MOCK.and3, ppl('wise-men'), '위에 있는 설치를 골라요!', '<span class="ah-key">설치</span> 누르기 (추천)', '<b>설치</b>를 고르면 진짜 앱처럼 주소창 없이 넓게 열려요. <b>바로가기 만들기</b>는 크롬 안에서 열려요. 둘 다 괜찮아요! 다른 화면이 나오면 <b>추가</b>를 눌러요.')}
        ${step(5, MOCK.done, yh('yay'), '짜잔~! 아기 예수님 아이콘이 생겼어요 🎉', '홈 화면에 <b>아기 예수님 YEM 앱</b> 완성!', '앱처럼 한 번에 열리고, 공부한 기록도 그대로 이어져요.')}
      </ol>
      <div class="ah-tip"><b>📱 삼성 인터넷을 쓰나요?</b> 아래 <span class="ah-key">☰</span> → <span class="ah-key">현재 페이지 추가</span> → <span class="ah-key">홈 화면</span> 순서로 눌러요.</div>`;
  }

  /* ---------- 앱 설치 단추 ---------- */
  const BTN = '📲 YEM 앱 설치하기';
  const SHARE_ICO = '<svg class="ah-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.5M8 7l4-4 4 4M8 10.5H5.5v10h13v-10H16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const PLUS_ICO = '<svg class="ah-ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';
  const DOTS_ICO = '<svg class="ah-ico" viewBox="0 0 24 24" aria-hidden="true"><g fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></g></svg>';

  function homeHTML() {
    if (standalone || installed) return '';
    return `<button type="button" class="ah-cta ah-install"><img src="${ICON}" alt="" width="56" height="56"><span><b>YEM 앱 설치하기</b><small>한 번에 바로 열려요</small></span><em>설치</em></button>`;
  }
  function closeSheet() { document.querySelectorAll('.ah-pop').forEach((x) => x.remove()); }
  function sheet(html, arrow = '') {
    closeSheet();
    const d = document.createElement('div');
    d.className = 'ah-pop' + (arrow ? ' to-' + arrow : '');
    d.innerHTML = `<div class="ah-pop-in" role="dialog" aria-modal="true" aria-label="YEM 앱 설치" tabindex="-1"><button type="button" class="ah-x" aria-label="닫기">✕</button><div class="ah-pop-h"><img src="${ICON}" alt="" width="56" height="56">${html}</div>${arrow ? '<i class="ah-arrow" aria-hidden="true"></i>' : ''}`;
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.ah-x, .ah-more')) closeSheet(); });
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeSheet(); });
    document.body.appendChild(d);
    d.querySelector('.ah-pop-in').focus();
  }
  const more = '<a class="ah-more" href="#addhome" data-ah-guide="1">그림으로 자세히 보기</a>';
  function doneSheet() {
    sheet('<div><b>앱이 설치됐어요!</b><p>홈 화면에서 아기 예수님 아이콘을 찾아 눌러요.</p></div></div>');
  }
  function iosSheet() {
    const chrome = /CriOS|EdgiOS|FxiOS/.test(ua);
    const ipad = /iPad/.test(ua) || navigator.platform === 'MacIntel';
    const ver = +((ua.match(/Version\/(\d+)/) || [])[1] || 0);
    const top = ipad || chrome;
    const first = !top && ver >= 26
      ? `<li><span class="ah-k">${DOTS_ICO}</span><p>오른쪽 아래 <b>점 세 개</b>를 누르고<br><b>공유</b> ${SHARE_ICO} 를 눌러요</p></li>`
      : `<li><span class="ah-k">${SHARE_ICO}</span><p>${top ? '오른쪽 위' : '화면 아래 가운데'} <b>공유</b> 단추를 눌러요</p></li>`;
    sheet(`<div><b>아이폰은 이렇게 설치해요</b><p>아래 순서대로 눌러 주세요.</p></div></div>
      <ol class="ah-do">${first}
        <li><span class="ah-k">${PLUS_ICO}</span><p><b>홈 화면에 추가</b>를 눌러요<small>안 보이면 목록을 위로 올리거나 <span class="ah-nw">‘더 보기’를 눌러요</span></small></p></li>
        <li><span class="ah-k t">추가</span><p>오른쪽 위 <b>추가</b>를 누르면 끝!</p></li>
      </ol>${more}</div>`, top ? 'top' : ver >= 26 ? 'br' : 'bottom');
  }
  /* 카카오톡 · 네이버 앱 안에서는 설치가 안 돼요 → 사파리 · 크롬으로 옮겨요 */
  const OUT = `https://${URL_TXT}/?install=1`;
  function inAppSheet() {
    const name = isIOS ? 'Safari' : 'Chrome';
    const href = isAndroid ? `intent://${URL_TXT}/?install=1#Intent;scheme=https;package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(OUT)};end`
      : isKakao ? 'kakaotalk://web/openExternal?url=' + encodeURIComponent(OUT) : '';
    sheet(`<div><b>${name}에서 열어야 설치돼요</b><p>지금은 다른 앱 안에서 보고 있어요.</p></div></div>
      ${href ? `<a class="hud-go ah-go" href="${href}">${name}에서 열기</a><p class="ah-alt">단추가 안 되면 ${isIOS ? '화면 아래' : '화면 위'} 메뉴에서 <b>${isIOS ? 'Safari로 열기' : '다른 브라우저로 열기'}</b>를 골라요.</p>`
        : '<p class="ah-alt">화면의 메뉴 단추를 누르고 <b>Safari로 열기</b> 또는 <span class="ah-nw"><b>다른 브라우저로 열기</b></span>를 골라요.</p>'}</div>`);
  }
  function manualSheet() {
    sheet(isAndroid
      ? `<div><b>브라우저 메뉴에서 설치해요</b><p>이미 설치했다면 홈 화면에서 찾아봐요.</p></div></div>
      <ol class="ah-do"><li><span class="ah-k t">메뉴</span><p><b>⋮</b> 또는 <b>☰</b> 메뉴를 눌러요</p></li>
        <li><span class="ah-k">${PLUS_ICO}</span><p><b>홈 화면에 추가</b> 또는 <span class="ah-nw"><b>앱 설치</b>를 눌러요</span></p></li></ol>${more}</div>`
      : `<div><b>휴대폰이나 크롬에서 설치해요</b><p>컴퓨터는 크롬이나 엣지로 열면 설치할 수 있어요. 이미 설치했다면 바탕화면에서 찾아봐요.</p></div></div>${more}</div>`);
  }
  let busy = false;
  async function install() {
    if (busy) return;
    if (standalone) { sheet('<div><b>이미 앱으로 열었어요!</b><p>따로 설치하지 않아도 돼요.</p></div></div>'); return; }
    if (isInApp) return inAppSheet();
    if (isIOS) return iosSheet();
    busy = true;
    try {
      // 설치 준비 신호가 조금 늦게 올 수 있어서 잠깐 기다려요
      if (!deferred && 'onbeforeinstallprompt' in window) await new Promise((ok) => { waiting.push(ok); setTimeout(ok, 2500); });
      if (!deferred) return manualSheet();
      const p = deferred; deferred = null; closeSheet();
      await p.prompt();
    } catch (err) { manualSheet(); } finally { busy = false; }
  }
  document.addEventListener('click', (e) => {
    if (e.target.closest('.ah-install')) { e.preventDefault(); install(); }
  });
  if (/[?&]install=1/.test(location.search)) {
    history.replaceState(null, '', location.pathname + location.hash);
    if (!standalone) setTimeout(() => (isIOS || isInApp ? install()
      : sheet(`<div><b>YEM 앱을 설치할까요?</b><p>홈 화면에서 한 번에 열 수 있어요.</p></div></div><button type="button" class="hud-go ah-go ah-install">${BTN}</button></div>`)), 600);
  }

  function render(tab) {
    const t = tab || (isAndroid ? 'android' : 'ios');
    return `
      <section class="sb-banner big page" aria-label="홈 화면에 YEM 앱 만들기">
        <img class="sb-banner-img" src="assets/banner/addhome.webp" alt="휴대폰 홈 화면에 생긴 아기 예수님 YEM 앱 아이콘" width="900" height="768" fetchpriority="high">
        <div class="sb-banner-t">
          <p class="sb-banner-k">ADD TO HOME SCREEN · 홈 화면에 추가</p>
          <h1 class="sb-banner-big">홈 화면에<br><em>YEM 앱</em> 만들기</h1>
          <p class="sb-banner-q" lang="en">“One tap, and you’re in!”</p>
          <p class="sb-banner-ko">아기 예수님을 누르면 바로 열려요</p>
          <p class="sb-banner-pill">🍎 아이폰 · 🤖 안드로이드 · 1분이면 끝!</p>
        </div>
      </section>
      ${standalone ? '<p class="ah-done-note">🎉 지금 이미 홈 화면 앱으로 열었어요! 잘했어요.</p>' : ''}
      <div class="ah-why"><img src="${ICON}" alt=""><div><b>왜 홈 화면에 추가하면 좋을까요?</b>
        <p>주소를 찾을 필요 없이 <b>아기 예수님 아이콘을 한 번</b> 누르면 바로 열려요. 화면도 넓어지고, <b>이어하기</b>로 공부하던 곳부터 바로 시작해요.</p></div></div>
      ${standalone ? '' : `<button type="button" class="hud-go ah-install ah-big">${BTN}</button><p class="ah-or">단추가 안 되면 그림을 보면서 따라 해요</p>`}
      <div class="ah-tabs" role="tablist">
        <button type="button" role="tab" class="ah-tab ${t === 'ios' ? 'on' : ''}" data-ah-tab="ios" aria-selected="${t === 'ios'}">🍎 아이폰 (Safari)</button>
        <button type="button" role="tab" class="ah-tab ${t === 'android' ? 'on' : ''}" data-ah-tab="android" aria-selected="${t === 'android'}">🤖 안드로이드 (Chrome)</button>
      </div>
      <div class="ah-body" data-ah-os="${t}">${t === 'ios' ? iosHTML() : androidHTML()}</div>
      <div class="ah-end"><img src="${yh('heart')}" alt=""><p><b>슈퍼스타 윤희쌤</b>어려우면 주일에 선생님께 휴대폰을 보여 주세요. 같이 만들어 줄게요! 💛</p></div>`;
  }
  function bind(root) {
    root.addEventListener('click', async (e) => {
      const tb = e.target.closest('[data-ah-tab]');
      if (tb) {
        const t = tb.dataset.ahTab;
        root.querySelectorAll('.ah-tab').forEach((b) => { b.classList.toggle('on', b === tb); b.setAttribute('aria-selected', String(b === tb)); });
        const body = root.querySelector('.ah-body');
        body.dataset.ahOs = t;
        body.innerHTML = t === 'ios' ? iosHTML() : androidHTML();
      }
    });
  }
  return { render, bind, homeHTML, install, isIOS, isAndroid };
})();
