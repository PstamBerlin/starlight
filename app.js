/* Starlight site: day and night, sound, and the little Starlight in the page. */
(function () {
  'use strict';
  const root = document.documentElement, $ = (id) => document.getElementById(id);
  const S = window.Springy;

  /* ---------- day and night ---------- */
  const seg = $('theme-seg'), segBtns = [...seg.querySelectorAll('button')];
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* no remembering without storage */ } }
  };
  function isNight() { return root.getAttribute('data-theme') === 'night'; }
  function themeName() { return isNight() ? 'night' : 'day'; }
  function paintSeg(animate) {
    segBtns.forEach((b) => {
      const on = b.dataset.themeChoice === themeName();
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
    });
    if (S) S.placePill(seg, animate);
  }
  function setTheme(t, animate) {
    root.setAttribute('data-theme', t); paintSeg(animate);
    if (animate) store.set('starlight-theme', t);
    deviceRepaint();
  }
  segBtns.forEach((b) => b.addEventListener('click', () => setTheme(b.dataset.themeChoice, true)));
  if (!root.getAttribute('data-theme')) root.setAttribute('data-theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'day');
  paintSeg(false);
  window.addEventListener('resize', () => paintSeg(false));

  /* ---------- sound: only after the visitor turns it on ---------- */
  const soundBtn = $('sound'), player = new Audio();
  let soundOn = false, playing = '';
  function play(file) {
    if (!soundOn) { if (playing) { player.pause(); playing = ''; } return; }
    if (playing !== file) { playing = file; player.src = 'sounds/' + file; player.loop = file === 'song.mp3'; }
    player.play().catch(() => { /* the browser may still say no; then it stays quiet */ });
  }
  soundBtn.addEventListener('click', () => {
    soundOn = !soundOn;
    soundBtn.setAttribute('aria-checked', soundOn); soundBtn.textContent = soundOn ? 'Sound on' : 'Sound off';
    play(currentSound());
  });
  function currentSound() {
    if (!page) return 'song.mp3';
    const a = APPS.find((x) => x.id === page.app);
    return (a.sound || 'home') + '.mp3';
  }

  /* ---------- the little Starlight ---------- */
  const APPS = [
    { id: 'widgets', name: 'Widgets', icon: 'pictures/i-widgets.webp', line: 'A clock, a calendar, music, a photo and your Starfolk, each in three sizes.', pages: ['widgets'], sound: 'widgets' },
    { id: 'starfolks', name: 'Starfolks', icon: 'pictures/i-starfolks.webp', line: 'Little people with hats, outfits and 64 dances.', pages: ['starfolks'], sound: 'starfolks' },
    { id: 'friends', name: 'Friends', icon: 'pictures/i-friends.webp', line: 'Write and draw to people you know.', pages: ['friends'], sound: 'friends', test: true },
    { id: 'badges', name: 'Badges', icon: 'pictures/i-badges.webp', line: '15 achievements. Some are for stopping early or taking a day off.', pages: ['badges'], sound: 'badges' },
    { id: 'dance', name: 'Media player', icon: 'pictures/i-dance.webp', line: 'A turning record, photos, videos and a voice recorder.', pages: ['dance'], sound: 'dance' },
    { id: 'stickers', name: 'Stickers', icon: 'stickers/cat.webp', line: '40 to earn by playing, never bought.', pages: ['stickers', 'home-with-stickers'], test: true },
    { id: 'plaza', name: 'Plaza', icon: 'pictures/i-plaza.webp', line: 'A square with a fountain, where Starfolks walk, wave and dance.', pages: ['plaza-tile'], test: true },
    { id: 'meetwork', name: 'Meetwork', icon: 'pictures/i-meetwork.webp', line: 'Two consoles pass each other and their Starfolks visit.', pages: ['meetwork-waiting', 'meetwork-greeting', 'meetwork-present'], test: true }
  ];
  const NIGHT = new Set(['home', 'widgets', 'starfolks', 'friends', 'dance', 'badges']);
  const ALT = {
    widgets: 'Both screens with the widgets page', starfolks: 'Both screens with the Starfolks page', friends: 'The friends page',
    dance: 'The media player', badges: 'The achievements page', stickers: 'The stickers page', 'home-with-stickers': 'The home screen with stickers on it',
    'plaza-tile': 'The Plaza tile on the home screen', 'meetwork-waiting': 'Visitors are waiting at the gate', 'meetwork-greeting': 'A visitor at the gate', 'meetwork-present': 'A visitor with a present'
  };
  const grid = $('grid'), upperHome = $('upper-home'), pageTop = $('page-top'), pageBottom = $('page-bottom');
  const big = $('big'), bigImg = $('big-img'), tag = $('tag'), bigName = $('big-name'), bigLine = $('big-line');
  const btnA = $('btn-a'), btnB = $('btn-b'), btnX = $('btn-x'), btnY = $('btn-y'), wordA = $('btn-a-word'), status = $('dev-status');
  let page = null;            // { app, step } when a page is open, else null

  const tiles = () => [...grid.querySelectorAll('.tile')];
  // the frame round the chosen tile: it is pulled across to the next one (Springy's glideCard)
  const frame = document.createElement('span'); frame.className = 'sp-cardpill'; frame.setAttribute('aria-hidden', 'true'); grid.append(frame);
  function selectTile(i, focus, was) {
    const old = tiles()[selectedIndex()], from = was || (old && S && !grid.hidden ? S.boxIn(old, grid) : null), moved = was || (old && tiles()[i] !== old);
    tiles().forEach((t, n) => { const on = n === i; t.setAttribute('aria-current', on); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
    renderHome();
    if (S && from && moved) { S.glideCard(grid, frame, from, tiles()[i]); S.pop(tiles()[i]); S.pop(bigImg); }
  }
  function selectedIndex() { return tiles().findIndex((t) => t.getAttribute('aria-current') === 'true'); }
  function selectedApp() { const t = tiles()[selectedIndex()]; return APPS.find((a) => a.id === t.dataset.app); }

  function renderHome() {
    const a = selectedApp() || APPS[0];
    bigImg.src = a.icon; bigName.textContent = a.name; bigLine.textContent = a.line;
    tag.textContent = a.test ? 'Being tested' : 'Works now'; tag.classList.toggle('test', !!a.test);
  }
  function picName(p) { return p + (isNight() && NIGHT.has(p) ? '-night' : '') + '.webp'; }
  function renderPage() {
    const a = APPS.find((x) => x.id === page.app), p = a.pages[page.step], src = 'pictures/' + picName(p);
    $('page-top-img').src = src; $('page-top-img').alt = ALT[p] + ' on Starlight, ' + themeName() + '.';
    $('page-bottom-img').src = src; $('page-bottom-img').alt = '';
    pageTop.hidden = pageBottom.hidden = false; upperHome.hidden = grid.hidden = true;
    status.hidden = true; $('device').classList.add('paged');
    wordA.textContent = page.step < a.pages.length - 1 ? 'Go on' : 'The end';
    btnA.disabled = page.step >= a.pages.length - 1;
    btnX.disabled = btnY.disabled = true; btnB.disabled = false;
    play(currentSound());
  }
  function closePage() {
    page = null; pageTop.hidden = pageBottom.hidden = true; upperHome.hidden = grid.hidden = false; status.hidden = false; $('device').classList.remove('paged');
    wordA.textContent = 'Open'; btnA.disabled = btnX.disabled = btnY.disabled = false; btnB.disabled = true;
    play(currentSound());
  }
  function openPage() {
    const a = selectedApp(); if (!a) return;
    page = { app: a.id, step: 0 }; renderPage(); rise(pageTop, pageBottom); btnB.focus();
  }
  // what comes onto the two screens rises in, like a panel
  function rise(...nodes) { for (const n of nodes) { n.classList.remove('rise'); void n.offsetWidth; n.classList.add('rise'); } }
  function goHome() { if (page) { closePage(); rise(upperHome, grid); selectTile(selectedIndex(), true); } }

  btnA.addEventListener('click', () => { if (!page) openPage(); else if (page.step < APPS.find((x) => x.id === page.app).pages.length - 1) { page.step++; renderPage(); rise(pageTop, pageBottom); } });
  btnB.addEventListener('click', goHome);
  // the buttons drawn inside a picture can be pressed too (the real ones below do the same)
  const DRAWN = {
    'meetwork-waiting': (x, y) => y < .2 ? btnA : y > .83 ? btnB : null,
    'meetwork-greeting': (x, y) => y < .78 ? null : x < .5 ? btnA : btnB,
    'meetwork-present': (x, y) => y < .78 ? null : btnB,
    stickers: (x, y) => y > .85 && x < .34 ? btnA : null
  };
  function drawnAt(e) {
    if (!page) return null;
    const find = DRAWN[APPS.find((x) => x.id === page.app).pages[page.step]], r = pageBottom.getBoundingClientRect();
    return find ? find((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height) : null;
  }
  pageBottom.addEventListener('click', (e) => { const b = drawnAt(e); if (b) b.click(); });
  pageBottom.addEventListener('pointermove', (e) => pageBottom.classList.toggle('can-press', !!drawnAt(e)));
  $('home-btn').addEventListener('click', (e) => { e.preventDefault(); goHome(); });
  const SIZES = ['', 'big-size', 'small-size'], sizeOf = new WeakMap();
  btnX.addEventListener('click', () => { const t = tiles()[selectedIndex()]; if (!t) return; const n = (sizeOf.get(t) || 0) + 1; sizeOf.set(t, n); t.classList.remove('big-size', 'small-size'); if (SIZES[n % 3]) t.classList.add(SIZES[n % 3]); });
  btnY.addEventListener('click', () => {
    const list = tiles(), i = selectedIndex(), j = (i + 1) % list.length, was = S ? S.boxIn(list[i], grid) : null;
    if (j < i) grid.insertBefore(list[i], list[j]); else grid.insertBefore(list[j], list[i]);
    selectTile(j, false, was);
  });

  // one tile is chosen at a time; the arrow keys move, Enter opens, Escape and Backspace go back
  // a click only chooses a tile, like moving the cursor there; the A button (or Enter) opens it
  grid.addEventListener('click', (e) => { const t = e.target.closest('.tile'); if (!t) return; e.preventDefault(); selectTile(tiles().indexOf(t), false); });
  grid.addEventListener('keydown', (e) => {
    const t = e.target.closest('.tile'); if (!t) return;
    const list = tiles(), i = list.indexOf(t); let n = null;
    if (e.key === 'Enter') { e.preventDefault(); openPage(); return; }
    if (e.key === 'ArrowRight') n = (i + 1) % list.length; else if (e.key === 'ArrowLeft') n = (i - 1 + list.length) % list.length;
    else if (e.key === 'ArrowDown') n = (i + 4) % list.length; else if (e.key === 'ArrowUp') n = (i - 4 + list.length) % list.length;
    if (n !== null) { e.preventDefault(); selectTile(n, true); }
  });
  grid.addEventListener('focusin', (e) => { const t = e.target.closest('.tile'); if (!t) return; const i = tiles().indexOf(t); if (i !== selectedIndex()) selectTile(i, false); });

  // while a page is open, Escape and Backspace are the B button, wherever the focus is
  document.addEventListener('keydown', (e) => { if (page && (e.key === 'Escape' || e.key === 'Backspace') && !e.target.closest('input,textarea')) { e.preventDefault(); goHome(); } });
  function deviceRepaint() { if (page) renderPage(); }

  selectTile(1, false);
  btnB.disabled = true;
  root.classList.add('js');
  paintSeg(false);
  if (S) S.reveal();
})();
