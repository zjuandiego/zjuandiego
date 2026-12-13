/* Utilidades compartidas: idioma, datos, cabecera, imágenes. */
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const lang = document.documentElement.lang === 'en' ? 'en' : 'es';
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

const STR = {
  es: {
    all: 'Todos', featured: 'Destacados', moreReels: n => `Ver los ${n} reels`, cta: '¿Qué ponemos en movimiento?', talk: 'Hablemos', results: n => `${n} ${n === 1 ? 'proyecto' : 'proyectos'}`, playing: 'Reproducir', view: 'Ver', pause: 'Pausar', resume: 'Reanudar',
    dataErr: 'No se pudieron cargar los proyectos. Recarga la página o míralos en YouTube.', playReel: t => `Reproducir ${t}`,
    menu: 'Menú', closeMenu: 'Cerrar',
    plPlay: 'Reproducir', plPause: 'Pausar', plMute: 'Silenciar', plUnmute: 'Activar sonido', plFull: 'Pantalla completa', plSeek: 'Posición del video', plTime: (a, b) => `${a} de ${b}`,
    vidErr: 'El video no cargó.', vidOpen: 'Abrir en',
    copied: 'Correo copiado', copyErr: 'Selecciona el correo y cópialo', sending: 'Enviando…', sent: 'Mensaje enviado. Te respondo por correo.',
    sendErr: 'El mensaje no se envió. Revisa tu conexión e inténtalo de nuevo.',
    back: 'Todos los proyectos', cat: 'Categoría', year: 'Año', dur: 'Duración', tools: 'Herramientas', tags: 'Temas', role: 'Mi participación', watch: 'Ver en',
    goal: 'Objetivo', process: 'Proceso creativo', storyboard: 'Storyboard', styleframes: 'Styleframes', development: 'Desarrollo gráfico', frames: 'Fotogramas',
    prev: 'Anterior', next: 'Siguiente', notFound: 'Este proyecto no existe o cambió de dirección.', frame: (t, i) => `${t}, fotograma ${i}`
  },
  en: {
    all: 'All', featured: 'Featured', moreReels: n => `See all ${n} reels`, cta: 'What shall we set in motion?', talk: "Let's talk", results: n => `${n} ${n === 1 ? 'project' : 'projects'}`, playing: 'Play', view: 'View', pause: 'Pause', resume: 'Resume',
    dataErr: 'The projects could not be loaded. Reload the page or watch them on YouTube.', playReel: t => `Play ${t}`,
    menu: 'Menu', closeMenu: 'Close',
    plPlay: 'Play', plPause: 'Pause', plMute: 'Mute', plUnmute: 'Unmute', plFull: 'Full screen', plSeek: 'Video position', plTime: (a, b) => `${a} of ${b}`,
    vidErr: 'The video did not load.', vidOpen: 'Open on',
    copied: 'Email copied', copyErr: 'Select the email and copy it', sending: 'Sending…', sent: 'Message sent. I will reply by email.',
    sendErr: 'The message was not sent. Check your connection and try again.',
    back: 'All projects', cat: 'Category', year: 'Year', dur: 'Duration', tools: 'Tools', tags: 'Topics', role: 'My role', watch: 'Watch on',
    goal: 'Goal', process: 'Creative process', storyboard: 'Storyboard', styleframes: 'Styleframes', development: 'Graphic development', frames: 'Frames',
    prev: 'Previous', next: 'Next', notFound: 'This project does not exist or has moved.', frame: (t, i) => `${t}, frame ${i}`
  }
};
export const s = STR[lang];
export const tr = v => (v && typeof v === 'object' ? v[lang] ?? v.es : v ?? '');
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const mmss = t => { t = Math.max(0, Math.round(t || 0)); return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };

