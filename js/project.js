/* Página de proyecto. Lee ?p=slug y pinta solo los campos que existen en data.json.
   Campos opcionales por proyecto: role, goal, process, development (texto {es,en})
   y storyboard, styleframes (listas de imágenes dentro de /img, sin extensión). */
import { $, $$, s, tr, esc, mmss, img, GLYPH, applyLang, getData, initHead, projectUrl } from './ui.js';
import { createPlayer, autoPause, watchUrl, providerName } from './player.js';

const arrow = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M22 12H3M11 4l-8 8 8 8' : 'M2 12h19M13 4l8 8-8 8'}"/></svg>`;
const back = `<nav aria-label="${s.back}"><a class="p-back" href="./#trabajo">${arrow(-1)}${s.back}</a></nav>`;
const slug = document.documentElement.dataset.project || new URLSearchParams(location.search).get('p');

const p0 = p => { if (!p.page || document.documentElement.dataset.project) return false; location.replace(new URL(projectUrl(p), document.baseURI)); return true; };

(async () => {
  initHead();
  const root = $('main[data-project]');
  await applyLang();
  let data;
  try { data = await getData(); } catch (e) { root.innerHTML = `${back}<p>${s.dataErr}</p>`; return; }
  const all = data.projects, i = all.findIndex(p => p.slug === slug);
  if (i < 0) { root.innerHTML = `${back}<h1 class="p-t">404</h1><p class="p-lead">${s.notFound}</p>`; return; }

  /* Enlaces antiguos ?p=slug: pasan a la página propia del proyecto. */
  if (p0(all[i])) return;
  const p = all[i], t = tr(p.title), v = p.orientation === 'vertical', ar = v ? '9/16' : '16/9';
  document.title = `${t} — JJ · MOTION`;
  $('meta[name=description]').content = tr(p.desc);
  const cats = p.cats.map(c => tr(data.categories.find(x => x.id === c)?.label)).join(', ');
  const d = (k, val) => (val ? `<div><dt>${k}</dt><dd>${val}</dd></div>` : '');
  const text = (k, f) => (tr(p[f]) ? `<section class="p-sec"><h2>${k}</h2><p>${esc(tr(p[f]))}</p></section>` : '');
  const pics = (k, list) => (list?.length ? `<section class="p-sec"><h2>${k}</h2><div class="p-f ${v ? 'v' : ''}" tabindex="0" role="group" aria-label="${k}">${list.map((n, j) => img(n, { v, alt: s.frame(t, j + 1), sizes: v ? '(max-width:820px) 62vw, 33vw' : '(max-width:820px) 84vw, 50vw' })).join('')}</div></section>` : '');
  const nb = (q, label, dir) => `<a href="${projectUrl(q)}" style="--ac:${q.accent}"><span>${dir < 0 ? arrow(-1) : ''}${label}${dir > 0 ? arrow(1) : ''}</span><b>${esc(tr(q.title))}</b></a>`;

  root.style.setProperty('--accent', p.accent);
  root.innerHTML = `${back}<h1 class="p-t">${esc(t)}</h1>
  <div class="p-g ${v ? 'is-vert' : ''}">
    ${p.cover ? `<div class="p-v" data-v style="view-transition-name:cover">${p.video ? `<button type="button" class="p-poster" style="--ar:${ar}" aria-label="${esc(s.playReel(t))}">${img(p.cover, { v, eager: true, sizes: v ? '(max-width:820px) 100vw, 42vw' : '100vw' })}<span class="reel-play"><i class="tri" aria-hidden="true"></i>${s.playing}</span></button>` : img(p.cover, { v, alt: t, eager: true })}</div>` : `<div class="p-noart">${GLYPH[p.glyph] || ''}</div>`}
    <div class="p-i"><p class="p-lead">${esc(tr(p.desc))}</p>
      <dl class="p-d">${d(s.cat, esc(cats))}${d(s.year, esc(p.year))}${d(s.dur, p.duration ? `<span class="tc">${mmss(p.duration)}</span>` : '')}${d(s.role, esc(tr(p.role)))}${d(s.tools, esc((p.tools || []).join(', ')))}${d(s.tags, esc((p.tags || []).join(', ')))}${d(s.watch, p.video ? `<a class="lnk" href="${watchUrl(p.video)}" target="_blank" rel="noopener">${providerName(p.video)}</a>` : '')}</dl></div>
  </div>
  ${text(s.goal, 'goal')}${text(s.process, 'process')}${pics(s.storyboard, p.storyboard)}${pics(s.styleframes, p.styleframes)}${text(s.development, 'development')}${pics(s.frames, p.frames)}
  <section class="p-cta"><h2>${s.cta}</h2><a class="btn" href="./#contacto">${s.talk}</a></section>
  <nav class="p-nx" aria-label="${s.prev} / ${s.next}">${nb(all[(i - 1 + all.length) % all.length], s.prev, -1)}${nb(all[(i + 1) % all.length], s.next, 1)}</nav>`;

  $('.p-back').addEventListener('click', e => {
    const home = new URL('./', document.baseURI).pathname, from = document.referrer && new URL(document.referrer);
    if (from && from.origin === location.origin && from.pathname.replace(/index\.html$/, '') === home && history.length > 1) { e.preventDefault(); history.back(); }
  });

  const box = $('[data-v]'), b = $('.p-poster', box || root);
  if (b) {
    b.addEventListener('click', () => { const pl = createPlayer(box, { video: p.video, title: t, ratio: ar, duration: p.duration, onEnd: () => { b.hidden = false; } }); b.hidden = true; pl.focus(); });
    autoPause(box);
  }
})();
