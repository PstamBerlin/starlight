// Starlight's site: day and night, the pages to look at, and their sounds (loaded only when they are turned on)
(function () {
  'use strict';
  const root = document.documentElement, $ = (id) => document.getElementById(id), S = window.Springy;
  const PAGES = {
    home: ['Home', 'Your games and apps are on the lower screen, and the one you chose is big on the upper screen. Make the tiles bigger or smaller, move them, or put them in folders.', 'a game chosen on the lower screen and shown big on the upper one'],
    widgets: ['Widgets', 'Put a clock, the calendar, your music, a photo or your Starfolk between your games. Each one can be small, wide or big.', 'music, the date, a clock and a waving Starfolk between the games'],
    starfolks: ['Starfolks', 'Make yourself, your family and your friends. Each new Starfolk gets one try at a rare dance move: 1 in 100 gets it, and keeps it forever.', 'a Starfolk on the upper screen and six to choose from below'],
    friends: ['Friends', 'Write or draw to people you know. You become friends in the same room, and nobody else can write to you.', 'a chat with a drawing of a smiling face'],
    dance: ['Media', 'Play your own music, photos and videos. The record turns, and your Starfolks can dance to the beat.', 'a record turning while five Starfolks dance'],
    badges: ['Achievements', 'Earn them by playing, trying different consoles, or making a Starfolk. Some are for stopping early or taking a day off.', 'fifteen achievements, six of them earned']
  };
  let page = 'home', song = null, on = false, back = 0;
  const night = () => root.dataset.sky === 'night';

  function screens(fly) {
    const img = $('screens');
    img.src = 'img/' + page + (night() ? '-night' : '') + '.webp';
    img.alt = 'Starlight, ' + PAGES[page][0] + ': ' + PAGES[page][2];
    if (fly && !S.still) { img.classList.remove('fly'); void img.offsetWidth; img.classList.add('fly'); }
  }
  function sky(name, glide) {
    root.dataset.sky = name;
    document.querySelectorAll('.sky button').forEach((b) => { const it = b.dataset.sky === name; b.classList.toggle('on', it); b.setAttribute('aria-pressed', it); });
    document.querySelector('meta[name=theme-color]').content = name === 'night' ? '#0b0916' : '#f7f5ff';
    S.placePill(document.querySelector('.sky'), glide);
    screens(false);
  }
  document.querySelectorAll('.sky button').forEach((b) => b.addEventListener('click', () => { sky(b.dataset.sky, true); try { localStorage.setItem('sky', b.dataset.sky); } catch (e) { /* (not kept, then) */ } }));

  function open(name, first) {
    page = name;
    document.querySelectorAll('.pick').forEach((b) => { const it = b.dataset.page === name; b.classList.toggle('on', it); b.setAttribute('aria-pressed', it); if (it && !first) S.pop(b); });
    $('name').textContent = PAGES[name][0]; $('words').textContent = PAGES[name][1]; $('tag').hidden = name !== 'friends';
    screens(!first);
    if (on && !first) {
      const a = new Audio('snd/' + name + '.mp3'); a.volume = 0.8; song.volume = 0.12;   // (the song makes room for it)
      a.play().catch(() => {}); clearTimeout(back); back = setTimeout(() => { if (on) song.volume = 0.4; }, 900);
    }
  }
  document.querySelectorAll('.pick').forEach((b) => b.addEventListener('click', () => open(b.dataset.page)));

  function hush() { on = false; if (song) song.pause(); $('sound').textContent = 'Turn sound on'; $('sound').setAttribute('aria-pressed', 'false'); }
  $('sound').addEventListener('click', () => {
    if (on) { hush(); return; }
    if (!song) { song = new Audio('snd/song.mp3'); song.loop = true; }
    song.volume = 0.4; on = true;
    $('sound').textContent = 'Turn sound off'; $('sound').setAttribute('aria-pressed', 'true');
    song.play().catch(hush);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && on) hush(); });

  sky(root.dataset.sky, false); open('home', true); S.reveal();
  if (document.fonts) document.fonts.ready.then(() => S.placePill(document.querySelector('.sky'), false));
  addEventListener('resize', () => S.placePill(document.querySelector('.sky'), false));
})();
