// Reveal sections and slide side elements in when they enter the viewport.
(function () {
  var els = document.querySelectorAll('section, .rv-solo');
  if (!('IntersectionObserver' in window)) { els.forEach(function (e) { e.classList.add('in'); }); return; }
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { threshold: 0.18 });
  els.forEach(function (e) { io.observe(e); });
})();
