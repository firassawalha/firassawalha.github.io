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
      track.style.height = '';
      var tallest = 0;
      slides.forEach(function (s) { tallest = Math.max(tallest, s.getBoundingClientRect().height); });
      // one fixed height for the whole carousel, so the arrows stay in the same place on every page
      track.style.height = Math.ceil(tallest) + 'px';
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
      var a = r[0] + 1, b = r[r.length - 1] + 1;
      if (cur) cur.textContent = a === b ? a : a + '–' + b;
      if (prev) prev.disabled = at === 0;
      if (next) next.disabled = at === screens.length - 1;
    }
    if (prev) prev.addEventListener('click', function () { show(at - 1); });
    if (next) next.addEventListener('click', function () { show(at + 1); });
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
    window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(function () { if (car.offsetParent) layout(); }, 150); });
    car._layout = layout;
    if (car.offsetParent) layout();
  });

  // Sets inside a project: tabs switch which set is shown.
  document.querySelectorAll('.tabs').forEach(function (list) {
    var tabs = [].slice.call(list.querySelectorAll('.tab'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        panel.hidden = !on;
        if (on) {
          var car = panel.querySelector('.car');
          if (car && car._layout) car._layout();
        } else {
          panel.querySelectorAll('video').forEach(function (v) { v.pause(); });
        }
      });
      if (focus) tab.focus();
      tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { select(t); });
      t.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % tabs.length;
        if (e.key === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
        if (e.key === 'Home') j = 0;
        if (e.key === 'End') j = tabs.length - 1;
        if (j !== null) { e.preventDefault(); select(tabs[j], true); }
      });
    });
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
