'use strict';
const $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Traffic sign results, from the project's readme ---------- */
{
  const WAYS = ['No enhancement', 'Enhance everything', 'Usual router', 'Our router', 'Our router + second try'];
  const TESTS = [
    ['One problem', [89.25, 90, 94.5, 94.62, 94.46], 'Haze, noise, low light and similar, one at a time. The three routers score about the same.'],
    ['Haze + noise', [69.5, 75.2, 35, 69.5, 78.7], 'The usual router drops to 35%. The second try was designed after seeing this result, so it still needs confirming on new photos.'],
    ['Two problems', [74.8, 74.6, 77.1, 80.4, 81.5], 'Average over 11 pairs of problems.'],
    ['Clear', [99.14, 97.66, 99.22, 99.18, 99.25], 'Enhancing every photo hurts here, because these were already clear.'],
  ];
  const tabs = $('tabs'), bars = $('bars');
  tabs.innerHTML = TESTS.map((t, i) => `<button type="button" data-i="${i}">${t[0]}</button>`).join('');
  bars.innerHTML = WAYS.map((w, i) => `<div class="bar${i > 2 ? ' us' : ''}"><span>${w}</span><b></b><i></i></div>`).join('');
  const show = n => {
    [...bars.children].forEach((b, i) => { const v = TESTS[n][1][i]; b.style.setProperty('--v', v + '%'); b.children[1].textContent = v + '%'; });
    [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', i === n));
    $('note').textContent = TESTS[n][2];
  };
  tabs.onclick = e => { const b = e.target.closest('button'); if (b) show(+b.dataset.i); };
  show(0);
}

/* ---------- Particle cloud, drawn by the graphics card ---------- */
const cloud = (() => {
  const canvas = $('cloud'), gl = canvas.getContext('webgl', { antialias: false, alpha: false });
  const none = { become() {}, pause() {}, paused: calm };
  if (!gl) return none; // the pages still work without it
  const N = innerWidth < 860 ? 16000 : 28000, DUST = Math.round(N * .06), M = N - DUST, TAU = Math.PI * 2;
  const TEAL = [.30, .92, .82], BLUE = [.24, .50, 1], CORAL = [1, .46, .30], WHITE = [.85, .97, 1];
  const blend = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;

  /* Shapes: each returns M points as [x, y, z, colour], y pointing down */
  function fromDrawing(paint, thick, n = M) {
    const S = 320, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d', { willReadFrequently: true }); g.scale(S / 260, S / 260); g.lineJoin = g.lineCap = 'round'; paint(g);
    const d = g.getImageData(0, 0, S, S).data, on = (x, y) => x >= 0 && y >= 0 && x < S && y < S && d[(y * S + x) * 4 + 3] > 128, fill = [], edge = [];
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) if (on(x, y)) {
      const k = (y * S + x) * 4, h = [x, y, d[k] > 128 ? CORAL : d[k + 2] > 128 ? BLUE : TEAL];
      fill.push(h); if (!on(x - 2, y) || !on(x + 2, y) || !on(x, y - 2) || !on(x, y + 2)) edge.push(h);
    }
    // crisp edges through the full depth, softer front and back faces
    return Array.from({ length: n }, () => {
      const rim = rnd() < .45, l = rim ? edge : fill, h = l[Math.floor(rnd() * l.length)], z = rim ? rnd() - .5 : (rnd() < .5 ? -.5 : .5);
      return [(h[0] + rnd()) / S * 2 - 1, (h[1] + rnd()) / S * 2 - 1, z * thick, blend(h[2], WHITE, rim ? .25 : 0)];
    });
  }
  const T = '#00ff00', B = '#0000ff', C = '#ff0000'; // paint colours standing for teal, blue and coral
  // Readable words and diagrams: painted in real colours on a wide sheet, then turned into points
  function fromSheet(paint) {
    const w = 1100, h = 720, c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.lineJoin = g.lineCap = 'round'; g.textBaseline = 'middle'; paint(g);
    const d = g.getImageData(0, 0, w, h).data, hits = [];
    for (let i = 0; i < w * h; i++) if (d[i * 4 + 3] > 190) hits.push(i);
    return Array.from({ length: M }, () => { const i = hits[Math.floor(rnd() * hits.length)], k = i * 4; return [(i % w + rnd()) / 500 - 1.1, (Math.floor(i / w) + rnd()) / 500 - .72, (rnd() - .5) * .05, [d[k] / 255, d[k + 1] / 255, d[k + 2] / 255]]; });
  }
  const PALE = '#d8f6ff', MINT = '#4fe8cf', SKY = '#4f94ff', RUST = '#ff7a50';
  const say = (g, text, x, y, size, color, align = 'left', face = 'Arial,sans-serif') => { g.font = `700 ${size}px ${face}`; g.textAlign = align; g.fillStyle = color; g.fillText(text, x, y, 1080); };
  const line = (g, color, width, ...p) => { g.strokeStyle = color; g.lineWidth = width; g.beginPath(); for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const WORDS = [330, 270, 350, 210, 310, 250, 340]; // line lengths in the requirements document
  const list = f => Array.from({ length: M }, (_, i) => f(i));
  const SHAPES = {
    sphere: () => list(i => {
      if (i % 7 === 0) { const a = rnd() * TAU, r = 1.32 + Math.pow(rnd(), 2) * .34; return [Math.cos(a) * r, Math.sin(a) * r * .22, Math.sin(a) * r, blend(BLUE, WHITE, rnd() * .5)]; }
      const y = 1 - 2 * (i + .5) / M, q = Math.sqrt(1 - y * y), a = i * 2.399963, r = i % 5 === 0 ? .55 + rnd() * .3 : .93;
      return [Math.cos(a) * q * r, y * r, Math.sin(a) * q * r, y < 0 ? blend(BLUE, TEAL, Math.min(1, -y * 1.6)) : blend(BLUE, CORAL, Math.min(1, y * 1.6))];
    }),
    desk: () => { // someone at a table, typing on a laptop, lit by its screen
      const SKIN = [1, .66, .48], HAIR = [.30, .36, .62], SHIRT = [.16, .50, 1], WOOD = [.62, .34, .24], METAL = [.62, .84, .95], LAMP = [0, .02, .74];
      const lit = (p, n, c) => { // brighter where the surface faces the screen
        const d = LAMP.map((v, i) => v - p[i]), l = Math.hypot(...d) || 1, k = Math.max(0, (n[0] * d[0] + n[1] * d[1] + n[2] * d[2]) / l);
        return [p[0], p[1], p[2], blend(c, TEAL, k * .35).map(v => v * (.34 + 1.05 * k))];
      };
      const ball = (o, r, c, keep) => () => { for (;;) { const y = rnd() * 2 - 1, a = rnd() * TAU, q = Math.sqrt(1 - y * y), n = [Math.cos(a) * q, y, Math.sin(a) * q]; if (!keep || keep(n)) return lit(o.map((v, i) => v + n[i] * r[i]), n, c); } };
      const limb = (a, b, r0, r1, c) => () => {
        const t = rnd(), g = rnd() * TAU, d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), u = d.map(v => v / l);
        let v = [u[1], -u[0], 0]; const vl = Math.hypot(...v) || 1; v = v.map(x => x / vl);
        const w = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], n = v.map((x, i) => x * Math.cos(g) + w[i] * Math.sin(g)), r = r0 + (r1 - r0) * t;
        return lit(a.map((x, i) => x + d[i] * t + n[i] * r), n, c);
      };
      const torso = () => {
        const t = rnd(), y = -.37 + t * .75, a = rnd() * TAU, s = Math.min(1, t / .16), w = .1 + .22 * Math.sqrt(1 - (1 - s) * (1 - s)) - .07 * Math.max(0, t - .2), n = [Math.cos(a), t < .14 ? -.7 : 0, Math.sin(a)];
        return lit([Math.cos(a) * w, y, Math.sin(a) * (.075 + .075 * s) + .03 * Math.sin(t * 3)], n, SHIRT);
      };
      const plain = (x, y, z, c, k = 1) => [x, y, z, c.map(v => v * k)], side = () => rnd() < .5 ? -1 : 1, span = r => (rnd() * 2 - 1) * r;
      const table = () => { // glowing edges, faint surface
        const f = rnd(), y = .3 + rnd() * .035;
        if (f < .3) return plain(span(.68), y, side() * .34 + .64, WOOD, 1.5); if (f < .48) return plain(side() * .68, y, .64 + span(.34), WOOD, 1.5);
        if (f < .8) return plain(span(.68), .3, .64 + span(.34), WOOD, .6);
        const k = rnd(); return plain(side() * .63 + span(.02), .33 + k * .6, .64 + side() * .29 + span(.02), WOOD, 1.2 * (1 - k * .8));
      };
      const laptop = () => {
        const f = rnd(), lid = (x, v, c, k) => plain(x, .285 - v * .36, .76 + v * .1, c, k); // v runs up the lid
        if (f < .2) return plain(span(.27), .285, .57 + span(.18), METAL, .6); if (f < .3) return rnd() < .6 ? plain(span(.27), .285, .57 + side() * .18, METAL) : plain(side() * .27, .285, .57 + span(.18), METAL);
        if (f < .52) return rnd() < .6 ? lid(span(.27), rnd() < .5 ? 0 : 1, WHITE, 1) : lid(side() * .27, rnd(), WHITE, 1);
        if (f < .66) return lid(span(.26), rnd(), TEAL, .35);
        const row = Math.floor(rnd() * 7), len = [.3, .42, .24, .38, .18, .4, .28][row], indent = [0, .04, .08, .08, .04, .04, 0][row]; // lines of code
        return lid(.22 - indent - rnd() * len, .88 - row * .12 + span(.012), row === 2 || row === 4 ? CORAL : TEAL, 1.5);
      };
      const chair = () => {
        const f = rnd();
        if (f < .5) { const a = rnd() * TAU, e = v => Math.sign(v) * Math.pow(Math.abs(v), .45); return plain(e(Math.cos(a)) * .36 + span(.014), .02 + e(Math.sin(a)) * .3 + span(.014), -.27, [.45, .5, 1], 1.5); }
        if (f < .62) return plain(span(.33), .02 + (Math.floor(rnd() * 5) - 2) * .1, -.27, [.45, .5, 1], .9);
        if (f < .84) { const a = rnd() * TAU; return plain(Math.cos(a) * .29, .43 + span(.025), .0 + Math.sin(a) * .26, BLUE, .9); }
        if (f < .92) { const k = rnd(); return plain(span(.025), .45 + k * .36, span(.025), METAL, .8); }
        const g = Math.floor(rnd() * 5) * TAU / 5, k = rnd() * .32; return plain(Math.cos(g) * k, .82 + k * .2, Math.sin(g) * k, METAL, .8);
      };
      const arm = s => [limb([s * .29, -.235, 0], [s * .37, .1, .16], .078, .058, SHIRT), limb([s * .37, .1, .16], [s * .15, .235, .5], .056, .036, SKIN), ball([s * .13, .245, .53], [.05, .025, .065], SKIN)];
      const L = arm(-1), Rr = arm(1);
      const parts = [
        [.13, ball([0, -.62, .03], [.145, .195, .165], SKIN, n => !(n[1] < -.4 || (n[2] < -.1 && n[1] < .5)))],
        [.19, ball([0, -.655, .005], [.168, .205, .19], HAIR.map(v => v * 2.1), n => n[1] < -.3 + .12 * Math.sin(n[0] * 9) + (n[2] < .05 ? .75 : 0))],
        [.012, limb([0, -.63, .185], [0, -.565, .215], .012, .024, SKIN)], [.008, ball([-.15, -.6, .02], [.02, .045, .03], SKIN)], [.008, ball([.15, -.6, .02], [.02, .045, .03], SKIN)],
        [.02, limb([0, -.46, .01], [0, -.35, 0], .062, .075, SKIN)], [.27, torso],
        [.05, L[0]], [.045, L[1]], [.015, L[2]], [.05, Rr[0]], [.045, Rr[1]], [.015, Rr[2]], [.03, ball([-.27, -.25, 0], [.1, .095, .1], SHIRT)], [.03, ball([.27, -.25, 0], [.1, .095, .1], SHIRT)],
        [.11, table], [.12, laptop], [.13, chair]];
      const total = parts.reduce((s, p) => s + p[0], 0);
      return list(() => { let r = rnd() * total, k = 0; while (k < parts.length - 1 && (r -= parts[k][0]) > 0) k++; const p = parts[k][1](); return [p[0] * 1.36, p[1] * 1.36 + .16, p[2] * 1.36 - .4, p[3]]; });
    },
    road: () => {
      const holes = [[-.36, -.5, .3], [.34, .05, .27], [-.3, .62, .31]], cols = Math.round(Math.sqrt(M * .6)), rows = Math.ceil(M / cols);
      return list(i => {
        const x = (i % cols) / (cols - 1) * 1.6 - .8, z = Math.floor(i / cols) / (rows - 1) * 2.6 - 1.3; let y = -.08, c = blend(BLUE, TEAL, .35 + .3 * rnd());
        if (Math.abs(x) > .74) c = WHITE; else if (Math.abs(x) < .025 && Math.sin(z * 11) > 0) c = WHITE;
        holes.forEach(h => { const d = Math.hypot(x - h[0], (z - h[1]) * .9) / (h[2] * (1 + .05 * Math.sin(5 * Math.atan2(z - h[1], x - h[0])))); if (d < 1) { y += .3 * Math.pow(1 - d * d, .6); c = blend(CORAL, WHITE, d > .9 ? .5 : 0); } });
        return [x, y, z, c];
      });
    },
    ask1: () => fromSheet(g => { // the question, in a speech bubble
      g.strokeStyle = SKY; g.lineWidth = 9; g.beginPath(); g.moveTo(80, 60); g.lineTo(1020, 60); g.quadraticCurveTo(1070, 60, 1070, 110); g.lineTo(1070, 500); g.quadraticCurveTo(1070, 550, 1020, 550); g.lineTo(330, 550); g.lineTo(200, 670); g.lineTo(210, 550); g.lineTo(80, 550); g.quadraticCurveTo(30, 550, 30, 500); g.lineTo(30, 110); g.quadraticCurveTo(30, 60, 80, 60); g.stroke();
      say(g, 'Which 10 batters', 550, 175, 104, PALE, 'center'); say(g, 'hit the most', 550, 305, 104, PALE, 'center'); say(g, 'sixes in the IPL?', 550, 435, 104, MINT, 'center');
    }),
    ask2: () => fromSheet(g => { // the SQL the app generated, as in the screenshot
      const F = 'Consolas,"DejaVu Sans Mono",monospace', rows = [['SELECT', ' batter,'], ['', '  SUM(sixes) AS sixes'], ['FROM', ' ipl.batting_innings'], ['GROUP BY', ' batter'], ['ORDER BY', ' sixes DESC'], ['LIMIT', ' 10']];
      rows.forEach(([key, rest], i) => { const y = 75 + i * 114; say(g, key, 10, y, 78, SKY, 'left', F); const x = 10 + g.measureText(key).width; say(g, rest, x, y, 78, i === 1 ? MINT : PALE, 'left', F); });
    }),
    ask3: () => fromSheet(g => { // the answer: the top five bars of that chart
      [['CH Gayle', 357], ['RG Sharma', 281], ['V Kohli', 273], ['MS Dhoni', 252], ['AB de Villiers', 251]].forEach(([name, n], i) => {
        const y = 75 + i * 142; say(g, name, 412, y, 60, i ? PALE : RUST, 'right'); g.fillStyle = i ? SKY : RUST; g.fillRect(430, y - 14, n * 1.8, 28);
      });
    }),
    srs1: () => fromSheet(g => { // a requirements document
      line(g, SKY, 9, 290, 20, 700, 20, 810, 130, 810, 700, 290, 700, 290, 20); line(g, SKY, 9, 700, 20, 700, 130, 810, 130);
      say(g, 'SRS', 345, 105, 100, PALE); WORDS.forEach((w, i) => line(g, MINT, 15, 350, 215 + i * 68, 350 + w * 1.1, 215 + i * 68));
    }),
    srs2: () => fromSheet(g => { // each requirement checked: a tick, or a flag
      WORDS.slice(0, 6).forEach((w, i) => {
        const y = 65 + i * 118, bad = i === 1 || i === 4; line(g, bad ? RUST : MINT, 20, 60, y, 60 + w * 1.55, y);
        if (bad) say(g, i === 1 ? 'Ambiguous' : 'Incomplete', 1090, y, 74, RUST, 'right'); else line(g, MINT, 17, 700, y, 728, y + 28, 784, y - 34);
      });
    }),
    srs3: () => fromSheet(g => { // the quality score from the screenshot
      g.lineCap = 'butt'; g.lineWidth = 36; const top = -Math.PI / 2, end = top + TAU * .89;
      g.strokeStyle = MINT; g.beginPath(); g.arc(550, 360, 310, top, end); g.stroke();
      g.strokeStyle = '#8a3a28'; g.lineWidth = 26; g.beginPath(); g.arc(550, 360, 310, end + .05, top + TAU - .05); g.stroke();
      say(g, '89', 550, 335, 290, PALE, 'center'); say(g, 'out of 100', 550, 510, 80, SKY, 'center');
    }),
    srs4: () => fromSheet(g => { // vague wording swapped for something testable, from the readme's example
      say(g, 'several releases', 550, 130, 118, RUST, 'center');
      line(g, SKY, 18, 550, 245, 550, 420); line(g, SKY, 18, 485, 360, 550, 425, 615, 360);
      say(g, 'by Release 3.0', 550, 560, 138, MINT, 'center');
    }),
    sign: () => fromDrawing(g => {
      const oct = r => { g.beginPath(); for (let i = 0; i < 8; i++) g.lineTo(130 + r * Math.cos((i + .5) * TAU / 8), 130 + r * Math.sin((i + .5) * TAU / 8)); g.closePath(); };
      g.strokeStyle = C; g.lineWidth = 13; oct(117); g.stroke();
      g.fillStyle = T; g.font = '900 76px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOP', 130, 134, 180);
    }, .2),
    pages: () => {
      const sheet = front => fromDrawing(g => {
        g.strokeStyle = B; g.lineWidth = 4; g.strokeRect(56, 22, 148, 206); g.lineWidth = 7;
        for (let i = 0; i < 8; i++) { g.strokeStyle = front && (i === 3 || i === 4) ? C : T; g.beginPath(); g.moveTo(78, 52 + i * 21); g.lineTo(i % 3 === 2 ? 150 : 182, 52 + i * 21); g.stroke(); }
      }, .03);
      const s = [sheet(true), sheet(false), sheet(false)];
      return list(i => { const k = i % 5 < 3 ? 0 : i % 5 - 2, p = s[k][i]; return [p[0] - .24 + k * .3, p[1] + .12 - k * .14, .45 - .5 * k, blend(p[3], [0, 0, 0], k * .3)]; });
    },
    ghost: () => { // a rounded body, so it has real volume when it turns
      return list(i => {
        if (i % 24 === 0) { const s = i % 48 ? 1 : -1, a = rnd() * TAU, r = Math.sqrt(rnd()) * .09; return [s * .25 + Math.cos(a) * r + .03, -.3 + Math.sin(a) * r * 1.25, .66, CORAL]; }
        for (;;) {
          const a = rnd() * TAU, u = rnd(); let x, y, z;
          if (u < .36) { const v = rnd(), q = Math.sqrt(1 - v * v); x = Math.cos(a) * q * .7; z = Math.sin(a) * q * .7; y = -.25 - v * .7; }
          else { const v = rnd(), hem = .72 + .15 * Math.cos(a * 7); y = -.25 + v * (hem + .25); x = Math.cos(a) * .7; z = Math.sin(a) * .7; }
          if (z > 0 && [-.25, .25].some(s => Math.hypot((x - s) / .17, (y + .32) / .23) < 1)) continue; // eye sockets
          return [x, y, z, blend(TEAL, WHITE, Math.max(0, -y) * .7)];
        }
      });
    },
    at: () => fromDrawing(g => { g.fillStyle = T; g.font = '700 250px Arial,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('@', 130, 126, 240); }, .26),
    field: () => { // rolling ground for the plain pages
      const cols = Math.round(Math.sqrt(M * 2.4)), rows = Math.ceil(M / cols);
      return list(i => { const x = (i % cols) / (cols - 1) * 7 - 3.5, z = Math.floor(i / cols) / (rows - 1) * 3.6 - 2.4; return [x, .75, z, blend(BLUE, TEAL, (x + 3.5) / 7)]; });
    },
  };
  const TEXT = { tilt: -.04, sway: .13, fine: 1 };
  // yaw 'spin' turns all the way round; the rest sway so they stay readable
  const LOOK = { desk: { tilt: -.2, yaw: -.8, sway: .22 }, sphere: { tilt: -.28, wave: 1, spin: 1 }, road: { tilt: -.7 }, pages: { yaw: -.35 }, ghost: { sway: .7 }, field: { tilt: -.3, field: 1, sway: .04, wide: 1 }, ask1: TEXT, ask2: TEXT, ask3: TEXT, srs1: TEXT, srs2: { ...TEXT, scan: 1 }, srs3: TEXT, srs4: TEXT };
  const dust = Array.from({ length: DUST }, () => [(rnd() - .5) * 6, (rnd() - .5) * 4, (rnd() - .5) * 3.4 - .4, blend(BLUE, [0, 0, 0], .35)]);
  const made = {};
  function get(name) {
    if (made[name]) return made[name];
    const all = SHAPES[name]().concat(dust), pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    all.forEach((p, i) => { pos.set(p.slice(0, 3), i * 3); col.set(p[3], i * 3); });
    return made[name] = { pos, col };
  }

  const VERT = `
    attribute vec3 a, b, ca, cb; attribute float s;
    uniform float m, t, yaw, tilt, wave, field, R, dpr, push, fade, fine, scan; uniform vec2 C, res, mouse;
    varying vec3 col; varying float al;
    void main() {
      float e = clamp(m * 1.55 - s * .55, 0., 1.); e = e * e * (3. - 2. * e);
      vec3 p = mix(a, b, e); float k = sin(e * 3.14159);
      float sw = k * 1.5; p.xz = mat2(cos(sw), sin(sw), -sin(sw), cos(sw)) * p.xz;                       // swirl while changing
      p += k * .34 * vec3(sin(s * 41. + p.y * 4.), cos(s * 57. + p.x * 4.), sin(s * 73. + p.z * 4.));
      float beam = scan * exp(-pow((p.y - .8 * sin(t * 1.5)) * 11., 2.));                                    // a scan passing over the document
      p += .009 * (1. - fine * .75) * vec3(sin(t * 1.1 + s * 91.), cos(t * .9 + s * 67.), sin(t * 1.3 + s * 43.));             // always slightly alive
      float n = sin(p.x * 3.4 + t * .7) * cos(p.y * 2.9 + t * .5) + .5 * sin(p.z * 5. + p.x * 2. + t * .9);
      p *= 1. + wave * .13 * n;
      p.y += field * .17 * (sin(p.x * 2.1 + t * .6) + cos(p.z * 2.7 + p.x + t * .45));
      p.xz = mat2(cos(yaw), -sin(yaw), sin(yaw), cos(yaw)) * p.xz;
      p.yz = mat2(cos(tilt), sin(tilt), -sin(tilt), cos(tilt)) * p.yz;
      float q = 3.4 / max(.5, 3.4 - p.z);
      vec2 g = C + p.xy * R * q, d = g - mouse; float l = max(length(d), 1.);
      g += d / l * push * 46. * exp(-l * l / 9000.);
      gl_Position = vec4(g.x / res.x * 2. - 1., 1. - g.y / res.y * 2., 0., 1.);
      float spark = pow(s, 14.);
      gl_PointSize = dpr * q * (2.3 + 1.5 * s + 7. * spark * (1. - fine * .8)) * (1. + beam * .8) * (R > 200. ? 1. : .78);
      al = clamp(.52 + p.z * .42, .1, 1.) * (.62 + .38 * sin(t * 1.4 + s * 120.) * spark) * fade * (1. + fine * .45);
      col = mix(ca, cb, e) * (1. + k * .5) + beam * vec3(.25, .5, .6);
    }`;
  const FRAG = `precision mediump float; varying vec3 col; varying float al;
    void main() { float r = length(gl_PointCoord - .5) * 2.; if (r > 1.) discard;
      float glow = pow(1. - r, 2.2) * .75 + smoothstep(.5, .28, r) * .7; gl_FragColor = vec4(col * glow * al, 1.); }`;
  const prog = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return none; } gl.attachShader(prog, s); }
  gl.linkProgram(prog); gl.useProgram(prog); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(4 / 255, 18 / 255, 26 / 255, 1);
  const u = {}; ['m', 't', 'yaw', 'tilt', 'wave', 'field', 'R', 'dpr', 'push', 'fade', 'fine', 'scan', 'C', 'res', 'mouse'].forEach(n => u[n] = gl.getUniformLocation(prog, n));
  const buf = {};
  const send = (name, data, size = 3) => {
    if (!buf[name]) { buf[name] = gl.createBuffer(); const at = gl.getAttribLocation(prog, name); gl.bindBuffer(gl.ARRAY_BUFFER, buf[name]); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, size, gl.FLOAT, false, 0, 0); }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf[name]); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  };
  const seeds = Float32Array.from({ length: N }, rnd);
  let from = get('sphere'), to = from, shape = 'sphere', m = 1, dim = false;
  send('a', from.pos); send('b', to.pos); send('ca', from.col); send('cb', to.col); send('s', seeds, 1);

  let W = 0, H = 0, dpr = 1, t = 0, spin = 0, last = 0, paused = calm;
  const now = { tilt: -.28, wave: 1, field: 0, yaw: 0, x: 0, y: 0, R: 0, push: 0, fade: 1, fine: 0, scan: 0 }, drag = { on: false, x: 0, y: 0, yaw: 0, tilt: 0, vy: 0 }, mouse = { x: -999, y: -999, in: false };

  function aim(k) { // ease every view setting towards what this shape wants
    const L = LOOK[shape] || {}, slim = W < 860, sway = L.sway || .4;
    const go = (n, v) => { now[n] += (v - now[n]) * k; };
    go('tilt', L.tilt === undefined ? -.08 : L.tilt); go('wave', L.wave || 0); go('field', L.field || 0); go('fine', L.fine || 0); go('scan', L.scan || 0); go('push', mouse.in && !drag.on ? 1 : 0); go('fade', dim ? .22 : L.wide ? .6 : 1);
    if (L.spin) now.yaw = spin; else { const goal = Math.sin(t * .42) * sway + (L.yaw || 0); now.yaw += (goal + Math.round((now.yaw - goal) / TAU) * TAU - now.yaw) * k; }
    go('x', L.wide || slim ? W / 2 : W * .73); go('y', L.wide ? H * .62 : slim ? (H * .18 + 60) : H * .52); go('R', L.wide ? Math.max(W * .22, H * .3) : slim ? (L.fine ? Math.min(W * .42, H * .2) : Math.min(W * .33, H * .145)) : Math.min(W * .2, H * .35));
  }
  function draw() {
    gl.viewport(0, 0, canvas.width, canvas.height); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(u.m, m); gl.uniform1f(u.t, t); gl.uniform1f(u.yaw, now.yaw + drag.yaw); gl.uniform1f(u.tilt, now.tilt + drag.tilt); gl.uniform1f(u.wave, now.wave); gl.uniform1f(u.field, now.field);
    gl.uniform1f(u.R, now.R); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.push, now.push); gl.uniform1f(u.fade, now.fade); gl.uniform1f(u.fine, now.fine); gl.uniform1f(u.scan, now.scan);
    gl.uniform2f(u.C, now.x, now.y); gl.uniform2f(u.res, W, H); gl.uniform2f(u.mouse, mouse.x, mouse.y);
    gl.drawArrays(gl.POINTS, 0, N);
  }
  function frame(ms) {
    const dt = Math.min(50, ms - last); last = ms;
    if (!paused && !document.hidden) {
      t += dt / 1000; spin += dt * .00022; m = Math.min(1, m + dt / 1500);
      if (!drag.on) { drag.yaw += drag.vy; drag.vy *= .94; const back = Math.pow(.985, dt / 16); drag.yaw *= back; drag.tilt *= back; }
      aim(1 - Math.pow(.93, dt / 16)); draw();
    }
    requestAnimationFrame(frame);
  }
  function size() {
    const first = !W; dpr = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; canvas.width = W * dpr; canvas.height = H * dpr;
    if (first || paused) aim(1); draw();
  }
  function become(name, faded) {
    dim = !!faded;
    if (name !== shape) {
      const p = new Float32Array(N * 3), c = new Float32Array(N * 3); // start from wherever each point is right now
      for (let i = 0; i < N; i++) { let e = Math.min(1, Math.max(0, m * 1.55 - seeds[i] * .55)); e = e * e * (3 - 2 * e); for (let k = i * 3; k < i * 3 + 3; k++) { p[k] = from.pos[k] + (to.pos[k] - from.pos[k]) * e; c[k] = from.col[k] + (to.col[k] - from.col[k]) * e; } }
      if (LOOK[shape] && LOOK[shape].spin) now.yaw = spin; else if (LOOK[name] && LOOK[name].spin) spin = now.yaw;
      from = { pos: p, col: c }; to = get(name); shape = name; m = 0;
      send('a', p); send('ca', c); send('b', to.pos); send('cb', to.col);
    }
    if (paused) { m = 1; aim(1); draw(); }
  }
  addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') { mouse.x = e.clientX; mouse.y = e.clientY; mouse.in = true; }
    if (!drag.on) return;
    drag.vy = (e.clientX - drag.x) * .0009; drag.yaw += (e.clientX - drag.x) * .008; drag.tilt = Math.max(-.8, Math.min(.8, drag.tilt - (e.clientY - drag.y) * .005)); drag.x = e.clientX; drag.y = e.clientY;
    if (paused) draw();
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => { mouse.in = false; });
  document.querySelectorAll('.view').forEach(v => v.addEventListener('pointerdown', e => { drag.on = true; drag.x = e.clientX; drag.y = e.clientY; }));
  ['pointerup', 'pointercancel'].forEach(n => addEventListener(n, () => { drag.on = false; }));
  addEventListener('resize', size); size(); requestAnimationFrame(frame);
  return { become, pause(v) { paused = v; }, get paused() { return paused; } };
})();