/* --- Idioma --- */
export async function applyLang() {
  $$('[data-lang-link]').forEach(a => {
    const l = a.dataset.langLink, u = new URL(location.href);
    u.searchParams.set('lang', l);
    a.href = u.pathname + u.search;
    if (l === lang) a.setAttribute('aria-current', 'true');
    a.addEventListener('click', () => { a.href = u.pathname + u.search + location.hash; });
  });
  if (lang === 'en') {
    try {
      const d = (await import('../i18n/en.js')).default;
      $$('[data-i18n]').forEach(e => { if (d[e.dataset.i18n]) e.textContent = d[e.dataset.i18n]; });
      $$('[data-i18n-aria]').forEach(e => { if (d[e.dataset.i18nAria]) e.setAttribute('aria-label', d[e.dataset.i18nAria]); });
      $$('[data-i18n-alt]').forEach(e => { if (d[e.dataset.i18nAlt]) e.alt = d[e.dataset.i18nAlt]; });
      if ($('#inicio')) { document.title = d.title; $('meta[name=description]').content = d.metaDesc; }
    } catch (e) { console.warn('i18n', e); }
  }
  document.documentElement.classList.remove('i18n-wait');
}

/* Cada proyecto con "page": true tiene archivo propio en /proyectos (así se comparte con su título e imagen). */
/* Cada proyecto con "page": true tiene archivo propio en /proyectos, para compartirse con su título e imagen. */
export const projectUrl = p => (p.page ? `proyectos/${p.slug}.html` : `proyecto.html?p=${p.slug}`);

export async function getData() {
  const r = await fetch('data.json');
  if (!r.ok) throw new Error('data.json ' + r.status);
  return r.json();
}

/* --- Imágenes: <nombre>.webp y <nombre>-sm.webp dentro de /img --- */
export const img = (name, { alt = '', sizes = '50vw', eager = false, v = true } = {}) =>
  `<img src="img/${name}.webp" srcset="img/${name}-sm.webp ${v ? 540 : 720}w, img/${name}.webp ${v ? 1080 : 1280}w" sizes="${sizes}" width="${v ? 1080 : 1280}" height="${v ? 1920 : 720}" alt="${esc(alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;

export const GLYPH = {
  cube: '<svg class="glyph" viewBox="0 0 120 120" aria-hidden="true"><path d="M24 44 60 24l36 20v40L60 104 24 84z"/><path d="M24 44l36 20 36-20M60 64v40"/><rect class="mv cube-b" x="50" y="54" width="20" height="20"/><rect class="mv cube-f fill" x="55" y="59" width="10" height="10"/></svg>',
  ui: '<svg class="glyph" viewBox="0 0 120 120" aria-hidden="true"><rect x="4" y="32" width="112" height="56" rx="28"/><circle cx="46" cy="60" r="20" opacity=".35"/><circle cx="60" cy="60" r="20" opacity=".5"/><circle cx="74" cy="60" r="20" opacity=".7"/><circle class="mv knob fill" cx="32" cy="60" r="20"/></svg>'
};

/* --- Cabecera: menú móvil y cabezal de reproducción ligado al scroll --- */
export function initHead() {
  const b = $('[data-burger]'), m = $('#menu'), tx = $('.burger-tx'), rest = $$('main, footer');
  const set = o => {
    b.setAttribute('aria-expanded', o);
    m.classList.toggle('is-open', o);
    tx.textContent = o ? s.closeMenu : s.menu;
    document.body.style.overflow = o ? 'hidden' : '';
    rest.forEach(e => { e.inert = o; });
  };
  b.addEventListener('click', () => set(b.getAttribute('aria-expanded') !== 'true'));
  m.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && m.classList.contains('is-open')) { set(false); b.focus(); } });
  matchMedia('(min-width: 821px)').addEventListener('change', e => { if (e.matches) set(false); });

  const p = $('[data-playline]');
  let q = false;
  const upd = () => {
    q = false;
    const max = document.documentElement.scrollHeight - innerHeight;
    p.style.transform = `translateX(${(max > 0 ? Math.min(1, scrollY / max) : 0) * (document.documentElement.clientWidth - 7)}px) rotate(45deg)`;
    p.style.rotate = 'none';
  };
  const ask = () => { if (!q) { q = true; requestAnimationFrame(upd); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  upd();
}

/* --- Aviso de disponibilidad --- */
export function initAvail(site) {
  $$('[data-avail]').forEach(e => {
    const a = site.availability;
    if (!a) return;
    e.hidden = false;
    e.classList.toggle('is-closed', !a.open);
    $('span', e).textContent = tr(a.open ? a.label : a.closedLabel);
  });
}
