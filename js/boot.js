/* Se ejecuta antes de pintar: decide el idioma para evitar parpadeos. */
(function () {
  var d = document.documentElement, l = new URLSearchParams(location.search).get('lang');
  try {
    if (l === 'es' || l === 'en') localStorage.setItem('jj-lang', l);
    else l = localStorage.getItem('jj-lang');
  } catch (e) {}
  l = l === 'en' ? 'en' : 'es';
  d.lang = l;
  d.classList.add('js');
  if (l === 'en') d.classList.add('i18n-wait');
})();
