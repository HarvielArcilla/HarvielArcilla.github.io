// Playful bits: playable project cards, a signature move per finish,
// Baybayin name, clocks, keyboard shortcuts.
(function () {
  var root = document.documentElement;
  var fine = window.matchMedia('(pointer: fine)').matches;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finish = function () { return root.getAttribute('data-finish'); };
  var isBackground = function (t) {
    return !t.closest('a, button, input, label, .raised, .pressed, .glass, .nav, .dock, h1, h2, h3, p, li, img, figure, code, .ww');
  };
  var typing = function (t) { return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); };

  /* ---------- wirdwatcher: rate a word ---------- */
  var WORDS = [
    ['petrichor', 'the smell of earth after rain'],
    ['sonder', 'realizing every passerby has a life as vivid as your own'],
    ['defenestrate', 'to throw someone or something out of a window'],
    ['kerfuffle', 'a commotion or fuss'],
    ['susurrus', 'a soft whispering or rustling sound'],
    ['lugubrious', 'looking or sounding sad and dismal'],
    ['bamboozle', 'to trick or deceive'],
    ['serendipity', 'finding something good by chance'],
    ['mellifluous', 'sweet and smooth to hear'],
    ['discombobulate', 'to confuse or disconcert'],
    ['gossamer', 'something very light, thin and delicate'],
    ['syzygy', 'three celestial bodies lined up in a row'],
    ['flibbertigibbet', 'a frivolous, flighty person'],
    ['cattywampus', 'askew; not lined up right'],
    ['gobbledygook', 'language that is needlessly hard to understand'],
    ['ephemeral', 'lasting a very short time'],
    ['crepuscular', 'relating to twilight'],
    ['snollygoster', 'a shrewd, unprincipled person'],
    ['quokka', 'a small wallaby that always seems to be smiling'],
    ['brouhaha', 'a noisy, overexcited reaction']
  ];
  var hash = function (str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  var ww = document.getElementById('ww');
  if (ww) {
    var input = document.getElementById('ww-input');
    var verdict = document.getElementById('ww-verdict');
    var p1 = document.getElementById('ww-p1'), p2 = document.getElementById('ww-p2'), you = document.getElementById('ww-you');
    var idx, friends;
    var day = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 864e5);
    var show = function (i, label) {
      idx = (i + WORDS.length) % WORDS.length;
      var w = WORDS[idx], h = hash(w[0]);
      friends = [Math.round(24 + (h % 19)) / 10, Math.round(26 + ((h >>> 7) % 21)) / 10];
      document.getElementById('ww-word').textContent = w[0];
      document.getElementById('ww-def').textContent = w[1];
      document.getElementById('ww-label').textContent = label;
      p1.style.left = (friends[0] / 5 * 100) + '%'; p1.firstChild.textContent = 'Pip ' + friends[0].toFixed(1);
      p2.style.left = (friends[1] / 5 * 100) + '%'; p2.firstChild.textContent = 'Ari ' + friends[1].toFixed(1);
      you.hidden = true; input.value = ''; ww.removeAttribute('data-bucket');
      verdict.textContent = 'Rate it out of 5.0, then press Enter. Pip and Ari are example friends.';
    };
    show(day, 'Word of the day');
    input.addEventListener('input', function () {
      var d = input.value.replace(/[^0-9.]/g, '');
      if (/^\d\d$/.test(d)) d = d[0] + '.' + d[1];
      if (/^\d{3,}$/.test(d)) d = d[0] + '.' + d[1];
      var n = parseFloat(d);
      if (!isNaN(n) && n > 5) d = '5.0';
      input.value = d;
      if (!isNaN(n)) ww.setAttribute('data-bucket', Math.min(5, Math.max(1, Math.ceil(Math.min(n, 5) || 1)))); else ww.removeAttribute('data-bucket');
    });
    input.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var r = parseFloat(input.value);
      if (isNaN(r)) { verdict.textContent = 'Type a number from 0.0 to 5.0 first.'; return; }
      r = Math.min(5, Math.max(0, r)); input.value = r.toFixed(1);
      you.hidden = false; you.style.left = (r / 5 * 100) + '%';
      var avg = (friends[0] + friends[1]) / 2, diff = r - avg;
      verdict.innerHTML = Math.abs(diff) < 0.25
        ? '<b>In sync:</b> within a hair of your friends.'
        : diff > 0 ? '<b>Hot take:</b> ' + diff.toFixed(2) + ' above your friends.'
                   : '<b>Cold take:</b> ' + (-diff).toFixed(2) + ' below your friends.';
    });
    document.getElementById('ww-next').addEventListener('click', function () {
      show(idx + 1 + Math.floor(Math.random() * (WORDS.length - 1)), 'Random word');
      input.focus({ preventScroll: true });
    });
  }

  /* ---------- Mistriply: deal a new problem ---------- */
  var deal = document.getElementById('deal');
  if (deal) deal.addEventListener('click', function () {
    var a = BigInt(10000 + Math.floor(Math.random() * 90000));
    var b = BigInt(1000 + Math.floor(Math.random() * 9000));
    var fmt = function (n) { return n.toLocaleString('en-US'); };
    document.getElementById('m-a').textContent = fmt(a);
    document.getElementById('m-b').textContent = '× ' + fmt(b);
    var c = document.getElementById('m-c');
    if (still) { c.textContent = fmt(a * b); return; }
    var target = fmt(a * b), t0 = performance.now();
    var roll = function (now) {
      var k = Math.min(1, (now - t0) / 450);
      c.textContent = target.replace(/\d/g, function (d, i) { return i / target.length < k ? d : String(Math.floor(Math.random() * 10)); });
      if (k < 1) requestAnimationFrame(roll); else c.textContent = target;
    };
    requestAnimationFrame(roll);
  });

  /* ---------- Poole: ask to join ---------- */
  var join = document.getElementById('join');
  if (join) join.addEventListener('click', function () {
    var on = join.getAttribute('aria-pressed') !== 'true';
    join.setAttribute('aria-pressed', on ? 'true' : 'false');
    join.textContent = on ? 'Requested' : 'Ask to join';
    document.getElementById('going').textContent = (on ? 4 : 3) + ' going';
    var faces = document.getElementById('faces');
    if (on) { var i = document.createElement('i'); i.className = 'me'; faces.insertBefore(i, document.getElementById('going')); }
    else { var me = faces.querySelector('.me'); if (me) me.remove(); }
  });

  /* ---------- name in Baybayin ---------- */
  var name = document.querySelector('.hero h1.name');
  if (name) {
    var on = function () { name.classList.add('bay-on'); }, off = function () { name.classList.remove('bay-on'); };
    if (fine) { name.addEventListener('mouseenter', on); name.addEventListener('mouseleave', off); }
    name.addEventListener('click', function () { if (!fine) name.classList.toggle('bay-on'); });
    name.addEventListener('focus', on); name.addEventListener('blur', off);
  }

  /* ---------- Seattle and Baltimore clocks ---------- */
  var clocks = document.getElementById('clocks');
  if (clocks) {
    var tick = function () {
      clocks.querySelectorAll('[data-tz]').forEach(function (b) {
        b.textContent = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: b.getAttribute('data-tz') }).format(new Date());
      });
      var parts = new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', weekday: 'short', timeZone: 'America/Los_Angeles' }).formatToParts(new Date());
      var h = +parts.find(function (p) { return p.type === 'hour'; }).value;
      var wd = parts.find(function (p) { return p.type === 'weekday'; }).value;
      var weekend = wd === 'Sat' || wd === 'Sun';
      var s = h < 7 ? 'probably asleep' : h < 9 ? 'probably making coffee'
        : h < 18 ? (weekend ? 'probably outside' : 'probably at work')
        : h < 23 ? 'probably building something' : 'should be asleep';
      document.getElementById('status').textContent = s;
    };
    tick(); setInterval(tick, 30000);
  }

  /* ---------- keyboard: F cycles finishes, typing "wird" pops a word ---------- */
  var buf = '';
  var popWord = function () {
    var w = WORDS[Math.floor(Math.random() * WORDS.length)][0];
    var el = document.createElement('div');
    el.className = 'pop'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<b></b><span></span>';
    el.firstChild.textContent = w; el.lastChild.textContent = (Math.round(Math.random() * 50) / 10).toFixed(1);
    el.style.left = (12 + Math.random() * 70) + 'vw';
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2600);
  };
  /* ---------- ARC: CRT power-on and a small command prompt ---------- */
  var crt = document.querySelector('.porthole .well');
  var powerOn = function () {
    if (!crt || still) return;
    crt.classList.remove('crt-on'); void crt.offsetWidth; crt.classList.add('crt-on');
  };
  document.addEventListener('finishchange', function (e) { if (e.detail === 'arc') powerOn(); });
  if (finish() === 'arc') powerOn();

  var cli = document.getElementById('cli-in'), out = document.getElementById('cli-out');
  if (cli) {
    var go = function (id) { var el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); };
    var COMMANDS = {
      help: function () { return 'projects  work  school  renders  email  github  wird  finish  clear'; },
      projects: function () { go('projects'); return 'Opening projects...'; },
      work: function () { go('experience'); return 'Opening experience...'; },
      school: function () { go('education'); return 'Opening education...'; },
      renders: function () { setTimeout(function () { location.href = 'rendering.html'; }, 400); return 'Loading renders...'; },
      email: function () { go('contact'); return 'hk.arcilla@gmail.com'; },
      github: function () { return 'github.com/HarvielArcilla'; },
      wird: function () { popWord(); return 'Rate it out of 5.0.'; },
      finish: function () {
        var keys = window.siteFinish.keys, i = keys.indexOf(finish());
        setTimeout(function () { window.siteFinish.set(keys[(i + 1) % keys.length]); }, 300);
        return 'Switching finish...';
      },
      clear: function () { return ''; },
      whoami: function () { return 'Harviel Arcilla, Software Engineer, Seattle, WA'; },
      dir: function () { return 'projects  work  school  renders  about'; }
    };
    COMMANDS.ls = COMMANDS.dir; COMMANDS.cls = COMMANDS.clear;
    cli.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var c = cli.value.trim().toLowerCase(); cli.value = '';
      if (!c) return;
      out.textContent = COMMANDS[c] ? COMMANDS[c]() : 'Bad command or file name: ' + c + '. Type help.';
    });
  }

  document.addEventListener('keydown', function (e) {
    if (typing(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (finish() === 'arc' && cli && e.key.length === 1) { cli.focus({ preventScroll: true }); return; }
    var k = e.key.toLowerCase();
    if (k === 'f' && window.siteFinish) {
      var keys = window.siteFinish.keys, i = keys.indexOf(window.siteFinish.current());
      window.siteFinish.set(keys[(i + (e.shiftKey ? keys.length - 1 : 1)) % keys.length]);
    }
    buf = (buf + k).slice(-4);
    if (buf === 'wird') { popWord(); buf = ''; }
  });

  /* ---------- Porcelain: stamp painted rosettes on the background ---------- */
  var stamps = document.getElementById('stamps');
  window.addEventListener('pointerdown', function (e) {
    if (finish() !== 'porcelain' || e.button !== 0 || !isBackground(e.target) || !stamps) return;
    var s = document.createElement('span');
    s.className = 'stamp';
    s.style.left = e.pageX + 'px'; s.style.top = e.pageY + 'px';
    s.style.setProperty('--r', Math.floor(Math.random() * 360) + 'deg');
    s.style.setProperty('--z', (0.7 + Math.random() * 0.6).toFixed(2));
    stamps.appendChild(s);
    while (stamps.children.length > 60) stamps.firstChild.remove();
  });
  document.addEventListener('finishchange', function () { if (stamps) stamps.innerHTML = ''; });

  /* ---------- Two Inks: drag to pull the inks out of register ---------- */
  var mis = { on: false, x0: 0, y0: 0, x: 0, y: 0 };
  var setMis = function () { root.style.setProperty('--misx', mis.x.toFixed(1) + 'px'); root.style.setProperty('--misy', mis.y.toFixed(1) + 'px'); };
  window.addEventListener('pointerdown', function (e) {
    if (finish() !== 'ink' || e.button !== 0 || !isBackground(e.target)) return;
    mis.on = true; mis.x0 = e.clientX - mis.x * 4; mis.y0 = e.clientY - mis.y * 4; e.preventDefault();
  });
  window.addEventListener('pointermove', function (e) {
    if (!mis.on) return;
    mis.x = Math.max(-28, Math.min(28, (e.clientX - mis.x0) / 4));
    mis.y = Math.max(-28, Math.min(28, (e.clientY - mis.y0) / 4));
    setMis();
  });
  window.addEventListener('pointerup', function () {
    if (!mis.on) return; mis.on = false;
    if (still) { mis.x = mis.y = 0; setMis(); return; }
    var back = function () {
      mis.x *= 0.86; mis.y *= 0.86; setMis();
      if (Math.abs(mis.x) + Math.abs(mis.y) > 0.2) requestAnimationFrame(back); else { mis.x = mis.y = 0; setMis(); }
    };
    requestAnimationFrame(back);
  });

  /* ---------- Plaster: a measuring crosshair ---------- */
  if (fine) {
    var xh = document.createElement('div');
    xh.className = 'xh'; xh.setAttribute('aria-hidden', 'true');
    xh.innerHTML = '<i class="xh-v"></i><i class="xh-h"></i><span></span>';
    document.body.appendChild(xh);
    var label = xh.lastChild;
    window.addEventListener('pointermove', function (e) {
      if (finish() !== 'plaster') return;
      xh.style.setProperty('--x', e.clientX + 'px'); xh.style.setProperty('--y', e.clientY + 'px');
      label.textContent = 'x ' + Math.round(e.pageX) + '  y ' + Math.round(e.pageY);
    }, { passive: true });
  }

  /* ---------- first visit: nudge the shuffle button ---------- */
  var seen = false;
  try { seen = localStorage.getItem('picked') === '1'; } catch (e) {}
  var shuffle = document.getElementById('dock-shuffle');
  if (!seen && shuffle && !still) setTimeout(function () { shuffle.classList.add('wiggle'); }, 3500);
})();
