/* Editor de curva + pista con fotogramas fantasma.
   La curva que dibuja la persona se escribe en --ease, así que cambia el tacto de toda la web. */
import { $, $$, s, reduced } from './ui.js';

const GHOSTS = 17, RUN = 2100, HOLD = 450;
let P = [.76, 0, .18, 1];

const bz = (a, b, t) => 3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t * t * b + t ** 3;
export function ease(x) {
  if (x <= 0) return 0; if (x >= 1) return 1;
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 22; i++) { const v = bz(P[0], P[2], t); if (v < x) lo = t; else hi = t; t = (lo + hi) / 2; }
  return bz(P[1], P[3], t);
}

export function initHero() {
  const root = $('[data-curve]'), stage = $('[data-stage]'); if (!root || !stage) return;
  const svg = $('svg', root), path = $('[data-path]', root), dot = $('[data-dot]', root), out = $('[data-bezier]', root), tc = $('[data-tc]'), btn = $('[data-trackbtn]');
  const X = x => 20 + x * 280, Y = y => 150 - y * 120;

  stage.innerHTML = '<b></b>'.repeat(GHOSTS) + '<b class="on"></b>';
  const boxes = $$('b', stage), solid = boxes.pop();
  let W = 0;
  const pose = (el, v) => { el.style.transform = `translateX(${v * W}px) rotate(${v * 180}deg)`; el.style.borderRadius = `${Math.max(0, Math.min(50, v * 50))}%`; };

  function ghosts() { boxes.forEach((g, i) => { pose(g, ease(i / (GHOSTS - 1))); g.style.opacity = .35 + .65 * (i / (GHOSTS - 1)); }); }
  function draw() {
    path.setAttribute('d', `M${X(0)} ${Y(0)}C${X(P[0])} ${Y(P[1])} ${X(P[2])} ${Y(P[3])} ${X(1)} ${Y(1)}`);
    [[1, 0, 0], [2, 1, 1]].forEach(([n, ax, ay]) => {
      const x = P[n * 2 - 2], y = P[n * 2 - 1], arm = $(`[data-arm="${n}"]`, root), h = $(`[data-h="${n}"]`, root);
      Object.entries({ x1: X(ax), y1: Y(ay), x2: X(x), y2: Y(y) }).forEach(([k, v]) => arm.setAttribute(k, v));
      h.setAttribute('transform', `translate(${X(x)} ${Y(y)})`);
      h.setAttribute('aria-valuenow', Math.round(x * 100));
      h.setAttribute('aria-valuetext', `x ${x.toFixed(2)}, y ${y.toFixed(2)}`);
    });
    const f = v => String(+v.toFixed(2));
    out.textContent = P.map(f).join(', ');
    document.documentElement.style.setProperty('--ease', `cubic-bezier(${P.map(f).join(',')})`);
    ghosts(); if (paused) frame(still);
  }
  const size = () => { W = stage.clientWidth - solid.offsetWidth; ghosts(); if (paused) frame(still); };

  /* Reproducción */
  const total = (RUN + HOLD) * 2, still = RUN * .56;
  let paused = reduced, visible = true, t = 0, last = 0, raf = 0;
  function frame(now) {
    const c = now % total, back = c >= RUN + HOLD, k = Math.min(1, (back ? c - RUN - HOLD : c) / RUN), e = ease(k), v = back ? 1 - e : e;
    pose(solid, v);
    dot.setAttribute('cx', X(k)); dot.setAttribute('cy', Y(e));
    const fr = Math.floor(k * RUN / 1000 * 24);
    tc.textContent = `00:${String(Math.floor(fr / 24)).padStart(2, '0')}:${String(fr % 24).padStart(2, '0')}`;
  }
  function loop(n) { t += Math.min(64, n - last || 0); last = n; frame(t); raf = requestAnimationFrame(loop); }
  function run() { cancelAnimationFrame(raf); if (!paused && visible) { last = performance.now(); raf = requestAnimationFrame(loop); } }
  function label() { btn.setAttribute('aria-pressed', paused); $('span', btn).textContent = paused ? s.resume : s.pause; }
  btn.onclick = () => { paused = !paused; label(); run(); };

  /* Tiradores: ratón, táctil y teclado */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const move = (n, x, y) => { P[n * 2 - 2] = clamp(x, 0, 1); P[n * 2 - 1] = clamp(y, -.25, 1.25); draw(); };
  $$('[data-h]', root).forEach(h => {
    const n = +h.dataset.h;
    h.addEventListener('pointerdown', e => { e.preventDefault(); h.setPointerCapture(e.pointerId); h.focus({ preventScroll: true }); });
    h.addEventListener('pointermove', e => {
      if (!h.hasPointerCapture(e.pointerId)) return;
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      move(n, (p.x - 20) / 280, (150 - p.y) / 120);
    });
    h.addEventListener('keydown', e => {
      const d = { ArrowLeft: [-.04, 0], ArrowRight: [.04, 0], ArrowUp: [0, .04], ArrowDown: [0, -.04] }[e.key];
      if (!d) return; e.preventDefault(); move(n, P[n * 2 - 2] + d[0], P[n * 2 - 1] + d[1]);
    });
  });

  new ResizeObserver(size).observe(stage);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; run(); }).observe(stage);
  size(); draw(); label(); frame(paused ? still : 0); run();
}