/* ---------- Pages: each has its own address, so back, forward and sharing work ---------- */
{
  const pages = [...document.querySelectorAll('.page')], links = [...document.querySelectorAll('.top nav a')];
  const find = () => pages.find(p => p.dataset.page === location.hash.slice(1)) || pages[0];
  let current = null, peek, tick;
  // pages whose shape tells a story, one step after another
  const STORY = {
    'ask-your-data': [['Question', 'ask1', 'You ask in plain English.'], ['SQL', 'ask2', 'A language model writes the SQL, and guardrails check it.'], ['Answer', 'ask3', 'PostgreSQL runs it. CH Gayle leads the top 10; here are five.']],
    'srs-qualicheck': [['Document', 'srs1', 'Upload the requirements document.'], ['Check', 'srs2', 'Every requirement is checked, and problems are flagged.'], ['Score', 'srs3', 'The document gets a quality score. This one is a real result.'], ['Fix', 'srs4', 'Vague wording gets a clearer suggestion developers can use.']],
  };
  for (const name in STORY) {
    const v = pages.find(p => p.dataset.page === name).querySelector('.view');
    v.innerHTML = `<p class="say"></p><div class="steps" role="group" aria-label="Steps">${STORY[name].map((s, i) => `<button type="button" data-step="${i}">${s[0]}</button>`).join('')}</div>`;
    v.querySelector('.steps').addEventListener('click', e => { const b = e.target.closest('button'); if (b) step(+b.dataset.step, false); }); // choosing a step stays on it
    v.querySelector('.steps').addEventListener('pointerdown', e => e.stopPropagation());
  }
  function step(i, auto) {
    clearTimeout(tick); const all = STORY[current.dataset.page], v = current.querySelector('.view');
    cloud.become(all[i][1]); v.querySelector('.say').textContent = all[i][2]; v.querySelectorAll('button').forEach((b, k) => b.setAttribute('aria-pressed', k === i));
    const later = () => { tick = setTimeout(() => cloud.paused || document.hidden ? later() : step((i + 1) % all.length, true), 5200); };
    if (auto) later();
  }
  function open(p, on) {
    p.classList.toggle('open', on); const b = p.querySelector('.swap');
    if (b) { b.setAttribute('aria-expanded', on); b.textContent = on ? '3D view' : b.dataset.label; }
    clearTimeout(tick);
    if (STORY[p.dataset.page] && !on) step(0, true); else cloud.become(p.dataset.shape, on);
  }
  function show() {
    const p = find(); if (p === current) return;
    const first = !current; clearTimeout(peek);
    pages.forEach(x => x.classList.toggle('on', x === p)); current = p;
    document.title = (p.dataset.title ? p.dataset.title + ', ' : '') + 'Grandhi Mohnish Krishna Sai Kumar';
    links.forEach(a => { const h = a.getAttribute('href'), me = h === '#' + p.dataset.page || (h === '#home' && p.querySelector('.next')); me ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
    // the browser's own PDF viewer on computers; phones keep the page images
    if (p.dataset.page === 'resume' && navigator.pdfViewerEnabled && innerWidth > 860 && !$('sheet').querySelector('iframe')) $('sheet').innerHTML = '<iframe src="resume.pdf#view=FitH" title="Resume PDF"></iframe>';
    scrollTo(0, 0); open(p, p.dataset.page === 'resume');
    if (!first) p.querySelector('h1').focus({ preventScroll: true });
  }
  addEventListener('hashchange', show);
  document.addEventListener('click', e => { const b = e.target.closest('.swap'); if (b) open(current, !current.classList.contains('open')); });
  addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (e.key === 'Escape' && current !== pages[0]) location.hash = 'home';
    const a = e.key === 'ArrowRight' ? current.querySelector('[rel=next]') : e.key === 'ArrowLeft' ? current.querySelector('[rel=prev]') : null;
    if (a) location.hash = a.hash;
  });
  // pointing at a project in the menu previews its shape
  const menu = $('menu'), look = s => { clearTimeout(peek); peek = setTimeout(() => { if (current === pages[0]) cloud.become(s); }, 110); };
  menu.addEventListener('pointerover', e => { const a = e.target.closest('a'); if (a && e.pointerType === 'mouse') look(a.dataset.peek); });
  menu.addEventListener('pointerleave', () => look('desk'));
  menu.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) look(e.target.dataset.peek); });
  menu.addEventListener('focusout', () => look('desk'));
  const btn = $('motion'), label = () => { btn.textContent = cloud.paused ? 'Play motion' : 'Pause motion'; };
  btn.onclick = () => { cloud.pause(!cloud.paused); label(); }; label();
  show();
}
