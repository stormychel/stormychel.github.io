//
//  trackhound.js
//  michelstorms.com
//
//  Shared behaviour for every page under /trackhound/.
//  Created by Michel Storms on 22/12/2026.
//
(function () {
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  // Menu
  var toggle = document.querySelector('.nav-toggle');
  var links = document.querySelector('.nav-links');
  if (toggle && links) {
    var setMenu = function (open) {
      links.classList.toggle('open', open);
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };
    toggle.addEventListener('click', function () { setMenu(!links.classList.contains('open')); });
    links.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('click', function (e) {
      if (links.classList.contains('open') && !e.target.closest('.bar')) { e.preventDefault(); setMenu(false); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && links.classList.contains('open')) { setMenu(false); toggle.focus(); }
    });
  }

  // Route map: the same crop as the picture behind it, then the style switch
  document.querySelectorAll('.map svg').forEach(function (svg) {
    var phone = window.matchMedia('(max-width: 860px)');
    var fit = function () { svg.setAttribute('viewBox', phone.matches ? svg.dataset.phone : svg.dataset.desk); };
    fit();
    if (phone.addEventListener) phone.addEventListener('change', fit);

    var groups = Array.prototype.slice.call(svg.querySelectorAll('g[data-r]'));
    var puck = svg.querySelector('.puck');
    var run = 0;

    function draw(group, delay, withPuck, id) {
      var line = group.querySelector('.line');
      var cased = group.querySelectorAll('.r');
      var len = line.getTotalLength();
      var t0 = null, ms = 1100;
      cased.forEach(function (p) { p.style.strokeDasharray = len + 1; p.style.strokeDashoffset = len + 1; });
      requestAnimationFrame(function step(now) {
        if (id !== run) return;
        if (t0 === null) t0 = now + delay;
        var k = Math.min(1, Math.max(0, (now - t0) / ms));
        var e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        cased.forEach(function (p) { p.style.strokeDashoffset = (len + 1) * (1 - e); });
        if (withPuck && puck && k > 0) {
          var a = line.getPointAtLength(len * e), b = line.getPointAtLength(Math.min(len, len * e + 4));
          var deg = Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + 90;
          puck.setAttribute('transform', 'translate(' + a.x + ' ' + a.y + ') rotate(' + deg + ')');
          puck.style.opacity = k < 1 ? 1 : 0;
        }
        if (k < 1) requestAnimationFrame(step); else clear(cased);
      });
    }
    function clear(paths) { paths.forEach(function (p) { p.style.strokeDasharray = ''; p.style.strokeDashoffset = ''; }); }

    function show(style, animate) {
      run++;
      if (puck) puck.style.opacity = 0;
      groups.forEach(function (g, i) {
        var on = style === 'all' || g.dataset.r === style;
        g.classList.toggle('off', !on);
        clear(g.querySelectorAll('.r'));
        if (on && animate && !calm.matches && g.querySelector('.line')) draw(g, style === 'all' ? i * 260 : 0, style !== 'all', run);
      });
    }

    var form = document.querySelector('.strip');
    if (form) {
      form.addEventListener('change', function (e) {
        show(e.target.value, true);
        document.querySelectorAll('[data-say]').forEach(function (p) { p.hidden = p.dataset.say !== e.target.value; });
      });
      var checked = form.querySelector('input:checked');
      if (checked && checked.value !== 'all') form.querySelector('input[value=all]').checked = true;
    }
    show(svg.dataset.only || 'all', true);
  });

  // Footage plays only while it is on screen, and never under reduced motion
  document.querySelectorAll('video[data-loop]').forEach(function (v) {
    var btn = v.closest('[data-vid]').querySelector('.vid-btn');
    var held = calm.matches;
    var paint = function () {
      btn.classList.toggle('on', !v.paused);
    };
    btn.hidden = false;
    btn.addEventListener('click', function () { held = !v.paused; if (held) v.pause(); else v.play().catch(function () {}); });
    v.addEventListener('play', paint);
    v.addEventListener('pause', paint);
    paint();
    new IntersectionObserver(function (en) {
      if (en[0].isIntersecting && !held) v.play().catch(function () {}); else v.pause();
    }, { threshold: 0.35 }).observe(v);
  });

  // Copy the boilerplate
  document.querySelectorAll('[data-copy]').forEach(function (b) {
    if (!navigator.clipboard) return;
    var label = b.textContent;
    b.hidden = false;
    b.addEventListener('click', function () {
      navigator.clipboard.writeText(document.getElementById(b.dataset.copy).textContent.trim()).then(function () {
        b.textContent = 'Copied';
        setTimeout(function () { b.textContent = label; }, 1800);
      });
    });
  });
})();
