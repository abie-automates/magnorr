// Reveal sections and slide side elements in when they enter the viewport.
(function () {
  var els = document.querySelectorAll('section, .rv-solo');
  if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
  // Trigger as soon as the top of a section is a little way into view, so tall
  // sections on phones never sit blank while you scroll into them.
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });
  els.forEach(function (e) { io.observe(e); });
})();

// Sample clips: only download a clip when it is actually on screen (the desktop
// side clips are hidden on phones and never load there), and pause it off screen.
(function () {
  var vids = document.querySelectorAll('video[data-src]');
  function start(v) {
    if (!v.getAttribute('src')) { v.muted = true; v.setAttribute('src', v.getAttribute('data-src')); }
    var p = v.play(); if (p && p.catch) p.catch(function () {});
  }
  if (!('IntersectionObserver' in window)) { vids.forEach(start); return; }
  var vo = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) start(e.target); else if (e.target.getAttribute('src')) e.target.pause(); });
  }, { rootMargin: '200px 0px' });
  vids.forEach(function (v) { vo.observe(v); });
})();
