(function () {
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Carousels: arrows, swipe (native scroll), keyboard, counter.
  document.querySelectorAll('.car').forEach(function (car) {
    var track = car.querySelector('.track');
    var slides = [].slice.call(track.children);
    var prev = car.querySelector('.prev');
    var next = car.querySelector('.next');
    var cur = car.querySelector('.cur');
    function index() {
      var x = track.scrollLeft, best = 0, d = Infinity;
      slides.forEach(function (s, i) {
        var dd = Math.abs(s.offsetLeft - track.offsetLeft - x);
        if (dd < d) { d = dd; best = i; }
      });
      return best;
    }
    function visible() {
      // which slides sit fully inside the frame; the rest are hidden so nothing is cut at the edges
      var l = track.scrollLeft, r = l + track.clientWidth, list = [];
      slides.forEach(function (s, i) {
        var a = s.offsetLeft - track.offsetLeft, b = a + s.offsetWidth;
        var full = a >= l - 2 && b <= r + 2;
        s.classList.toggle('off', !full);
        if (full) list.push(i);
      });
      return list;
    }
    function atEnd() { return track.scrollLeft + track.clientWidth >= track.scrollWidth - 4; }
    function update() {
      var v = visible();
      var first = v.length ? v[0] : index(), last = v.length ? v[v.length - 1] : first;
      cur.textContent = (last > first ? (first + 1) + '–' + (last + 1) : first + 1);
      prev.disabled = track.scrollLeft <= 4;
      next.disabled = atEnd();
    }
    function go(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: slides[i].offsetLeft - track.offsetLeft, behavior: still ? 'auto' : 'smooth' });
    }
    function step(dir) {
      var v = visible();
      if (!v.length) { go(index() + dir); return; }
      if (dir > 0) { go(v[v.length - 1] + 1); return; }
      // back: find the earliest slide whose page still fits ending at the current first one
      var first = v[0], w = track.clientWidth, start = first - 1, sum = 0;
      if (start < 0) return;
      var gap = 14;
      for (var i = first - 1; i >= 0; i--) {
        sum += slides[i].offsetWidth + (sum ? gap : 0);
        if (sum > w + 2) break;
        start = i;
      }
      go(start);
    }
    prev.addEventListener('click', function () { step(-1); });
    next.addEventListener('click', function () { step(1); });
    track.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
    });
    var raf = 0;
    track.addEventListener('scroll', function () { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); }, { passive: true });
    window.addEventListener('resize', update);
    update();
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
