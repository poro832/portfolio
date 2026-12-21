(function () {
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function icon(k) { return '<span class="nd-i">' + (k === 'ai' ? 'AI' : '<img src="img/arch/' + k + '" alt="" width="34" height="34">') + '</span>'; }
  function wire(cls, edge, label) { var e = h('i', cls, label ? '<span>' + label + '</span>' : ''); if (edge) e.dataset.e = edge; return e; }
  document.querySelectorAll('[data-arch]').forEach(function (host) {
    var A = ARCH[host.dataset.arch], nodes = {}, narrow = matchMedia('(max-width: 1000px)'), open = !narrow.matches;
    var map = h('div', 'map'), core = h('aside', 'core');
    function node(n, bed) {
      var el = h('button', 'nd', icon(n.ic) + '<span class="nd-t"><b>' + n.t + '</b><span>' + n.s + '</span></span>');
      el.type = 'button'; el.setAttribute('aria-pressed', 'false');
      el.addEventListener('click', function () { pick(n.id, true); });
      nodes[n.id] = { el: el, d: n, bed: bed.t };
      return el;
    }
    A.beds.forEach(function (b) {
      var low = b.under && b.n[b.n.length - 1], list = low ? b.n.slice(0, -1) : b.n;
      var box = h('div', b.e ? 'ly' : 'free'), row = h('div', 'lane lane-' + list.length);
      if (b.v) map.appendChild(wire('v' + (b.side ? ' side' : ''), b.v));
      if (b.up) map.appendChild(wire('v up', b.up, b.label));
      if (b.fork) {
        var f = h('div', 'fork lane-3');
        b.n.forEach(function (n) { f.appendChild(wire('v', b.fork + ' ' + n.id)); });
        map.appendChild(f);
      }
      if (b.e) box.appendChild(h('h3', '', b.e + (b.x ? '<span>' + b.x + '</span>' : '')));
      list.forEach(function (n, i) {
        if (i) { var d = (b.ar || '')[i - 1], a = list[i - 1]; row.appendChild(d === '>' || d === '<' ? wire('h' + (d === '<' ? ' rev' : ''), a.id + ' ' + n.id, b.up ? '' : b.label) : h('i')); }
        row.appendChild(n ? node(n, b) : h('i'));
      });
      if (low) { row.appendChild(wire('v rise', low.id + ' ' + b.under)); var el = node(low, b); el.classList.add('low'); row.appendChild(el); }
      box.appendChild(row); map.appendChild(box);
    });
    core.setAttribute('aria-live', 'polite');
    host.appendChild(map); host.appendChild(core);

    function pick(id, go) {
      var n = nodes[id].d, off = go && narrow.matches && nodes[id].el.getAttribute('aria-pressed') === 'true';
      Object.keys(nodes).forEach(function (k) { nodes[k].el.setAttribute('aria-pressed', String(k === id && !off)); });
      map.querySelectorAll('[data-e]').forEach(function (e) { e.classList.toggle('lit', !off && e.dataset.e.split(' ').indexOf(id) >= 0); });
      if (off) { core.innerHTML = ''; return; }
      core.innerHTML = '<div class="core-h">' + icon(n.ic) + '<div><span>' + nodes[id].bed + '</span><h3>' + n.t + '</h3></div></div>' +
        '<p class="core-w">' + n.what + '</p><details' + (open ? ' open' : '') + '><summary>이렇게 만든 이유</summary><p>' + n.why + '</p>' +
        (n.drop ? '<h4>고르지 않은 것</h4><dl>' + n.drop.map(function (d) { return '<dt>' + d[0] + '</dt><dd>' + d[1] + '</dd>'; }).join('') + '</dl>' : '') + '</details>';
      core.querySelector('details').addEventListener('toggle', function (e) { open = e.target.open; });
      if (go) {
        var r = nodes[id].el.getBoundingClientRect(), c = core.getBoundingClientRect(), low = c.top > r.top && c.left < r.right ? c.top : innerHeight;
        if (r.top < 90 || r.bottom > low - 20) scrollBy({ top: r.top - Math.min(innerHeight * .4, (90 + low) / 2 - r.height), behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      }
    }
    if (!narrow.matches) pick(A.beds[0].n[0].id);
  });
})();
