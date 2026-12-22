(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const pad = n => String(n).padStart(2, '0');
  const arrow = '<svg aria-hidden="true"><use href="#arrow"/></svg>';
  const entries = window.STORYBOOKS.books;
  const photoOptions = [
    ['shelf', '신약 1권과 12권을 앞에 놓은 서가 연출 이미지입니다.', '서가에 놓인 YEM 바이블스토리북 신약 시리즈'],
    ['hero', '신약 그림책 표지 · 연출 이미지', 'YEM 바이블스토리북 신약 교재의 앞표지'],
    ['inside', '신약 1권 12~13쪽 · 연출 이미지', '마리아와 엘리사벳이 만나는 신약 1권의 두 장면']
  ];
  const gallery = byId('main-photo');
  const photoButtons = Array.from(byId('photos').children);
  let photoIndex = 0;
  function showPhoto(img) {
    const frame = img.parentElement;
    const ready = !!img.naturalWidth;
    frame.classList.toggle('ready', ready);
    frame.classList.toggle('fallback-on', !ready);
    if (img === gallery) {
      byId('caption').textContent = ready ? photoOptions[photoIndex][1] :
        photoIndex === 2 ? '신약 1권 낱말과 첫 이야기' : '신약 13권과 1권의 앞표지';
    } else if (!ready) {
      frame.querySelector('figcaption').textContent = '신약 1권 낱말과 첫 이야기';
    }
  }
  document.querySelectorAll('.photograph').forEach(img => {
    img.addEventListener('load', () => showPhoto(img));
    img.addEventListener('error', () => showPhoto(img));
    if (img.complete) showPhoto(img);
  });
  photoButtons.forEach((button, n) => button.addEventListener('click', () => {
    photoIndex = n;
    photoButtons.forEach((b, i) => b.setAttribute('aria-pressed', String(i === n)));
    const fallback = gallery.previousElementSibling;
    fallback.className = 'fallback ' + (n === 2 ? 'pages' : 'covers');
    const fallbackImgs = fallback.querySelectorAll('img');
    fallbackImgs[0].src = n === 2 ? 'pages/02.jpg' : 'covers/nt13.jpg';
    fallbackImgs[1].src = n === 2 ? 'pages/03.jpg' : 'covers/nt01.jpg';
    gallery.alt = photoOptions[n][2];
    gallery.src = '../assets/edition/2027-' + photoOptions[n][0] + '.jpg';
    if (gallery.complete) showPhoto(gallery);
  }));

  const video = byId('movie'), audio = byId('narration'), picker = byId('volume');
  const notice = byId('notice');
  for (let i = 2; i <= 20; i++) picker.add(new Option(pad(i) + ' ' + entries[i].ko, i));
  audio.addEventListener('play', () => { video.pause(); notice.hidden = true; });
  video.addEventListener('play', () => { audio.pause(); notice.hidden = true; });
  let activeBook = 1;
  function choose(n) {
    if (n === activeBook) return;
    activeBook = n;
    audio.pause();
    video.pause();
    picker.value = String(n);
    const row = entries[n];
    notice.hidden = true;
    byId('episode').textContent = pad(n);
    byId('movie-name').textContent = row.title;
    byId('read-now').textContent = n + '권 전자책 펼치기';
    byId('read-now').insertAdjacentHTML('beforeend', arrow);
    byId('read-now').href = '../#book/' + n + '/1';
    audio.src = '../' + row.mp3;
    audio.setAttribute('aria-label', n + '권 영어 낭독');
    const path = '../assets/books/nt2027/NT' + pad(n) + '_en';
    video.poster = path + '.webp';
    video.src = path + '.mp4';
    video.setAttribute('aria-label', n + '권 영어 자막 영상');
  }
  picker.addEventListener('change', () => choose(Number(picker.value)));
  function playFirst(player) {
    choose(1);
    const target = matchMedia('(max-width: 780px)').matches ? player : byId('experience');
    target.scrollIntoView({block:'center'});
    player.focus({preventScroll:true});
    player.play().catch(error => {
      if (error.name !== 'AbortError') {
        notice.textContent = '아래 재생 버튼을 누르거나 전자책에서 다시 시도해 주세요.';
        notice.hidden = false;
      }
    });
  }
  byId('play-audio').addEventListener('click', () => playFirst(audio));
  byId('play-movie').addEventListener('click', () => playFirst(video));
  window.addEventListener('pagehide', () => { video.pause(); audio.pause(); });

  const samples = [
    [2,2,'이야기 속 낱말','세 번 읽으며 모르는 낱말에만 동그라미로 표시해요.'],
    [3,14,'영어 그림책','열두 장면을 보며 영어 문장을 소리 내어 읽어요.'],
    [15,16,'한국어로 다시 읽기','영어로 들은 내용을 우리말로 확인해요.'],
    [17,17,'말씀과 쓰기','말씀을 읽고 이야기를 나눈 뒤, 핵심 문장을 따라 써요.'],
    [18,18,'인물, 퀴즈와 기도','등장인물을 찾고 퀴즈를 푼 뒤 함께 기도해요.'],
    [19,19,'나만의 색칠 그림','이야기 속 한 장면을 내 색으로 완성해요.']
  ];
  const dialog = byId('viewer'), paper = byId('paper'), sampleImg = byId('sample-page');
  let page = 2;
  function zoom(big) {
    paper.classList.toggle('big', big);
    byId('zoom').textContent = big ? '한 쪽 보기' : '크게 보기';
    paper.scrollTo(0, 0);
  }
  function readPage(p) {
    page = Math.min(19, Math.max(2, p));
    const section = samples.find(([start,end]) => start <= page && page <= end);
    byId('page-name').textContent = '1권 ' + page + '쪽　' + section[2];
    sampleImg.alt = byId('page-name').textContent;
    sampleImg.src = 'pages/' + pad(page) + '.jpg';
    byId('prev-page').disabled = page === 2;
    byId('next-page').disabled = page === 19;
    zoom(false);
  }
  function openPrint(start) {
    video.pause();
    readPage(start);
    dialog.showModal();
  }
  byId('open-print').addEventListener('click', () => openPrint(2));
  for (const [start,end,title,description] of samples) {
    const li = document.createElement('li'), button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-haspopup', 'dialog');
    button.innerHTML = '<i>' + start + (end === start ? '' : '–' + end) + '쪽</i><span><b>' +
      title + '</b><small>' + description + '</small></span>' + arrow;
    button.addEventListener('click', () => openPrint(start));
    li.append(button);
    byId('samples').append(li);
  }
  byId('prev-page').addEventListener('click', () => readPage(page - 1));
  byId('next-page').addEventListener('click', () => readPage(page + 1));
  byId('zoom').addEventListener('click', () => zoom(!paper.classList.contains('big')));
  byId('close-reader').addEventListener('click', () => dialog.close());
  dialog.addEventListener('keydown', event => {
    if (paper.classList.contains('big')) return;
    if (event.key === 'ArrowLeft') readPage(page - 1);
    if (event.key === 'ArrowRight') readPage(page + 1);
  });
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

  const shelf = byId('shelf'), ranges = byId('ranges');
  function showBooks(start) {
    Array.from(ranges.children).forEach((button,i) =>
      button.setAttribute('aria-pressed', String(i * 5 + 1 === start)));
    shelf.replaceChildren();
    for (let n=start; n<start+5; n++) {
      const li = document.createElement('li'), link = document.createElement('a');
      link.href = '../#book/' + n + '/1';
      const cover = new Image(601,849);
      cover.alt = '';
      cover.loading = 'lazy';
      cover.src = 'covers/nt' + pad(n) + '.jpg';
      const num = document.createElement('small'), name = document.createElement('strong');
      num.textContent = 'BOOK ' + pad(n);
      name.textContent = entries[n].ko;
      link.append(cover,num,name);
      li.append(link);
      shelf.append(li);
    }
  }
  for (const start of [1,6,11,16]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = start + '–' + (start + 4) + '권';
    b.setAttribute('aria-controls','shelf');
    b.addEventListener('click', () => showBooks(start));
    ranges.append(b);
  }
  showBooks(1);
})();
