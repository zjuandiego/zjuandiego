/* Reproductor único para Vimeo y YouTube con controles propios.
   Nada se descarga hasta que alguien pulsa reproducir. Solo suena un video a la vez.
   Si la API externa falla, se muestra el reproductor nativo del proveedor. */
import { $, s, esc, mmss } from './ui.js';

const ICON = {
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4l14 8-14 8z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 4h4v16H6zM14 4h4v16h-4z"/></svg>',
  on: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3zM16 8v8h2V8zM20 5v14h2V5z"/></svg>',
  off: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l6-5v16l-6-5H3zM15.5 9.9l1.4-1.4 5.6 5.6-1.4 1.4zM21.100 8.500l1.4 1.4-5.6 5.6-1.4-1.4z"/></svg>',
  full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v2H5v5H3zM14 3h7v7h-2V5h-5zM3 14h2v5h5v2H3zM19 14h2v7h-7v-2h5z"/></svg>'
};
const cache = {};
const script = src => (cache[src] ??= new Promise((ok, no) => {
  const e = Object.assign(document.createElement('script'), { src, onload: ok, onerror: () => { delete cache[src]; no(new Error(src)); } });
  document.head.append(e);
}));
const ytReady = () => (cache.yt ??= new Promise((ok, no) => {
  if (window.YT?.Player) return ok();
  window.onYouTubeIframeAPIReady = ok;
  script('https://www.youtube.com/iframe_api').catch(e => { delete cache.yt; no(e); });
}));
const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), ms))]);
export const watchUrl = v => (v.provider === 'vimeo' ? `https://vimeo.com/${v.id}` : `https://www.youtube.com/watch?v=${v.id}`);
export const providerName = v => (v.provider === 'vimeo' ? 'Vimeo' : 'YouTube');

async function vimeo(host, id, on) {
  await script('https://player.vimeo.com/api/player.js');
  const d = document.createElement('div'); host.append(d);
  const p = new window.Vimeo.Player(d, { id, autoplay: true, controls: false, title: false, byline: false, portrait: false, dnt: true, playsinline: true });
  p.on('play', () => on.state(true)); p.on('pause', () => on.state(false)); p.on('ended', () => on.state(false));
  p.on('timeupdate', e => on.time(e.seconds, e.duration));
  p.on('error', e => console.warn('vimeo', e.name));
  await p.ready();
  p.play().catch(() => {});
  return { play: () => p.play(), pause: () => p.pause(), seek: t => p.setCurrentTime(t), mute: m => p.setMuted(m), destroy: () => p.destroy() };
}
async function youtube(host, id, on) {
  await ytReady();
  const d = document.createElement('div'); host.append(d);
  let p, tick;
  await new Promise((ok, no) => {
    p = new window.YT.Player(d, {
      host: 'https://www.youtube-nocookie.com', videoId: id, width: '100%', height: '100%',
      playerVars: { autoplay: 1, controls: 0, rel: 0, playsinline: 1, iv_load_policy: 3, disablekb: 1, fs: 0 },
      events: { onReady: () => { p.playVideo(); ok(); }, onError: e => no(new Error('yt ' + e.data)), onStateChange: e => on.state(e.data === 1 || e.data === 3) }
    });
  });
  tick = setInterval(() => on.time(p.getCurrentTime?.() || 0, p.getDuration?.() || 0), 250);
  return { play: () => p.playVideo(), pause: () => p.pauseVideo(), seek: t => p.seekTo(t, true), mute: m => (m ? p.mute() : p.unMute()), destroy: () => { clearInterval(tick); p.destroy(); } };
}

let current = null;
export const stopCurrent = () => current?.destroy();
export const pauseCurrent = () => current?.pause();

