(function () {
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Carousels: each screen shows the pages that fit, centred; arrows, swipe and keys move a screen at a time.
  document.querySelectorAll('.car').forEach(function (car) {
    var track = car.querySelector('.track');
    var slides = [].slice.call(track.children);
    var prev = car.querySelector('.prev');
    var next = car.querySelector('.next');
    var cur = car.querySelector('.cur');
    var screens = [], at = 0;
    function layout() {
      var keep = slides[(screens[at] || [0])[0]] ? (screens[at] || [0])[0] : 0;
      slides.forEach(function (s) { s.hidden = false; });
      var w = track.clientWidth, gap = parseFloat(getComputedStyle(track).columnGap) || 14;
      screens = []; var row = [], sum = 0;
      slides.forEach(function (s, i) {
        var sw = s.getBoundingClientRect().width;
        if (row.length && sum + gap + sw > w + 1) { screens.push(row); row = []; sum = 0; }
        sum += (row.length ? gap : 0) + sw; row.push(i);
      });
      if (row.length) screens.push(row);
      at = 0;
      screens.forEach(function (r, k) { if (r.indexOf(keep) > -1) at = k; });
      show(at, true);
    }
    function show(k, instant) {
      at = Math.max(0, Math.min(screens.length - 1, k));
      var r = screens[at];
      slides.forEach(function (s, i) { s.hidden = r.indexOf(i) < 0; });
      if (!instant && !still) { track.classList.remove('in'); void track.offsetWidth; track.classList.add('in'); }
      var a = r[0] + 1, b = r[r.length - 1] + 1;
      cur.textContent = a === b ? a : a + '–' + b;
      prev.disabled = at === 0;
      next.disabled = at === screens.length - 1;
    }
    prev.addEventListener('click', function () { show(at - 1); });
    next.addEventListener('click', function () { show(at + 1); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); show(at + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); show(at - 1); }
    });
    var x0 = null, y0 = null;
    track.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    track.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(at + (dx < 0 ? 1 : -1));
      x0 = null;
    }, { passive: true });
    var t = 0;
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(layout, 150); });
    layout();
  });

  // Looping videos play only while visible, never with reduced motion.
  var loops = document.querySelectorAll('video.loop');
  if (still) {
    loops.forEach(function (v) { v.controls = true; });
  } else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { var p = en.target.play(); if (p && p.catch) p.catch(function () {}); }
        else en.target.pause();
      });
    }, { threshold: 0.4 });
    loops.forEach(function (v) { io.observe(v); });
  }

  // Full-screen viewer within one project.
  var dlg = document.querySelector('dialog.viewer');
  if (!dlg) return;
  var stage = dlg.querySelector('.v-stage');
  var vcap = dlg.querySelector('.v-cap');
  var vn = dlg.querySelector('.v-n');
  var big = document.createElement('img');
  stage.appendChild(big);
  var list = [], at = 0;
  function open(i) {
    at = (i + list.length) % list.length;
    var im = list[at];
    big.src = im.getAttribute('data-full');
    big.alt = im.alt;
    vcap.textContent = im.alt;
    vn.textContent = (at + 1) + ' of ' + list.length;
  }
  document.querySelectorAll('.zoom').forEach(function (z) {
    z.addEventListener('click', function () {
      list = [].slice.call(z.closest('.track').querySelectorAll('.zoom img'));
      open(list.indexOf(z.querySelector('img')));
      dlg.showModal();
    });
  });
  dlg.querySelector('.v-close').addEventListener('click', function () { dlg.close(); });
  dlg.querySelector('.v-prev').addEventListener('click', function () { open(at - 1); });
  dlg.querySelector('.v-next').addEventListener('click', function () { open(at + 1); });
  stage.addEventListener('click', function (e) { if (e.target === stage) dlg.close(); });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight') open(at + 1);
    if (e.key === 'ArrowLeft') open(at - 1);
  });
})();
