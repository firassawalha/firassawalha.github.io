(function () {
  var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Light table: hovering or focusing a sheet row puts its cover on the light table.
  var lt = document.querySelector('.lt-img');
  var cap = document.querySelector('.lt-cap');
  var rows = document.querySelectorAll('.pr');
  var current = rows[0];
  if (current) current.classList.add('is-on');
  function show(row) {
    if (!lt || row === current) return;
    if (current) current.classList.remove('is-on');
    current = row;
    row.classList.add('is-on');
    var src = row.getAttribute('data-cover');
    var label = row.getAttribute('data-alt');
    if (still) { lt.src = src; cap.textContent = label; return; }
    lt.classList.add('swap');
    var pre = new Image();
    pre.onload = pre.onerror = function () {
      if (current !== row) return;
      lt.src = src;
      cap.textContent = label;
      requestAnimationFrame(function () { lt.classList.remove('swap'); });
    };
    pre.src = src;
  }
  rows.forEach(function (r) {
    r.addEventListener('mouseenter', function () { show(r); });
    r.addEventListener('focus', function () { show(r); });
  });

  // Looping renders play only while on screen, never with reduced motion.
  var loops = document.querySelectorAll('video.loop');
  if (still) {
    loops.forEach(function (v) { v.controls = true; });
  } else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { var p = en.target.play(); if (p && p.catch) p.catch(function () {}); }
        else en.target.pause();
      });
    }, { threshold: 0.25 });
    loops.forEach(function (v) { io.observe(v); });
  }

  // Showreel: autoplays muted; a pause button, and it stays still for reduced motion.
  var reel = document.querySelector('.reel-v');
  var rb = document.querySelector('.reel-btn');
  if (reel && rb) {
    function setBtn() { var paused = reel.paused; rb.textContent = paused ? 'Play' : 'Pause'; rb.setAttribute('aria-pressed', paused ? 'true' : 'false'); }
    if (still) { reel.removeAttribute('autoplay'); reel.pause(); }
    rb.addEventListener('click', function () { if (reel.paused) { var p = reel.play(); if (p && p.catch) p.catch(function () {}); } else reel.pause(); });
    reel.addEventListener('play', setBtn); reel.addEventListener('pause', setBtn); setBtn();
  }

  // Viewer: full-size image, previous and next within the project.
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
  list = [].slice.call(document.querySelectorAll('.zoom img'));
  document.querySelectorAll('.zoom').forEach(function (z) {
    z.addEventListener('click', function () {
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
