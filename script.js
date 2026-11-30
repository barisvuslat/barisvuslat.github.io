(() => {
  // highlight the section you are in on the colour key
  const links = [...document.querySelectorAll('.keys a')];
  if (!('IntersectionObserver' in window) || !links.length) return;
  const by = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const seen = new IntersectionObserver(list => list.forEach(e => {
    const a = by.get(e.target.id) || null;
    if (!e.isIntersecting) return;
    links.forEach(l => l.removeAttribute('aria-current'));
    if (a) a.setAttribute('aria-current', 'true');
  }), { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main > section[id]').forEach(s => seen.observe(s));
})();
