import { $, $$, s, tr, esc, mmss, img, GLYPH, lang, reduced, finePointer, applyLang, getData, initHead, initAvail, projectUrl } from './ui.js';
import { createPlayer, stopCurrent, autoPause } from './player.js';
import { initHero } from './hero.js';

const url = projectUrl;
let data, cat = 'destacados', view = 'grid';
const inCat = (p, id) => id === 'todos' || (id === 'destacados' ? p.featured : p.cats.includes(id));

/* Al volver desde un proyecto se recupera el punto exacto, el filtro y la vista. */
const navType = performance.getEntriesByType('navigation')[0]?.type;
let saved = null;
try { if (navType === 'back_forward' || navType === 'reload') saved = JSON.parse(sessionStorage.getItem('jj-pos')); } catch (e) {}
if (saved) history.scrollRestoration = 'manual';
addEventListener('pagehide', () => { try { sessionStorage.setItem('jj-pos', JSON.stringify({ y: scrollY, cat })); } catch (e) {} });
const refresh = () => window.ScrollTrigger?.refresh();

/* ---------- Fotogramas que se recorren con el cursor ---------- */
function scrubber(box, stack, names, v, bar) {
  if (!finePointer || names.length < 2) return;
  let ready = false;
  const load = () => {
    if (ready) return; ready = true;
    const cover = $('img', stack);
    names.filter(n => !cover.src.endsWith(`/${n}.webp`)).forEach(n => stack.insertAdjacentHTML('beforeend', img(n, { v, sizes: cover.sizes })));
    $$('img', stack).forEach(i => { i.loading = 'eager'; });
  };
  const show = k => { $$('img', stack).forEach((im, i) => { if (i) im.classList.toggle('is-on', i === k && im.complete && im.naturalWidth > 0); }); };
  box.addEventListener('pointerenter', load);
  box.addEventListener('pointermove', e => {
    const r = box.getBoundingClientRect(), x = Math.max(0, Math.min(.999, (e.clientX - r.left) / r.width));
    show(Math.floor(x * names.length)); if (bar) bar.style.transform = `scaleX(${x})`;
  });
  box.addEventListener('pointerleave', () => { show(0); if (bar) bar.style.transform = ''; });
}

/* ---------- Proyectos ---------- */
const catLabel = p => p.cats.map(c => tr(data.categories.find(x => x.id === c)?.label)).filter(Boolean).join(', ');

/* Ritmo editorial: parejas 7/5 y 5/7; lo que queda solo ocupa todo el ancho. */
function spans(list) {
  const out = []; let flip = false, i = 0;
  while (i < list.length) {
    const a = list[i], b = list[i + 1];
    if (a.size === 'full') { out.push(12); i++; continue; }
    if (!b || b.size === 'full') { out.push(a.orientation === 'vertical' ? 7 : 12); i++; continue; }
    if (!a.cover && !b.cover) out.push(6, 6); else { out.push(...(flip ? [5, 7] : [7, 5])); flip = !flip; }
    i += 2;
  }
  return out;
}
function card(p, span) {
  const t = esc(tr(p.title)), v = p.orientation === 'vertical';
  if (!p.cover) return `<article class="card is-text" style="--span:${span};--accent:${p.accent}"><a href="${url(p)}">${GLYPH[p.glyph] || ''}<div class="card-t"><h3>${t}</h3><span class="yr">${esc(p.year)}</span><p class="ct">${esc(catLabel(p))}</p></div></a></article>`;
  const ar = !v ? '16/9' : span === 7 ? '1/1' : '4/5';
  return `<article class="card" style="--span:${span};--accent:${p.accent};--ar:${ar};--fp:${p.focus || "50% 50%"};--tone:${p.tone || "#202024"}"><a href="${url(p)}" data-cursor="view" data-vt>
    <div class="card-m" data-slug="${p.slug}"><div class="stack">${img(p.cover, { v, sizes: `(max-width:700px) 100vw, ${Math.round(span / 12 * 100)}vw` })}</div>${p.video ? `<span class="chip"><i class="tri" aria-hidden="true"></i>${mmss(p.duration)}</span>` : ''}<i class="scrub" aria-hidden="true"></i></div>
    <div class="card-t"><h3>${t}</h3><span class="yr">${esc(p.year)}</span><p class="ct">${esc(catLabel(p))}</p></div></a></article>`;
}
const row = (p, i) => `<article class="row" style="--accent:${p.accent}" data-slug="${p.slug}"><a href="${url(p)}"><span class="n" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>${p.cover ? `<img class="th" src="img/${p.cover}-sm.webp" alt="" loading="lazy" width="72" height="72">` : '<span class="th" aria-hidden="true"></span>'}<h3>${esc(tr(p.title))}</h3><span class="ct">${esc(catLabel(p))}</span><span class="yr">${esc(p.year)}</span><span class="du">${p.video ? mmss(p.duration) : ''}</span></a></article>`;

