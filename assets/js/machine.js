// The ARC computer: a short introduction, driven by scroll position.
// The hero photo turns out to be on the computer's screen. The computer turns once and
// its screen changes with each line of the introduction, then the camera goes in to the projects.
// The model is baked from Computer.blend by assets/3d/export_web.py.
import * as THREE from '../vendor/three/three.module.min.js';
import { GLTFLoader } from '../vendor/three/GLTFLoader.js';
import { RoomEnvironment } from '../vendor/three/RoomEnvironment.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (v) => Math.min(1, Math.max(0, v));
const ramp = (p, a, b) => { const t = clamp((p - a) / (b - a)); return t * t * (3 - 2 * t); };

/* Each finish is a material for the same model. */
const LOOKS = {
  foil:      { body: '#2b2b38', keys: '#101018', trim: '#e6e2ff', metal: .75, rough: .34, irid: .28, env: .5, glow: '#d9d2ff',
               lights: [['#cfc6ff', 90, 8, 7, 8], ['#23e0d0', 60, 6, 0, -8], ['#ff8fca', 40, -5, 6, 1]] },
  clay:      { body: '#e4e3ec', keys: '#b9b8cc', trim: '#2f4bd8', metal: 0, rough: .62, coat: .3, env: .42, glow: '#b9c5ff',
               lights: [['#ffffff', 30, 7, 9, 7], ['#93a5ff', 16, 4, 2, -9]] },
  porcelain: { body: '#ffffff', keys: '#1d3fc4', trim: '#1d3fc4', metal: 0, rough: .22, coat: 1, env: .5, glow: '#a9bcff',
               lights: [['#ffffff', 26, 7, 9, 7], ['#6f8be8', 18, 4, 2, -9]] },
  ink:       { toon: true, body: '#ff48b0', keys: '#0078bf', trim: '#ffe800', env: 0, glow: '#ffe800', lights: [['#ffffff', 190, 9, 8, 7]] },
  plaster:   { body: '#dcd6cb', keys: '#6d655b', trim: '#171615', metal: 0, rough: 1, env: .3, glow: '#f1ebdf',
               lights: [['#fff3df', 46, 6, 10, 8]] },
  wall:      { body: '#3a3a42', keys: '#141417', trim: '#3cff8f', metal: .1, rough: .7, env: .25, glow: '#3cff8f',
               lights: [['#3cff8f', 90, 5, 4, 8], ['#ff4fd8', 90, 6, 3, -8]] },
  arc:       { body: '#d3cdb0', keys: '#4b4b4e', trim: '#8b8878', metal: .1, rough: .7, env: .45, glow: '#7dff9b',
               lights: [['#fffbe8', 46, 7, 9, 7]] }
};

/* Camera: [progress, position, look-at]. It starts head-on, where the photo sits exactly
   on the screen. The last stop is computed to fill the view with the screen. */
const SHOTS = [
  [0,   V(12, 0, 0),      V(0, 0, 0)],
  [.14, V(15, 4.6, 7),    V(.7, -.9, 0)],
  [.42, V(15.5, 3, -5),   V(.7, -.9, 0)],
  [.60, V(15, 3.6, 4.5),  V(.7, -.9, 0)],
  [.76, V(15, 2.2, -3),   V(.6, -.8, 0)],
  [.85, V(13, .7, 0),     V(0, -.25, 0)],
  [.94, null,             V(0, 0, 0)],
  [1,   null,             V(0, 0, 0)]
];
const TURN = [.19, .42];                             // one full turn
const CUTS = [.305, .55, .72];                       // photo | Stanford | interests | projects (first cut is at the back of the turn)

const LINES = ['C:\\HARVIEL> dir projects', '', '  COMMONPLACE', '  TREECHATS', '  WIRDWATCHER', '', '3 projects found', 'C:\\HARVIEL> open *'];
const type = (lines, k) => lines.join('\n').slice(0, Math.round(clamp(k) * lines.join('\n').length)).split('\n');

