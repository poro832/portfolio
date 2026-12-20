(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  var abt = document.querySelector('.abt'), lamp = document.getElementById('lamp');
  if (abt && lamp && !reduce && matchMedia('(hover: hover)').matches) {
    var svg = abt.querySelector('.terra'), x = +lamp.getAttribute('cx'), y = +lamp.getAttribute('cy'), tx = x, ty = y, moving = false;
    var glide = function () {
      x += (tx - x) * .12; y += (ty - y) * .12;
      lamp.setAttribute('cx', x.toFixed(1)); lamp.setAttribute('cy', y.toFixed(1));
      moving = Math.abs(tx - x) + Math.abs(ty - y) > .6;
      if (moving) requestAnimationFrame(glide);
    };
    abt.addEventListener('pointermove', function (e) {
      var p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      tx = p.x; ty = p.y;
      if (!moving) { moving = true; requestAnimationFrame(glide); }
    });
  }

  var xp = document.querySelector('.xp');
  if (!xp) return;
  xp.classList.add('on');
  var items = [].slice.call(xp.children), N = items.length, D = Math.PI / 180, STEP = 360 / N, FLAT = 76, btns = items.map(function (li) { return li.querySelector('button'); }), cards = items.map(function (li) { return li.querySelector('.xc'); });
  function wrap(d) { return d - N * Math.round(d / N); }
  var ring = document.createElement('li'); ring.className = 'xp-ring'; ring.setAttribute('aria-hidden', 'true'); xp.appendChild(ring);
  var at = -1, cur = 0, goal = 0, A = 500, busy = false, last = 0, pace = 170;

  function place() {
    items.forEach(function (li, i) {
      var d = wrap(i - cur), a = d * STEP * D, c = Math.cos(a), near = (c + 1) / 2, show = Math.max(0, 1 - Math.abs(d) * 2.2);
      btns[i].style.transform = 'translate(-50%, -11px) translate(' + (A * Math.sin(a)).toFixed(1) + 'px,' + (A * Math.cos(FLAT * D) * c).toFixed(1) + 'px) scale(' + (.55 + .45 * near).toFixed(3) + ')';
      btns[i].style.opacity = (.25 + .75 * near).toFixed(2);
      btns[i].style.zIndex = c > 0 ? 3 : 0;
      btns[i].classList.toggle('far', c < (A < 300 ? .5 : .1));
      cards[i].style.opacity = show.toFixed(3);
      cards[i].style.visibility = show ? 'visible' : 'hidden';
      cards[i].style.transform = 'translateX(' + (d * 90).toFixed(1) + 'px) scale(' + (1 - Math.abs(d) * .12).toFixed(3) + ')';
    });
    ring.style.transform = 'translate(-50%, -50%) rotateX(' + FLAT + 'deg) rotateZ(' + (cur * STEP).toFixed(2) + 'deg)';
    var n = (Math.round(cur) % N + N) % N;
    if (n === at) return;
    at = n;
    btns.forEach(function (b, i) { b.classList.toggle('now', i === n); if (i === n) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    xp.classList.toggle('gold', items[n].classList.contains('xp-a'));
  }
  function tick(now) {
    var dt = last ? Math.min(50, now - last) : 16; last = now;
    cur += (goal - cur) * (reduce ? 1 : 1 - Math.exp(-dt / pace));
    if (Math.abs(goal - cur) < .001) cur = goal;
    place();
    if (cur === goal) { busy = false; last = 0; pace = 170; } else requestAnimationFrame(tick);
  }
  function go(n) { goal = n; if (!busy) { busy = true; requestAnimationFrame(tick); } }
  function size() { A = Math.min(540, xp.clientWidth * .455); xp.style.setProperty('--a', A + 'px'); place(); }

  btns.forEach(function (b, i) { b.addEventListener('click', function () { if (!dragged) go(Math.round(goal) + wrap(i - Math.round(goal))); }); });
  xp.addEventListener('keydown', function (e) {
    var d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
    e.preventDefault(); go(Math.round(goal) + d); btns[(goal % N + N) % N].focus({ preventScroll: true });
  });
  var from = null, start = 0, dragged = false;
  xp.addEventListener('pointerdown', function (e) { if (e.button) return; from = e.clientX; start = cur; dragged = false; });
  addEventListener('pointermove', function (e) {
    if (from === null) return;
    if (Math.abs(e.clientX - from) > 6) { dragged = true; xp.classList.add('grab'); }
    if (dragged) pace = 90, go(start - (e.clientX - from) / (A * .6));
  });
  function drop() { if (from === null) return; from = null; xp.classList.remove('grab'); if (dragged) go(Math.round(goal)); }
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  xp.addEventListener('dragstart', function (e) { e.preventDefault(); });

  size(); addEventListener('resize', size);
  var first = +xp.dataset.start;
  if (reduce || !('IntersectionObserver' in window)) { cur = goal = first; place(); return; }
  new IntersectionObserver(function (es, io) { if (es[0].isIntersecting) { io.disconnect(); if (goal === 0) { pace = 420; go(first); } } }, { threshold: .45 }).observe(xp);
})();