function render() {
  const box = $('[data-projects]'), list = data.projects.filter(p => inCat(p, cat));
  box.className = 'projects ' + (view === 'grid' ? 'is-grid' : 'is-list');
  const sp = spans(list);
  box.innerHTML = list.map((p, i) => (view === 'grid' ? card(p, sp[i]) : row(p, i))).join('');
  $('[data-count]').textContent = s.results(list.length);
  $$('.card-m', box).forEach(m => { const p = data.projects.find(x => x.slug === m.dataset.slug); scrubber(m, $('.stack', m), [p.cover, ...p.frames.filter(f => f !== p.cover)], p.orientation === 'vertical', $('.scrub', m)); });
  $('[data-float]').classList.remove('is-on');
  cardMotion(); refresh();
}
function update() {
  $$('[data-filters] button').forEach(b => b.setAttribute('aria-pressed', b.dataset.cat === cat));
  $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view));
  if (document.startViewTransition && !reduced) return document.startViewTransition(render).updateCallbackDone;
  render(); return Promise.resolve();
}
function initWork() {
  if (saved?.cat) cat = saved.cat;
  if (!data.projects.some(p => inCat(p, cat))) cat = 'todos';
  const used = data.categories.filter(c => data.projects.some(p => p.cats.includes(c.id)));
  const n = id => data.projects.filter(p => inCat(p, id)).length;
  $('[data-filters]').innerHTML = [{ id: 'destacados', label: s.featured }, { id: 'todos', label: s.all }, ...used].filter(c => n(c.id)).map(c => `<button type="button" data-cat="${c.id}" aria-pressed="${c.id === cat}">${esc(tr(c.label))}<sup>${n(c.id)}</sup></button>`).join('');
  $('[data-filters]').addEventListener('click', e => { const b = e.target.closest('button'); if (b && b.dataset.cat !== cat) { cat = b.dataset.cat; update(); } });
  $$('[data-view]').forEach(b => b.addEventListener('click', () => { if (view !== b.dataset.view) { view = b.dataset.view; try { sessionStorage.setItem('jj-view', view); } catch (e) {} update(); } }));
  try { view = sessionStorage.getItem('jj-view') || 'grid'; } catch (e) {}
  $$('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === view));
  render();

  /* Vista previa flotante del listado */
  const f = $('[data-float]'), box = $('[data-projects]');
  if (finePointer) {
    let x = 0, y = 0, cx = 0, cy = 0, on = false, raf = 0;
    const step = () => { cx += (x - cx) * .16; cy += (y - cy) * .16; f.style.transform = `translate(${cx}px,${cy}px)`; raf = on || Math.abs(x - cx) > .5 ? requestAnimationFrame(step) : 0; };
    box.addEventListener('pointermove', e => {
      const r = e.target.closest('.row'), p = r && data.projects.find(q => q.slug === r.dataset.slug);
      const was = on; on = !!p?.cover; f.classList.toggle('is-on', on);
      if (!on) return;
      if (f.dataset.s !== p.slug) { f.dataset.s = p.slug; f.classList.toggle('is-h', p.orientation !== 'vertical'); f.innerHTML = `<img src="img/${p.cover}-sm.webp" alt="">`; }
      x = Math.min(innerWidth - f.offsetWidth - 24, e.clientX + 32); y = Math.max(80, Math.min(innerHeight - f.offsetHeight - 16, e.clientY - f.offsetHeight / 2));
      if (!was && !raf) { cx = x; cy = y; }
      if (!raf) raf = requestAnimationFrame(step);
    });
    box.addEventListener('pointerleave', () => { on = false; f.classList.remove('is-on'); });
  }
  /* Continuidad entre miniatura y página del proyecto */
  box.addEventListener('click', e => { const a = e.target.closest('[data-vt]'); if (a) $('.card-m', a).style.viewTransitionName = 'cover'; });
  addEventListener('pageshow', e => { if (e.persisted) $$('.card-m').forEach(m => { m.style.viewTransitionName = ''; }); });
}

/* ---------- Showreel ---------- */
function initReel() {
  const m = $('[data-modal]'), v = $('[data-modal-v]'), r = data.showreel, btn = $('.reel-btn'); let from;
  $('[data-reel-name]').textContent = $('[data-modal-t]').textContent = tr(r.title);
  $('[data-reel-dur]').textContent = mmss(r.duration);
  scrubber(btn, $('[data-reelmedia]'), ['spot-folder-house-2', 'spot-folder-house-3', 'spot-folder-house-1', 'spot-folder-house-4'], false);
  const inset = () => { const b = btn.getBoundingClientRect(); return b.bottom < 0 || b.top > innerHeight ? 'inset(45% 35%)' : `inset(${Math.max(0, b.top)}px ${Math.max(0, innerWidth - b.right)}px ${Math.max(0, innerHeight - b.bottom)}px ${Math.max(0, b.left)}px)`; };
  const anim = back => reduced ? Promise.resolve() : m.animate([{ clipPath: inset() }, { clipPath: 'inset(0px)' }], { duration: 550, easing: 'cubic-bezier(.76,0,.18,1)', direction: back ? 'reverse' : 'normal', fill: 'both' }).finished;
  const open = e => {
    from = e.currentTarget; $('.cur')?.classList.remove('is-on');
    m.showModal(); document.documentElement.style.overflow = 'hidden';
    anim(false);
    createPlayer(v, { video: r.video, title: tr(r.title), duration: r.duration }).focus();
  };
  let closing = false;
  const close = async () => {
    if (closing) return; closing = true; stopCurrent();
    try { await anim(true); } catch (e) {}
    m.close(); m.getAnimations().forEach(a => a.cancel());
    document.documentElement.style.overflow = ''; closing = false; from?.focus({ preventScroll: true });
  };
  $$('[data-open-reel]').forEach(b => b.addEventListener('click', open));
  $('[data-close]').addEventListener('click', close);
  m.addEventListener('cancel', e => { e.preventDefault(); close(); });
}

/* ---------- Reels ---------- */
function initReels() {
  const reels = data.projects.filter(p => p.cats.includes('reels') && p.orientation === 'vertical'), rest = reels.filter(p => !p.featured), rail = $('[data-rail]');
  /* Los destacados ya están en la cuadrícula: aquí van los demás y un acceso a todos. */
  const list = rest.length ? rest : reels, more = list.length < reels.length;
  if (!list.length) { $('[data-reels-sec]').hidden = true; return; }
  rail.innerHTML = list.map(p => `<li style="--accent:${p.accent};--tone:${p.tone || "#202024"}" data-slug="${p.slug}"><div class="vreel"><button type="button" class="cover" aria-label="${esc(s.playReel(tr(p.title)))}"><span class="stack">${img(p.frames[0], { sizes: '(max-width:700px) 74vw, 27vw' })}</span><span class="go"><i class="tri" aria-hidden="true"></i></span></button></div><div class="cap"><a href="${url(p)}">${esc(tr(p.title))}</a><span class="tc">${mmss(p.duration)}</span></div></li>`).join('') + (more ? `<li><button type="button" class="more"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 22V3M4 11l8-8 8 8"/></svg><span>${s.moreReels(reels.length)}</span></button></li>` : '');
  $('.more', rail)?.addEventListener('click', () => { cat = 'reels'; update().then(() => { $('#trabajo').scrollIntoView(); $('[data-cat=reels]').focus({ preventScroll: true }); }); });
  $$('li[data-slug]', rail).forEach(li => {
    const p = list.find(x => x.slug === li.dataset.slug), box = $('.vreel', li), b = $('.cover', li);
    scrubber(b, $('.stack', b), p.frames, true);
    b.addEventListener('click', () => {
      const pl = createPlayer(box, { video: p.video, title: tr(p.title), ratio: '9/16', duration: p.duration, onEnd: () => { b.hidden = false; } });
      b.hidden = true; pl.focus();
    });
    autoPause(box);
  });
  const prev = $('[data-prev]'), next = $('[data-next]'), nav = $('[data-reels-nav]');
  const state = () => { const max = rail.scrollWidth - rail.clientWidth; nav.classList.toggle('is-off', max < 8); prev.disabled = rail.scrollLeft < 8; next.disabled = rail.scrollLeft > max - 8; };
  const go = d => rail.scrollBy({ left: d * (rail.children[1]?.offsetLeft - rail.children[0].offsetLeft || rail.clientWidth), behavior: reduced ? 'auto' : 'smooth' });
  prev.onclick = () => go(-1); next.onclick = () => go(1);
  rail.addEventListener('scroll', state, { passive: true }); new ResizeObserver(state).observe(rail); state();
}

/* ---------- Contacto ---------- */
function initContact() {
  const c = data.site;
  if (c.email) {
    const a = $('[data-mail-a]'), b = $('[data-copy]'), t = b.textContent; $('[data-mail]').hidden = false;
    a.textContent = c.email; a.href = 'mailto:' + c.email;
    b.onclick = async () => { try { await navigator.clipboard.writeText(c.email); b.textContent = s.copied; } catch (e) { b.textContent = s.copyErr; } setTimeout(() => { b.textContent = t; }, 2200); };
  }
  $('[data-soc]').innerHTML = c.socials.filter(x => x.url).map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener me"><span>${esc(x.name)}</span><span>${esc(x.handle)}</span></a></li>`).join('');
  if (c.cv) { const a = $('[data-cv]'); a.href = c.cv; a.hidden = false; }
  if (c.photo) { const f = $('[data-photo]'); f.hidden = false; f.innerHTML = `<img src="${esc(c.photo)}" alt="${esc(c.name)}" loading="lazy">`; }

  const f = $('[data-form]'), out = $('[data-form-s]'), b = $('button', f);
  if (!c.formEndpoint) { f.hidden = true; return; }
  f.action = c.formEndpoint;
  f.addEventListener('submit', async e => {
    e.preventDefault(); b.disabled = true; out.className = 'form-s'; out.textContent = s.sending;
    try {
      const r = await fetch(c.formEndpoint, { method: 'POST', body: new FormData(f), headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error(r.status);
      out.textContent = s.sent; f.reset();
    } catch (err) { out.classList.add('is-err'); out.textContent = s.sendErr; }
    b.disabled = false;
  });
}

/* ---------- Navegación activa, servicios táctiles, cursor ---------- */
const PARENT = { reels: 'trabajo', proceso: 'servicios', tarifas: 'servicios' };
function initNav() {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) $$('[data-nav]').forEach(a => { const on = a.dataset.nav === (PARENT[e.target.id] || e.target.id); a.classList.toggle('is-on', on); if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); }); }), { rootMargin: '-45% 0px -50%' });
  ['inicio', 'showreel', 'trabajo', 'reels', 'servicios', 'proceso', 'tarifas', 'sobre-mi', 'faq', 'contacto'].forEach(id => { const e = document.getElementById(id); if (e) io.observe(e); });
  if (!finePointer) {
    const act = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-act', e.isIntersecting)), { rootMargin: '-40% 0px -40%' });
    $$('.serv-l li').forEach(li => act.observe(li));
  }
}
function initCursor() {
  if (!finePointer || reduced) return;
  document.documentElement.classList.add('motion-ok');
  const c = $('[data-cur]'), l = $('span', c); let x = 0, y = 0, cx = 0, cy = 0, raf = 0;
  const step = () => { cx += (x - cx) * .22; cy += (y - cy) * .22; c.style.transform = `translate(${cx}px,${cy}px)`; raf = Math.abs(x - cx) + Math.abs(y - cy) > .3 ? requestAnimationFrame(step) : 0; };
  addEventListener('pointermove', e => {
    x = e.clientX; y = e.clientY;
    const t = e.target.closest?.('[data-cursor]'), on = !!t && !!e.target.closest('.card-m,.reel-btn') && !e.target.closest('.reel-play');
    if (on && !c.classList.contains('is-on')) { cx = x; cy = y; l.textContent = t.dataset.cursor === 'play' ? s.playing : s.view; }
    c.classList.toggle('is-on', on); if (!raf) raf = requestAnimationFrame(step);
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => c.classList.remove('is-on'));
}

/* ---------- GSAP: solo mejora, nada depende de él ---------- */
let gs = null;
function cardMotion() {
  if (!gs) return;
  gs.cards?.revert();
  gs.cards = gsap.context(() => {
    $$('.card').forEach(c => {
      const st = $('.stack', c);
      gsap.from(c, { y: 70, duration: 1, ease: 'expo.out', clearProps: 'transform', scrollTrigger: { trigger: c, start: 'top 96%', once: true } });
      if (st) gsap.fromTo(st, { yPercent: -3.4 }, { yPercent: 3.4, ease: 'none', scrollTrigger: { trigger: c, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  });
}
function initMotion() {
  if (reduced || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger); gs = {};
  document.documentElement.classList.add('motion');
  $$('[data-split]').forEach(h => {
    const t = h.textContent; h.setAttribute('aria-label', t);
    h.innerHTML = t.split(' ').map(w => `<span class="w" aria-hidden="true"><span>${esc(w)}</span></span>`).join(' ');
    gsap.from($$('.w>span', h), { yPercent: 115, rotate: 4, transformOrigin: '0 100%', duration: 1, ease: 'expo.out', stagger: .06, scrollTrigger: { trigger: h, start: 'top 90%', once: true } });
  });
  gsap.fromTo('.reel-btn', { clipPath: 'inset(0% 9% 0% 9%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', scrollTrigger: { trigger: '.reel', start: 'top 95%', end: 'top 25%', scrub: .4 } });
  gsap.fromTo('.reel-media', { scale: 1.12 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.reel', start: 'top bottom', end: 'bottom bottom', scrub: .4 } });
  gsap.from('.rail>li', { x: 140, duration: 1.1, ease: 'expo.out', stagger: .07, scrollTrigger: { trigger: '.rail', start: 'top 88%', once: true } });
  gsap.from('.facts div,.tools dl div', { y: 28, duration: .8, ease: 'power3.out', stagger: .05, scrollTrigger: { trigger: '.facts', start: 'top 90%', once: true } });

  /* Línea de tiempo: el cabezal avanza con el scroll y va rellenando capas */
  const lis = $$('.tl li').map(li => ({ i: $('.lane i', li), a: +li.style.getPropertyValue('--a'), w: +li.style.getPropertyValue('--w') })), head = $('[data-playhead]');
  const set = p => { head.style.transform = `translateX(${p * 100}%)`; lis.forEach(l => { const k = Math.max(0, Math.min(1, (p * 100 - l.a) / l.w)); l.i.style.setProperty('--p', k); l.i.style.setProperty('--k2', k >= 1 ? 1 : 0); }); };
  set(0);
  ScrollTrigger.create({ trigger: '.tl', start: 'top 72%', end: 'bottom 62%', scrub: true, onUpdate: t => set(t.progress), onRefresh: t => set(t.progress) });
}

/* ---------- Arranque ---------- */
(async () => {
  initHead();
  await applyLang();
  initHero(); initNav(); initCursor();
  try {
    data = await getData();
    initAvail(data.site); initReel(); initWork(); initReels(); initContact();
  } catch (e) {
    console.error(e);
    $('[data-projects]').innerHTML = `<p class="empty">${s.dataErr} <a class="lnk" href="https://www.youtube.com/@naumotion">youtube.com/@naumotion</a></p>`;
  }
  initMotion();
  if (gs) { cardMotion(); document.fonts?.ready.then(refresh); }
  if (saved) scrollTo({ top: saved.y, behavior: 'instant' });
  else if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
})();
