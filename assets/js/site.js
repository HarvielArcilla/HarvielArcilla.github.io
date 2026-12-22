(function () {
  var root = document.documentElement;
  root.classList.add('js');

  var FINISHES = {
    clay:      { name: 'Clay & Glass', fonts: null },
    porcelain: { name: 'Porcelain', fonts: 'family=Fraunces:ital,opsz,wght@0,9..144,400..700;1,9..144,400..700' },
    ink:       { name: 'Two Inks', fonts: 'family=Archivo+Black' },
    plaster:   { name: 'Plaster', fonts: 'family=Instrument+Serif:ital@0;1' },
    wall:      { name: 'Night Wall', fonts: 'family=Rubik+Spray+Paint&family=Rubik:wght@500..800' },
    foil:      { name: 'Foil', fonts: 'family=Unbounded:wght@400..800' },
    arc:       { name: 'ARC', fonts: 'family=Pixelify+Sans:wght@400..700&family=VT323' }
  };

  function loadFonts(key) {
    var f = FINISHES[key] && FINISHES[key].fonts;
    if (!f || document.getElementById('font-' + key)) return;
    var l = document.createElement('link');
    l.rel = 'stylesheet'; l.id = 'font-' + key;
    l.href = 'https://fonts.googleapis.com/css2?' + f + '&display=swap';
    document.head.appendChild(l);
  }

  function store(key) { try { localStorage.setItem('finish', key); } catch (e) {} }

  var spray = null;
  function setFinish(key, remember) {
    if (!FINISHES[key]) key = 'foil';
    loadFonts(key);
    root.setAttribute('data-finish', key);
    document.querySelectorAll('.dock [data-pick]').forEach(function (b) {
      var on = b.getAttribute('data-pick') === key;
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (remember) { store(key); try { localStorage.setItem('picked', '1'); } catch (e) {} }
    var picked = remember || key !== 'foil';
    try { picked = picked || localStorage.getItem('picked') === '1'; } catch (e) {}
    var label = document.getElementById('dock-name');
    if (label) label.textContent = picked ? FINISHES[key].name : 'Try another look';
    if (spray) spray.clear();
    document.dispatchEvent(new CustomEvent('finishchange', { detail: key }));
  }
  window.siteFinish = {
    keys: Object.keys(FINISHES),
    current: function () { return root.getAttribute('data-finish'); },
    set: function (k) { setFinish(k, true); }
  };

  // menu
  var nav = document.getElementById('nav');
  if (nav) {
    var toggle = nav.querySelector('.nav-toggle');
    toggle.addEventListener('click', function () {
      nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', nav.classList.contains('open'));
    });
    nav.querySelectorAll('ul a').forEach(function (a) {
      a.addEventListener('click', function () { nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); });
    });
  }

  // finish dock
  document.querySelectorAll('.dock [data-pick]').forEach(function (b) {
    b.addEventListener('click', function () { setFinish(b.getAttribute('data-pick'), true); });
  });
  var shuffle = document.getElementById('dock-shuffle');
  if (shuffle) shuffle.addEventListener('click', function () {
    var keys = Object.keys(FINISHES), cur = root.getAttribute('data-finish'), next = cur;
    while (next === cur) next = keys[Math.floor(Math.random() * keys.length)];
    setFinish(next, true);
  });
  setFinish(root.getAttribute('data-finish') || 'foil', false);

  // entrance + current section in the nav
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -6% 0px' });
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });

    if (nav) {
      var links = {};
      nav.querySelectorAll('a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          var a = links[e.target.id];
          if (a && e.isIntersecting) {
            Object.keys(links).forEach(function (k) { links[k].classList.remove('on'); });
            a.classList.add('on');
          }
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      document.querySelectorAll('main section[id]').forEach(function (s) { spy.observe(s); });
    }
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
  }

  // one light source that follows the pointer (shadows, ink offset, foil angle)
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = window.matchMedia('(pointer: fine)').matches;
  if (fine && !still) {
    var tx = 8, ty = 8, x = 8, y = 8, running = false;
    window.addEventListener('pointermove', function (e) {
      tx = 6 + (0.5 - e.clientX / window.innerWidth) * 9;
      ty = 6 + (0.5 - e.clientY / window.innerHeight) * 9;
      if (!running) { running = true; requestAnimationFrame(step); }
    }, { passive: true });
    var step = function () {
      x += (tx - x) * 0.12; y += (ty - y) * 0.12;
      root.style.setProperty('--sx', x.toFixed(1) + 'px');
      root.style.setProperty('--sy', y.toFixed(1) + 'px');
      // unitless -1..1 tilt for effects that need angles
      root.style.setProperty('--lx', ((x - 6) / 4.5).toFixed(3));
      root.style.setProperty('--ly', ((y - 6) / 4.5).toFixed(3));
      if (Math.abs(tx - x) > 0.05 || Math.abs(ty - y) > 0.05) requestAnimationFrame(step); else running = false;
    };
  }

  // spray paint on the wall finish: drag on the background
  var canvas = document.getElementById('spray');
  if (canvas && fine) {
    var ctx = canvas.getContext('2d');
    var colors = ['#3cff8f', '#ff4fd8', '#ffd23f', '#5ad1ff'];
    var ci = 0, down = false, lx = 0, ly = 0;
    var size = function () {
      var w = document.documentElement.clientWidth, h = document.documentElement.scrollHeight;
      if (canvas.width === w && canvas.height === h) return;
      canvas.width = w; canvas.height = h;
      canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    };
    size(); window.addEventListener('resize', size); window.addEventListener('load', size);
    spray = { clear: function () { ctx.clearRect(0, 0, canvas.width, canvas.height); } };
    var onWall = function (t) {
      return root.getAttribute('data-finish') === 'wall' &&
        !t.closest('a, button, input, .raised, .pressed, .glass, .nav, .dock, h1, h2, h3, p, li, img, figure, code');
    };
    var puff = function (px, py) {
      for (var i = 0; i < 26; i++) {
        var a = Math.random() * Math.PI * 2, d = Math.random() * Math.random() * 26;
        ctx.globalAlpha = 0.08 + Math.random() * 0.18;
        ctx.fillStyle = colors[ci];
        ctx.beginPath(); ctx.arc(px + Math.cos(a) * d, py + Math.sin(a) * d, 0.6 + Math.random() * 1.8, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 0.05; ctx.beginPath(); ctx.arc(px, py, 14, 0, 7); ctx.fill();
    };
    window.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || !onWall(e.target)) return;
      size();
      down = true; lx = e.pageX; ly = e.pageY; ci = (ci + 1) % colors.length; puff(lx, ly);
      e.preventDefault();
    });
    window.addEventListener('pointermove', function (e) {
      if (!down) return;
      var dx = e.pageX - lx, dy = e.pageY - ly, n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
      for (var i = 1; i <= n; i++) puff(lx + dx * i / n, ly + dy * i / n);
      lx = e.pageX; ly = e.pageY;
    });
    window.addEventListener('pointerup', function () { down = false; });
  }

  // copy email
  var copy = document.getElementById('copy');
  if (copy) copy.addEventListener('click', function () {
    var text = document.getElementById('email');
    var done = function () { copy.textContent = 'Copied'; setTimeout(function () { copy.textContent = 'Copy'; }, 1800); };
    var select = function () { var r = document.createRange(); r.selectNodeContents(text); var s = getSelection(); s.removeAllRanges(); s.addRange(r); copy.textContent = 'Selected'; };
    try { navigator.clipboard.writeText(text.textContent).then(done, select); } catch (err) { select(); }
  });
})();