export async function start(section) {
  const canvas = section.querySelector('canvas');
  const captions = [...section.querySelectorAll('[data-from]')];
  const hero = document.querySelector('.hero'), frameEl = hero.querySelector('.porthole'), well = frameEl.querySelector('.well');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 80);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
  const lights = new THREE.Group(); scene.add(lights);

  const gltf = await new GLTFLoader().loadAsync(new URL('../3d/computer.glb', import.meta.url).href);
  const parts = {}, meshes = [], body = new THREE.Group(); body.position.x = .3; scene.add(body);
  for (const node of [...gltf.scene.children]) {
    const holder = new THREE.Group(); holder.add(node); holder.position.x = -.3; body.add(holder); parts[node.name] = holder;
    node.traverse((m) => { if (m.isMesh) { m.userData.role = m.material.name; m.userData.part = node.name; meshes.push(m); } });
  }

  /* ----- the screen: a slightly curved sheet with a live canvas on it ----- */
  const scr = document.createElement('canvas'); scr.width = 1024; scr.height = 900;
  const ctx = scr.getContext('2d');
  const tex = new THREE.CanvasTexture(scr); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const W = 3.03, H = 2.66, geo = new THREE.PlaneGeometry(W, H, 24, 20), pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) { const u = pos.getX(i) / W * 2, v = pos.getY(i) / H * 2; pos.setZ(i, .1 * (1 - .5 * (u * u + v * v))); }
  const screen = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  screen.rotation.y = Math.PI / 2; parts.monitor.add(screen);
  const glow = new THREE.PointLight('#fff', 0, 9, 1.6); glow.position.set(2.1, -.6, 0); parts.monitor.add(glow);

  const load = (src) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = src; });
  const site = new URL('../img/site/', import.meta.url).href;
  const shots = await Promise.all([load(site + 'commonplace-doc.webp'), load(site + 'treechats-editor.webp'), load(site + 'hike.webp'), load(site + 'grad.webp')]);
  try { await Promise.all([document.fonts.load('48px "VT323"'), document.fonts.load('48px "Noto Sans Tagalog"', 'ᜑ')]); } catch (e) { /* falls back to monospace */ }

  let look = LOOKS.foil, drawn = '';
  const win = (x, y, w, h, title, k, paint) => {
    if (k <= 0) return;
    const s = .86 + .14 * k;
    ctx.save(); ctx.globalAlpha = k;
    ctx.translate(x + w / 2, y + h / 2); ctx.scale(s, s); ctx.translate(-w / 2, -h / 2);
    ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    ctx.fillStyle = '#17171d'; ctx.fillRect(0, 0, w, h); ctx.shadowColor = 'transparent';
    ctx.fillStyle = look.glow; ctx.fillRect(0, 0, w, 34);
    ctx.fillStyle = '#111116'; ctx.font = '30px "VT323", monospace'; ctx.textBaseline = 'middle'; ctx.fillText(title, 14, 18);
    ctx.beginPath(); ctx.rect(0, 34, w, h - 34); ctx.clip(); ctx.translate(0, 34); paint(w, h - 34);
    ctx.restore();
  };
  const cover = (img) => (w, h) => { if (!img) return; const s = Math.max(w / img.width, h / img.height); ctx.drawImage(img, 0, 0, img.width * s, img.height * s); };
  const word = (w, h) => {
    ctx.fillStyle = '#343a43'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f3ead6'; ctx.font = '700 58px "Bricolage Grotesque", sans-serif'; ctx.fillText('petrichor', 30, 62);
    ctx.fillStyle = '#7cc4a6'; ctx.font = '800 92px "Bricolage Grotesque", sans-serif'; ctx.fillText('4.7', 30, 152);
    ['#e8826b', '#e9a873', '#e8c77f', '#afc28f', '#7cc4a6'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(30 + i * (w - 60) / 5, 218, (w - 60) / 5 - 6, 12); });
  };
  const print = (lines, x, y, size, step, caret) => {
    ctx.font = `${size}px "VT323", monospace`; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = look.glow;
    lines.forEach((l, i) => ctx.fillText(l, x, y + i * step));
    if (caret) ctx.fillRect(x + 6 + ctx.measureText(lines[lines.length - 1]).width, y + (lines.length - 1) * step - size * .68, size * .42, size * .78);
  };
  function drawScreen(p) {
    const part = CUTS.filter((c) => p >= c).length, photo = part === 0, since = part ? p - CUTS[part - 1] : 0;
    const w1 = ramp(p, .79, .83), w2 = ramp(p, .83, .87), w3 = ramp(p, .87, .91), crt = photo ? ramp(p, 0, .08) : 1;
    // The picture collapses to a line and opens again when the screen changes in view.
    const flick = Math.max(0, ...CUTS.slice(1).map((c) => 1 - Math.abs(p - c) / .014));
    const key = [part, crt.toFixed(2), Math.min(since, .16).toFixed(3), flick.toFixed(2), w1.toFixed(2), w2.toFixed(2), w3.toFixed(2), look.glow].join();
    if (key === drawn) return; drawn = key;
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    ctx.fillStyle = '#060608'; ctx.fillRect(0, 0, 1024, 900);
    if (photo) {
      if (shots[2]) ctx.drawImage(shots[2], 0, (900 - 1024) / 2, 1024, 1024);
      if (look.toon) {                            // print the photo in one ink, like the page does
        ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, 1024, 900);
        ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = look.body; ctx.fillRect(0, 0, 1024, 900);
        ctx.globalCompositeOperation = 'source-over';
      }
    } else {
      const g = ctx.createRadialGradient(512, 430, 60, 512, 450, 720); g.addColorStop(0, look.glow + '24'); g.addColorStop(1, '#00000000');
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1024, 900);
      if (part === 1) {
        win(80, 120, 440, 590, 'stanford.jpg', 1, cover(shots[3]));
        print(type(['BS  2021-2025', 'MS  2024-2025', '', 'COMPUTER', 'SCIENCE'], since / .08), 570, 180, 60, 62);
        print(type(['   48,213', ' x  9,377', '452,093,301'], (since - .08) / .05), 570, 570, 72, 66, since > .08);
      } else if (part === 2) {
        ctx.textAlign = 'center'; ctx.fillStyle = look.glow; ctx.font = '150px "Noto Sans Tagalog", sans-serif'; ctx.textBaseline = 'alphabetic';
        ctx.fillText('ᜑᜇ᜔ᜊᜒᜁᜎ᜔', 512, 400);
        print(['"HARVIEL" IN BAYBAYIN'], 512, 560, 58, 60); print(['A SCRIPT FROM THE PHILIPPINES'], 512, 630, 46, 60);
        ctx.textAlign = 'left';
      } else {
        ctx.globalAlpha = 1 - w1 * .75; print(type(LINES, since / .07), 100, 200, 60, 64, true); ctx.globalAlpha = 1;
        win(120, 180, 590, 400, 'commonplace', w1, cover(shots[0]));
        win(330, 300, 590, 400, 'Treechats', w2, cover(shots[1]));
        win(210, 420, 400, 300, 'wirdwatcher', w3, word);
      }
    }
    if (flick > 0) {
      const h = 450 * flick; ctx.fillStyle = '#060608'; ctx.fillRect(0, 0, 1024, h); ctx.fillRect(0, 900 - h, 1024, h);
      ctx.globalAlpha = flick; ctx.fillStyle = look.glow; ctx.fillRect(512 - 512 * flick, 447, 1024 * flick, 6); ctx.globalAlpha = 1;
    }
    ctx.globalAlpha = crt; ctx.fillStyle = 'rgba(0,0,0,.22)'; for (let y = 0; y < 900; y += 4) ctx.fillRect(0, y, 1024, 1.4);
    const v = ctx.createRadialGradient(512, 450, 380, 512, 450, 700); v.addColorStop(0, '#00000000'); v.addColorStop(1, photo ? 'rgba(0,0,0,.45)' : 'rgba(0,0,0,.75)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, 1024, 900); ctx.globalAlpha = 1;
    tex.needsUpdate = true;
  }

  /* ----- dress the model in the current finish ----- */
  const steps = new THREE.DataTexture(new Uint8Array([90, 175, 255]), 3, 1, THREE.RedFormat); steps.needsUpdate = true;
  function dress() {
    look = LOOKS[document.documentElement.getAttribute('data-finish')] || LOOKS.foil;
    const make = (color, extra) => look.toon
      ? new THREE.MeshToonMaterial({ color, gradientMap: steps })
      : new THREE.MeshPhysicalMaterial({ color, metalness: look.metal, roughness: look.rough, clearcoat: look.coat || 0, clearcoatRoughness: .15, iridescence: look.irid || 0, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 520], envMapIntensity: look.env, ...extra });
    const mats = {
      Beige: make(look.body), KeyMaterial: make(look.keys, { iridescence: (look.irid || 0) * .5 }),
      BlackMatte: make(look.toon ? '#1b2466' : '#0c0c0f', { roughness: .8, metalness: .1, iridescence: 0, clearcoat: 0 }),
      Chrome: make(look.trim, { metalness: look.toon ? 0 : .5, roughness: .3 }),
      BlackGlossy: make(look.toon ? '#1b2466' : look.keys, { roughness: .4 })
    };
    for (const m of meshes) { if (m.userData.own) m.material.dispose(); m.material = mats[m.userData.role] || mats.Beige; m.userData.own = true; }
    lights.clear();
    for (const [c, power, x, y, z] of look.lights) { const l = new THREE.PointLight(c, power * 4, 0, 1.8); l.position.set(x, y, z); lights.add(l); }
    glow.color.set(look.glow); renderer.toneMappingExposure = 1; if (look.toon) renderer.toneMapping = THREE.NoToneMapping; else renderer.toneMapping = THREE.ACESFilmicToneMapping;
    drawn = ''; wake();
  }

  /* ----- the loop: runs only while something is changing ----- */
  // q runs 0..1 while the hero scrolls away; p runs 0..1 through the pinned scene.
  const stage = section.querySelector('.machine-stage');
  let width = 0, height = 0, target = 0, now = -1, mx = 0, my = 0, tx = 0, ty = 0, raf = 0, near = false, start = 1, length = 1, shot = { x: 0, y: 0, w: 1 };
  const camP = V(0, 0, 0), camT = V(0, 0, 0), tmp = V(0, 0, 0), endP = V(0, 0, 0), TAN = Math.tan(Math.PI / 12);
  function layout() {
    width = stage.clientWidth; height = stage.clientHeight;
    renderer.setPixelRatio(ratio); renderer.setSize(width, height, false); camera.aspect = width / height;
    // The photo is held in place on screen, out of the page's own scrolling, so that it and
    // the computer are moved by the same value in the same frame.
    const slot = frameEl.parentElement; slot.style.height = ''; frameEl.removeAttribute('style');
    const r = well.getBoundingClientRect(), f = frameEl.getBoundingClientRect(), pad = parseFloat(getComputedStyle(well).paddingLeft);
    slot.style.height = slot.offsetHeight + 'px';
    Object.assign(frameEl.style, { position: 'fixed', margin: 0, left: f.left + 'px', top: f.top + scrollY + 'px', width: f.width + 'px', willChange: 'transform' });
    shot = { x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, w: r.width - pad * 2 };
    frameEl.style.transformOrigin = `${r.left + r.width / 2 - f.left}px ${r.top + r.height / 2 - f.top}px`;
    start = section.getBoundingClientRect().top + scrollY; length = Math.max(1, section.offsetHeight - height);
    now = -1;
  }
  function measure() {
    if (stage.clientWidth !== width || stage.clientHeight !== height) layout();
    target = scrollY < start ? clamp(scrollY / start) : 1 + clamp((scrollY - start) / length);
    near = scrollY < start + length + height * .3;
  }
  const mix = (a, b, t) => a + (b - a) * t;
  function pose(n) {
    const q = clamp(n), p = clamp(n - 1);
    const wide = width / height, back = Math.max(1, (wide < 1 ? 1.28 : 1.45) / wide);   // step back on narrow screens
    endP.set(Math.min(2.3, 2.7 / wide) / (2 * TAN) + .08, 0, 0);
    let i = 0; while (i < SHOTS.length - 2 && p > SHOTS[i + 1][0]) i++;
    const [a, pa, ta] = SHOTS[i], [b, pb, tb] = SHOTS[i + 1], t = ramp(p, a, b);
    const at = (v, look) => v ? tmp.copy(v).sub(look).multiplyScalar(back).add(look).clone() : endP;
    camP.lerpVectors(at(pa, ta), at(pb, tb), t); camT.lerpVectors(ta, tb, t);

    // Where the machine sits in the view: over the hero photo at first, then its own spot.
    const loose = 1 - ramp(p, .82, .92), settle = ramp(q, .08, .92);
    let cx = width / 2 + (wide > 1.1 ? .15 * loose * width : 0), cy = height / 2 - (wide > 1.1 ? 0 : height * .06 * loose);
    if (q < 1) {
      // Distance at which the screen is exactly as wide as the photo.
      const d0 = W * height / (2 * TAN * shot.w) + .07, d1 = camP.x, y0 = shot.y;
      const inv = mix(1 / d0, 1 / d1, settle);
      camP.x = 1 / inv; cx = mix(shot.x, cx, settle); cy = mix(y0, cy, settle);
      const scale = (d0 - .07) / (camP.x - .07);
      frameEl.style.transform = `translate(${(cx - shot.x).toFixed(2)}px, ${(cy - y0).toFixed(2)}px) scale(${scale.toFixed(4)})`;
    }
    const roll = ramp(p, 0, .15) * loose;
    camP.z += mx * 1.6 * roll; camP.y += my * roll;
    camera.position.copy(camP); camera.lookAt(camT);
    camera.setViewOffset(width, height, width / 2 - cx, height / 2 - cy, width, height);

    // The machine appears behind the photo, then the photo's own frame lets go.
    const fade = 1 - ramp(q, .3, .5);
    frameEl.style.opacity = fade; frameEl.style.visibility = fade < .01 ? 'hidden' : '';
    canvas.style.opacity = ramp(q, .06, .3) * (1 - ramp(p, .95, 1));

    const s = clamp((p - TURN[0]) / (TURN[1] - TURN[0]));
    body.rotation.y = -Math.PI * 2 * (s * s * (3 - 2 * s));
    glow.intensity = p < CUTS[0] ? 3 : 7;
    drawScreen(p);
    for (const c of captions) c.classList.toggle('on', q === 1 && p >= +c.dataset.from && p < +c.dataset.to);
  }
  let last = 0, slow = 0, ratio = Math.min(devicePixelRatio || 1, 2);
  function frame(time) {
    raf = 0; measure();
    const dt = last ? Math.min(100, time - last) : 16; last = time;
    if (!near) {                                                         // jumped past: settle once, then stop
      last = 0; if (now !== target) { now = target; pose(now); renderer.render(scene, camera); }
      return;
    }
    // Ease by elapsed time, so the motion is the same at any frame rate.
    const k = 1 - Math.exp(-dt / 90), first = now < 0; if (first) now = target;
    now += (target - now) * k; mx += (tx - mx) * k * .5; my += (ty - my) * k * .5;
    const moving = Math.abs(target - now) > .0004 || Math.abs(tx - mx) > .003 || Math.abs(ty - my) > .003;
    if (!moving) now = target;
    // Struggling device: draw fewer pixels. Resizing clears the picture, so it comes before drawing.
    slow = dt > 34 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 12 && ratio > .75) { ratio *= .75; slow = 0; renderer.setPixelRatio(ratio); renderer.setSize(width, height, false); }
    pose(now); renderer.render(scene, camera);
    if (moving || first) wake(); else last = 0;
  }
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }
  addEventListener('scroll', wake, { passive: true }); addEventListener('resize', wake);
  if (matchMedia('(pointer: fine)').matches) addEventListener('pointermove', (e) => { tx = .5 - e.clientX / innerWidth; ty = e.clientY / innerHeight - .5; if (near) wake(); }, { passive: true });
  document.addEventListener('finishchange', () => { width = 0; dress(); });
  dress();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { width = 0; wake(); });
  addEventListener('load', () => { width = 0; wake(); });
  section.classList.add('ready');
}