export function createPlayer(host, { video, title, ratio = '16/9', duration = 0, onEnd }) {
  current?.destroy();
  const el = document.createElement('div');
  el.className = 'pl'; el.style.setProperty('--ar', ratio);
  el.innerHTML = `<div class="pl-v"><div data-h></div><button type="button" class="pl-hit" aria-label="${s.plPause}"></button><i class="pl-load" aria-hidden="true"></i></div>
    <div class="pl-c"><button type="button" data-p aria-label="${s.plPause}">${ICON.pause}</button><span class="tc"><span data-t>00:00</span> / <span data-d>${mmss(duration)}</span></span>
    <input type="range" min="0" max="${duration || 100}" step="0.1" value="0" aria-label="${s.plSeek}"><button type="button" data-m aria-label="${s.plMute}">${ICON.on}</button><button type="button" data-f aria-label="${s.plFull}">${ICON.full}</button></div>`;
  host.append(el);
  const q = x => $(x, el), bp = q('[data-p]'), bm = q('[data-m]'), bf = q('[data-f]'), hit = q('.pl-hit'), r = q('input');
  let api, playing = false, muted = false, dead = false, dragging = false, dur = duration;

  const on = {
    state(v) { playing = v; bp.innerHTML = v ? ICON.pause : ICON.play; [bp, hit].forEach(b => b.setAttribute('aria-label', v ? s.plPause : s.plPlay)); if (v) q('.pl-load')?.remove(); },
    time(t, d) {
      if (d && Math.abs(d - dur) > .5) { dur = d; r.max = d; q('[data-d]').textContent = mmss(d); }
      q('[data-t]').textContent = mmss(t);
      if (!dragging) { r.value = t; paint(); }
    }
  };
  const paint = () => { r.style.setProperty('--v', (r.value / r.max) * 100 + '%'); r.setAttribute('aria-valuetext', s.plTime(mmss(r.value), mmss(dur))); };
  const toggle = () => api && (playing ? api.pause() : api.play());
  bp.onclick = hit.onclick = toggle;
  bm.onclick = () => { muted = !muted; api?.mute(muted); bm.innerHTML = muted ? ICON.off : ICON.on; bm.setAttribute('aria-label', muted ? s.plUnmute : s.plMute); };
  if (!document.fullscreenEnabled) bf.remove();
  bf.onclick = () => (document.fullscreenElement ? document.exitFullscreen() : el.requestFullscreen()).catch(() => {});
  r.oninput = () => { dragging = true; paint(); q('[data-t]').textContent = mmss(r.value); };
  r.onchange = () => { dragging = false; api?.seek(+r.value); };

  const fail = e => {
    if (dead) return;
    console.warn('video', e);
    const native = video.provider === 'vimeo' ? `https://player.vimeo.com/video/${video.id}?dnt=1` : `https://www.youtube-nocookie.com/embed/${video.id}?rel=0&playsinline=1`;
    q('.pl-c').remove();
    q('.pl-v').innerHTML = navigator.onLine && e.message !== 'yt 101' && e.message !== 'yt 150'
      ? `<iframe src="${native}" title="${esc(title)}" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>`
      : `<div class="pl-msg"><p>${s.vidErr}</p><a class="lnk" href="${watchUrl(video)}" target="_blank" rel="noopener">${s.vidOpen} ${providerName(video)}</a></div>`;
  };
  limit((video.provider === 'vimeo' ? vimeo : youtube)(q('[data-h]'), video.id, on), 12000)
    .then(a => {
      if (dead) return a.destroy();
      api = a;
      const f = q('iframe'); if (f) { f.title = title; f.tabIndex = -1; }
    }).catch(fail);

  const me = {
    el,
    pause: () => api?.pause(),
    focus: () => bp.focus({ preventScroll: true }),
    destroy() { if (dead) return; dead = true; try { api?.destroy(); } catch (e) {} el.remove(); if (current === me) current = null; onEnd?.(); }
  };
  return (current = me);
}

/* Pausa automática: fuera de pantalla o con la pestaña oculta. */
export function autoPause(el) {
  new IntersectionObserver(([e]) => { if (!e.isIntersecting && current && el.contains(current.el) && !document.fullscreenElement) current.pause(); }, { threshold: .15 }).observe(el);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) pauseCurrent(); });
