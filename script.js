(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce && 'IntersectionObserver' in window) root.classList.add('js');

  // header: stays at the top of the page; once it is out of view the menu becomes a list on the right edge
  var top = document.querySelector('.top');
  function onScroll() { top.classList.toggle('scrolled', window.scrollY > 72); }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  var menu = document.querySelector('.menu');
  var nav = document.getElementById('nav');
  function setMenu(open) { menu.setAttribute('aria-expanded', String(open)); nav.classList.toggle('open', open); }
  menu.addEventListener('click', function () { setMenu(menu.getAttribute('aria-expanded') !== 'true'); });
  nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });
  document.addEventListener('focusin', function (e) { if (nav.classList.contains('open') && !top.contains(e.target)) setMenu(false); });

  // nav marks the section in view
  var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
  if ('IntersectionObserver' in window) {
    var parts = [], seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        en.target.inBand = en.isIntersecting;
      });
      var now = parts.filter(function (s) { return s.inBand; }).pop();
      if (now) links.forEach(function (a) { a.classList.toggle('on', (a.getAttribute('href') === '#' + now.id || a.getAttribute('href') === now.id + '.html')); });
    }, { rootMargin: '-45% 0px -50% 0px' });
    links.forEach(function (a) { var h = a.getAttribute('href'), s = h[0] === '#' ? document.querySelector(h) : document.getElementById(h.replace('.html', '')); if (s) { parts.push(s); seen.observe(s); } });
  }

  // sections rise in as they arrive
  if (root.classList.contains('js')) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    document.querySelectorAll('[data-reveal]').forEach(function (el) { io.observe(el); });
  }

  var typed = document.querySelector('.typed'), words = ['음성 AI', '문서 AI', 'LLM 기반', '검증 가능한'];
  if (typed && !reduce) {
    var w = 0, n = words[0].length, back = false;
    (function tick() {
      if (back && n === 0) { back = false; w = (w + 1) % words.length; n = 1; }
      typed.textContent = words[w].slice(0, n);
      var wait = back ? 85 : 170;
      if (!back && n === words[w].length) { back = true; wait = 3000; }
      n += back ? -1 : 1;
      setTimeout(tick, wait);
    })();
  }

  // home orbit: each logo runs on a tilted circle around the planet. Its depth decides everything
  // the eye reads as 3D: behind the planet it is small, faint and under the disc; in front it is
  // large, bright and over it. The pointer leans the rings a little.
  var orbit = document.querySelector('.orbit');
  var stage = document.querySelector('.orbit-stage');
  var hero = document.querySelector('.hero'), line = document.querySelector('.hero-typed');
  if (orbit && stage) {
    root.classList.add('orbit-on');
    var D = Math.PI / 180;
    var rings = [
      { r: 285, tilt: 72, roll: -9, period: 28, dir: 1, aMin: 0.95, aMax: 1.08, eMax: 0.24, rgb: '77, 141, 255', trailMs: 3300 },
      { r: 395, tilt: 77, roll: 6, period: 44, dir: -1, aMin: 0.88, aMax: 0.97, eMax: 0.19, rgb: '54, 194, 240', trailMs: 4100 }
    ];
    var sats = Array.prototype.slice.call(stage.querySelectorAll('.sat')).map(function (el) {
      return { el: el, ring: rings[+el.dataset.ring], half: el.offsetWidth / 2, fade: 1 };
    });
    // the planet is a small Earth: every project is a continent, drawn on a canvas each frame as
    // the globe turns on a 23.4° axis — land bends at the rim and slips round the back
    var R = 175, SPIN = 24, TILT_Z = -23.4 * D, TILT_X = 12 * D, S = 1.4;
    var canvas = stage.querySelector('.earth');
    var ctx = canvas && canvas.getContext('2d');
    var C = canvas ? canvas.width / 2 : 0;
    var TONES = ['#5fd2ff', '#7fb2ff', '#3fd6c2'];
    function seeded(n) { return function () { n = (n * 9301 + 49297) % 233280; return n / 233280; }; }
    var lands = Array.prototype.slice.call(stage.querySelectorAll('.city')).map(function (el, i) {
      var lon0 = +el.dataset.lon * D, lat0 = +el.dataset.lat * D, size = +el.dataset.size * D;
      var rnd = seeded(i * 7919 + 13), ph = [rnd() * 6.28, rnd() * 6.28, rnd() * 6.28], shape = [];
      for (var k = 0; k < 48; k++) {
        var a = (k / 48) * Math.PI * 2;
        var r = size * (1 + 0.22 * Math.sin(2 * a + ph[0]) + 0.14 * Math.sin(3 * a + ph[1]) + 0.08 * Math.sin(5 * a + ph[2]));
        shape.push([lon0 + r * Math.cos(a) / Math.cos(lat0), lat0 + 0.8 * r * Math.sin(a)]);
      }
      return { el: el, lon: lon0, lat: lat0, shape: shape, tone: TONES[+el.dataset.tone || 0] };
    });
    lands.forEach(function (L) { L.hw = L.el.textContent.trim().length * 4.3 + 12; L.fade = 1; });
    var px = 0, py = 0, tx = 0, ty = 0;
    var orbitRnd = seeded(118);
    rings.forEach(function (ring) {
      var mine = sats.filter(function (o) { return o.ring === ring; });
      mine.forEach(function (o, i) {
        o.aMul = ring.aMin + orbitRnd() * (ring.aMax - ring.aMin);
        o.e = ring.eMax * (0.35 + 0.65 * orbitRnd());
        o.peri = orbitRnd() * Math.PI * 2;
        o.tilt = ring.tilt + (orbitRnd() - 0.5) * 8;
        o.roll = ring.roll + (orbitRnd() - 0.5) * 8;
        o.phase = (i / mine.length) * Math.PI * 2 + (orbitRnd() - 0.5) * 0.25;
      });
    });
    var lean = TILT_X, roll = TILT_Z, aim = 0;
    function view(x, y, z) {
      var y1 = y * Math.cos(lean) - z * Math.sin(lean), z1 = y * Math.sin(lean) + z * Math.cos(lean);
      var yaw = px * 9 * D * (1 - aim);
      var x2 = x * Math.cos(yaw) + z1 * Math.sin(yaw), z2 = -x * Math.sin(yaw) + z1 * Math.cos(yaw);
      return { x: x2 * Math.cos(roll) - y1 * Math.sin(roll), y: x2 * Math.sin(roll) + y1 * Math.cos(roll), z: z2 };
    }
    function onSphere(lon, lat, spin) {
      var l = lon + spin;
      return view(Math.cos(lat) * Math.sin(l), -Math.sin(lat), Math.cos(lat) * Math.cos(l));
    }
    function rim(x, y) { var m = Math.sqrt(x * x + y * y) || 1; return [x / m, y / m]; }
    function outline(L, spin) {
      var pts = L.shape.map(function (p) { return onSphere(p[0], p[1], spin); });
      if (!pts.some(function (q) { return q.z > 0; })) return null;
      var out = [], n = pts.length;
      for (var i = 0; i < n; i++) {
        var a = pts[i], b = pts[(i + 1) % n];
        out.push(a.z >= 0 ? [a.x, a.y] : rim(a.x, a.y));
        if ((a.z >= 0) !== (b.z >= 0)) {
          var t = a.z / (a.z - b.z);
          out.push(rim(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t));
        }
      }
      return out;
    }
    function trace(pts, dx, dy) {
      ctx.beginPath();
      pts.forEach(function (p, i) {
        var x = C + p[0] * C + dx, y = C + p[1] * C + dy;
        if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y);
      });
      ctx.closePath();
    }
    function glow(x, y, r0, r1, stops) {
      var g = ctx.createRadialGradient(x, y, r0, x, y, r1);
      stops.forEach(function (st) { g.addColorStop(st[0], st[1]); });
      ctx.fillStyle = g; ctx.fillRect(0, 0, C * 2, C * 2);
    }
    function drawEarth(spin) {
      if (!ctx) return;
      ctx.clearRect(0, 0, C * 2, C * 2);
      ctx.save();
      ctx.beginPath(); ctx.arc(C, C, C, 0, Math.PI * 2); ctx.clip();
      var sea = ctx.createRadialGradient(C * 0.62, C * 0.5, C * 0.04, C * 0.8, C * 0.75, C * 1.3);
      sea.addColorStop(0, '#3a7cf0'); sea.addColorStop(0.35, '#1d4cba'); sea.addColorStop(0.7, '#0f2c78'); sea.addColorStop(1, '#06123a');
      ctx.fillStyle = sea; ctx.fillRect(0, 0, C * 2, C * 2);
      ctx.lineJoin = 'round';
      lands.forEach(function (L) {
        var pts = outline(L, spin);
        if (!pts) return;
        trace(pts, 0, 0);
        ctx.lineWidth = 14; ctx.strokeStyle = 'rgba(120, 210, 255, .16)'; ctx.stroke();
        trace(pts, C * 0.016, C * 0.022);
        ctx.fillStyle = 'rgba(2, 10, 40, .6)'; ctx.fill();
        trace(pts, 0, 0);
        ctx.fillStyle = L.tone; ctx.fill();
        ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(235, 248, 255, .85)'; ctx.stroke();
      });
      glow(C * 0.6, C * 0.48, C * 0.05, C * 1.5, [[0, 'rgba(3, 8, 30, 0)'], [0.42, 'rgba(3, 8, 30, .06)'], [0.7, 'rgba(3, 8, 30, .55)'], [1, 'rgba(3, 8, 30, .9)']]);
      glow(C * 0.56, C * 0.42, 0, C * 0.6, [[0, 'rgba(255, 255, 255, .34)'], [1, 'rgba(255, 255, 255, 0)']]);
      glow(C * 0.52, C * 0.36, 0, C * 0.18, [[0, 'rgba(255, 255, 255, .3)'], [1, 'rgba(255, 255, 255, 0)']]);
      glow(C, C, C * 0.8, C, [[0, 'rgba(120, 200, 255, 0)'], [1, 'rgba(120, 200, 255, .42)']]);
      ctx.restore();
    }

    var VS = 'attribute vec2 a; uniform vec2 uS; varying vec2 v; void main() { v = a * uS; gl_Position = vec4(a, 0.0, 1.0); }';
    var FS = [
      '#ifdef GL_FRAGMENT_PRECISION_HIGH', 'precision highp float;', '#else', 'precision mediump float;', '#endif',
      'varying vec2 v;',
      'uniform sampler2D uMap, uDecal, uMark, uTile; uniform mat3 uFwd, uInv; uniform vec3 uL; uniform vec4 uB; uniform vec2 uHome; uniform float uPx, uTime, uTop, uFlat, uNear, uInk, uSky;',
      'float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
      'float noise(vec3 x) { vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);',
      '  return mix(mix(mix(hash(i), hash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(hash(i + vec3(0.0, 1.0, 0.0)), hash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),',
      '             mix(mix(hash(i + vec3(0.0, 0.0, 1.0)), hash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(hash(i + vec3(0.0, 1.0, 1.0)), hash(i + vec3(1.0)), f.x), f.y), f.z); }',
      'float fbm(vec3 p) { float s = 0.0; float a = 0.5; for (int i = 0; i < 4; i++) { s += a * noise(p); p = p * 2.07 + 1.3; a *= 0.5; } return s; }',
      'float fbm3(vec3 p) { float s = 0.0; float a = 0.5; for (int i = 0; i < 3; i++) { s += a * noise(p); p = p * 2.07 + 1.3; a *= 0.5; } return s * 1.14; }',
      'vec3 ground(vec2 g) { vec2 uv = vec2(fract(g.x / 360.0 + 0.1527778), (85.0 - g.y) / 160.0);',
      '  vec3 c = mix(vec3(0.016, 0.05, 0.14), texture2D(uMap, uv).rgb, smoothstep(-74.0, -56.0, g.y) * (1.0 - smoothstep(75.0, 84.0, g.y)));',
      '  vec2 t = vec2((g.x - uB.x) * uB.z, (uB.y - g.y) * uB.w); vec2 e = smoothstep(vec2(0.0), vec2(0.06), t) * smoothstep(vec2(0.0), vec2(0.06), 1.0 - t);',
      '  return mix(c, texture2D(uTile, t).rgb, e.x * e.y * uNear); }',
      'vec3 spinY(vec3 p, float a) { float c = cos(a); float s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }',
      'float clouds(vec3 w) { vec3 q = spinY(w, uTime * 0.012) * vec3(1.0, 2.6, 1.0); float c = fbm(q * 2.4 + vec3(0.0, 0.0, uTime * 0.004)); float d = fbm3(q * 7.0);',
      '  return smoothstep(0.55, 0.72, c + (d - 0.45) * 0.45) * 0.42; }',
      'void main() {',
      '  vec2 p = vec2(v.x, -v.y); float r = length(p); vec3 L = normalize(uL); vec3 sky = vec3(0.36, 0.66, 1.0);',
      '  float side = 0.3 + 0.7 * smoothstep(-0.7, 0.8, dot(p / max(r, 0.0001), normalize(L.xy)));',
      '  float halo = exp(-max(r - 1.0, 0.0) * 10.0) * side * 0.42;',
      '  vec4 outside = vec4(sky * halo, halo);',
      '  if (r >= 1.0) { gl_FragColor = outside; return; }',
      '  vec3 n = vec3(p, sqrt(max(1.0 - r * r, 0.0)));',
      '  vec3 w = uInv * n; vec2 geo = vec2(atan(w.x, w.z), asin(clamp(-w.y, -1.0, 1.0))) * 57.2957795; geo = mix(geo, uHome + vec2(p.x, -p.y) * 57.2957795, uFlat); vec3 surf = ground(geo); float land = smoothstep(0.0, 0.07, surf.g - surf.b * 0.75);',
      '  float ndl = dot(n, L); float day = smoothstep(-0.3, 0.4, ndl);',
      '  vec4 dc = vec4(0.0); vec4 mk = vec4(0.0); float ta = 0.0; float tdif = 0.0; float mdif = 0.0; vec2 mp = p * 175.0 + vec2(0.0, 12.0);',
      '  if (uInk > 0.0) {',
      '  vec3 dq = vec3(n.x, 0.927 * n.y - 0.375 * n.z, 0.375 * n.y + 0.927 * n.z);',
      '  vec2 duv = vec2(0.5 + atan(dq.x, dq.z) / 2.4, 0.5 - asin(clamp(-dq.y, -1.0, 1.0)) / 2.4);',
      '  dc = texture2D(uDecal, duv) * uInk;',
      '  float ex = texture2D(uDecal, duv + vec2(0.0016, 0.0)).a - texture2D(uDecal, duv - vec2(0.0016, 0.0)).a;',
      '  float ey = texture2D(uDecal, duv + vec2(0.0, 0.0016)).a - texture2D(uDecal, duv - vec2(0.0, 0.0016)).a;',
      '  tdif = max(dot(normalize(n + vec3(-ex, -ey, 0.0) * 0.7), L), 0.0);',
      '  float th = asin(clamp(mp.x / 110.0, -1.0, 1.0));',
      '  for (int i = 0; i < 4; i++) { float q = 260.0 + 110.0 * (1.0 - cos(th)); float g = 28600.0 * sin(th) / q;',
      '    float gd = 28600.0 * (cos(th) * q - 110.0 * sin(th) * sin(th)) / (q * q); th = clamp(th - (g - mp.x) / max(gd, 0.05), -1.55, 1.55); }',
      '  float ms = 260.0 / (260.0 + 110.0 * (1.0 - cos(th)));',
      '  vec2 muv = vec2(0.5 + 110.0 * th / 220.0, 0.5 + mp.y / ms / 157.0);',
      '  mk = texture2D(uMark, muv) * uInk;',
      '  float mx = texture2D(uMark, muv + vec2(0.002, 0.0)).a - texture2D(uMark, muv - vec2(0.002, 0.0)).a;',
      '  float my = texture2D(uMark, muv + vec2(0.0, 0.003)).a - texture2D(uMark, muv - vec2(0.0, 0.003)).a;',
      '  mdif = max(dot(normalize(n + vec3(-mx, -my, 0.0) * 1.15), L), 0.0);',
      '  ta = mk.a + dc.a * (1.0 - mk.a); }',
      '  float cl = 0.0; float shade = 0.0; if (uSky > 0.0) { cl = clouds(w) * (1.0 - 0.45 * ta) * uSky; shade = clouds(normalize(w + (uInv * L) * 0.02)) * uSky; }',
      '  vec3 col = surf * (0.16 + 1.25 * smoothstep(-0.25, 0.75, ndl)) * (1.0 - 0.25 * shade * day) * (1.0 - 0.6 * uInk * exp(-mp.x * mp.x / 7600.0 - mp.y * mp.y / 1500.0));',
      '  col = col * (1.0 - ta) + dc.rgb * (1.0 - mk.a) * (0.5 + 0.62 * tdif * mix(0.55, 1.0, day)) + mk.rgb * (0.5 + 0.62 * mdif * mix(0.55, 1.0, day));',
      '  float nh = max(dot(n, normalize(L + vec3(0.0, 0.0, 1.0))), 0.0);',
      '  col += vec3(0.8, 0.92, 1.0) * (pow(nh, 70.0) * 0.4 + pow(nh, 10.0) * 0.12) * (1.0 - land) * day * (1.0 - cl) * (1.0 - ta);',
      '  col += vec3(0.02, 0.05, 0.16) * (1.0 - day);',
      '  col = mix(col, vec3(0.82, 0.93, 1.0) * (0.1 + 1.15 * max(ndl, 0.0) * day) + vec3(0.03, 0.06, 0.16), cl);',
      '  vec3 atm = mix(vec3(0.62, 0.5, 1.0), sky, smoothstep(-0.05, 0.35, ndl));',
      '  col = mix(col, atm * (0.25 + 0.85 * day), pow(1.0 - n.z, 2.6) * 0.5);',
      '  float lq = length(geo - vec2(79.78, 22.82)) / 17.03; float dark = lq < 0.5 ? mix(0.2, 0.56, lq * 2.0) : mix(0.56, 0.8, min(lq * 2.0 - 1.0, 1.0));',
      '  col = mix(col, mix(surf, vec3(0.0196, 0.0275, 0.051), dark), uFlat);',
      '  float edge = abs(v.y) / uTop; float veil = mix(1.0, clamp((1.0 - edge) / 0.44, 0.0, 1.0), uFlat);',
      '  gl_FragColor = mix(outside, vec4(col, 1.0), 1.0 - smoothstep(1.0 - uPx * 1.5, 1.0, r)) * veil;',
      '}'
    ].join('\n');
    var gl = null, glU = {}, glCanvas = stage.querySelector('.earth-gl');
    var glStyled = glCanvas && getComputedStyle(glCanvas).position === 'absolute';
    try { gl = glStyled ? glCanvas.getContext('webgl', { premultipliedAlpha: true, antialias: false }) : null; } catch (e) { gl = null; }
    if (gl) {
      var mk = function (type, src) { var sh = gl.createShader(type); gl.shaderSource(sh, src); gl.compileShader(sh); return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null; };
      var vsh = mk(gl.VERTEX_SHADER, VS), fsh = mk(gl.FRAGMENT_SHADER, FS), prog = gl.createProgram();
      if (vsh && fsh) { gl.attachShader(prog, vsh); gl.attachShader(prog, fsh); gl.linkProgram(prog); }
      if (!vsh || !fsh || !gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        gl = null;
      } else {
        gl.useProgram(prog);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
        var aLoc = gl.getAttribLocation(prog, 'a');
        gl.enableVertexAttribArray(aLoc); gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([8, 24, 58, 255]));
        var globeMap = new Image();
        globeMap.onload = function () { gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, globeMap); frame(lastT); };
        globeMap.src = 'img/map/world-m.webp';
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        ['Fwd', 'Inv', 'Px', 'L', 'S', 'Time', 'Map', 'Decal', 'Mark', 'Tile', 'B', 'Top', 'Home', 'Flat', 'Near', 'Ink', 'Sky'].forEach(function (n) { glU[n] = gl.getUniformLocation(prog, 'u' + n); });
        gl.uniform3f(glU.L, -0.5, -0.42, 0.76);
        gl.uniform1i(glU.Map, 0);
        gl.uniform1i(glU.Decal, 1);
        gl.uniform1i(glU.Mark, 2);
        gl.uniform1i(glU.Tile, 3);
        [gl.TEXTURE1, gl.TEXTURE2, gl.TEXTURE3].forEach(function (unit) {
          gl.activeTexture(unit);
          gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        });
        gl.activeTexture(gl.TEXTURE0);
        stage.querySelector('.planet').classList.add('gl');
      }
    }
    function decalMap() {
      var W = 1024, H = 1024, K = W / 2.4, c = document.createElement('canvas');
      c.width = W; c.height = H;
      var g = c.getContext('2d'), head = getComputedStyle(document.documentElement).getPropertyValue('--head').trim() || 'sans-serif';
      function row(phi) { return H / 2 - phi * K; }
      g.textBaseline = 'alphabetic';
      var sub = 'AI SERVICE DEVELOPER', fs = 33, gap = fs * 0.2, y = row(-0.16);
      g.font = '700 ' + fs + 'px ' + head; g.textAlign = 'left';
      var widths = sub.split('').map(function (ch) { return ch === ' ' ? fs * 0.3 : g.measureText(ch).width; });
      var total = widths.reduce(function (a, b) { return a + b + gap; }, -gap), x = W / 2 - total / 2;
      sub.split('').forEach(function (ch, i) {
        if (ch !== ' ') {
          g.fillStyle = 'rgba(6, 18, 60, .7)'; g.fillText(ch, x + 2, y + 3);
          g.fillStyle = '#e2edff'; g.fillText(ch, x, y);
        }
        x += widths[i] + gap;
      });
      return c;
    }
    function markMap() {
      var W = 1024, H = 730, K = W / 220, c = document.createElement('canvas');
      c.width = W; c.height = H;
      var g = c.getContext('2d'), face = getComputedStyle(document.documentElement).getPropertyValue('--font').trim() || 'sans-serif', name = document.querySelector('.orb-mark').textContent;
      var size = 66 * K, base = H / 2 + size * 0.35;
      g.font = '800 ' + size + 'px ' + face; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
      g.fillStyle = 'rgba(4, 12, 40, .45)'; g.fillText(name, W / 2 + 3 * K, base + 5 * K);
      for (var depth = 7; depth >= 1; depth--) { g.fillStyle = 'rgb(' + (54 - depth * 3) + ', ' + (84 - depth * 4) + ', ' + (158 - depth * 6) + ')'; g.fillText(name, W / 2 + depth * 0.32 * K, base + depth * 0.5 * K); }
      var grad = g.createLinearGradient(W / 2 - 72 * K, base - size * 0.75, W / 2 + 72 * K, base);
      grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.4, '#e3edff'); grad.addColorStop(0.75, '#a9c4f2'); grad.addColorStop(1, '#7d9bd8');
      g.fillStyle = grad; g.fillText(name, W / 2, base);
      return c;
    }
    function drawDecal() {
      if (!gl) return;
      gl.activeTexture(gl.TEXTURE1);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, decalMap());
      gl.activeTexture(gl.TEXTURE2);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, markMap());
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.activeTexture(gl.TEXTURE0);
      stage.querySelector('.planet').classList.add('decal');
      frame(lastT);
    }
    function drawGL(spin, sec) {
      var c1 = view(Math.cos(spin), 0, -Math.sin(spin)), c2 = view(0, 1, 0), c3 = view(Math.sin(spin), 0, Math.cos(spin));
      gl.uniformMatrix3fv(glU.Fwd, false, [c1.x, c1.y, c1.z, c2.x, c2.y, c2.z, c3.x, c3.y, c3.z]);
      gl.uniformMatrix3fv(glU.Inv, false, [c1.x, c2.x, c3.x, c1.y, c2.y, c3.y, c1.z, c2.z, c3.z]);
      var full = dive > 0, u = R * K * zoom, sx = full ? W / 2 / u : S, sy = full ? H / 2 / u : S, flat = smooth(0.72, 1, fall);
      gl.uniform2f(glU.S, sx, sy);
      gl.uniform1f(glU.Top, sy);
      gl.uniform1f(glU.Px, 2 * sx / glCanvas.width);
      gl.uniform2f(glU.Home, land.lon, land.lat);
      gl.uniform1f(glU.Flat, flat);
      gl.uniform1f(glU.Near, tile ? smooth(0.12, 0.5, fall) * Math.min(1, (performance.now() - tile) / 400) : 0);
      gl.uniform1f(glU.Ink, 1 - smooth(0.04, 0.3, dive));
      gl.uniform1f(glU.Sky, 1 - smooth(0.3, 0.75, fall));
      gl.uniform1f(glU.Time, sec);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    function smooth(e0, e1, v) { var u = Math.max(0, Math.min(1, (v - e0) / (e1 - e0))); return u * u * (3 - 2 * u); }

    function orbitPos(o, t) {
      var a = o.ring.r * o.aMul, e = Math.min(o.e, Math.max(0, 1 - 205 / a));
      var M = o.phase - o.peri + o.ring.dir * (t / 1000) * (Math.PI * 2 / o.ring.period), E = M;
      for (var i = 0; i < 4; i++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
      var ox = a * (Math.cos(E) - e), oy = a * Math.sqrt(1 - e * e) * Math.sin(E);
      var x = ox * Math.cos(o.peri) - oy * Math.sin(o.peri), y = ox * Math.sin(o.peri) + oy * Math.cos(o.peri);
      var tilt = (o.tilt - py * 3) * D;
      var y1 = y * Math.cos(tilt), z = y * Math.sin(tilt);
      var yaw = px * 9 * D;
      var x1 = x * Math.cos(yaw) + z * Math.sin(yaw);
      z = -x * Math.sin(yaw) + z * Math.cos(yaw);
      var roll = o.roll * D;
      var X = x1 * Math.cos(roll) - y1 * Math.sin(roll);
      var Y = x1 * Math.sin(roll) + y1 * Math.cos(roll);
      var d = Math.max(-1, Math.min(1, z / a));
      var spread = 1 + (d > 0 ? 0.4 : 0.1) * d;
      return { x: X * spread, y: Y * spread, d: d };
    }

    var TW = 960, TH = 520;
    var trails = Array.prototype.slice.call(stage.querySelectorAll('.trail')).map(function (c) { return c.getContext('2d'); });
    function drawTrails(t) {
      trails.forEach(function (g) {
        g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, g.canvas.width, g.canvas.height); g.restore();
        g.globalCompositeOperation = 'lighter'; g.lineCap = 'butt';
      });
      sats.forEach(function (s) {
        var ring = s.ring, n = 24, prev = orbitPos(s, t), near0 = (prev.d + 1) / 2;
        var g0 = trails[prev.d < 0 ? 0 : 1], ar = 32 * (0.48 + 0.66 * near0);
        var aura = g0.createRadialGradient(prev.x, prev.y, 0, prev.x, prev.y, ar);
        aura.addColorStop(0, 'rgba(' + ring.rgb + ',' + (0.16 * (0.35 + 0.65 * near0)).toFixed(3) + ')');
        aura.addColorStop(1, 'rgba(' + ring.rgb + ',0)');
        g0.fillStyle = aura; g0.beginPath(); g0.arc(prev.x, prev.y, ar, 0, Math.PI * 2); g0.fill();
        for (var j = 1; j <= n; j++) {
          var q = orbitPos(s, t - ring.trailMs * j / n);
          var f = 1 - (j - 0.5) / n, dm = (prev.d + q.d) / 2, near = (dm + 1) / 2;
          var g = trails[dm < 0 ? 0 : 1];
          var al = f * f * (0.3 + 0.7 * near), w = (1.5 + 9 * f) * (0.55 + 0.6 * near);
          g.beginPath(); g.moveTo(prev.x, prev.y); g.lineTo(q.x, q.y);
          g.strokeStyle = 'rgba(' + ring.rgb + ',' + (al * 0.1).toFixed(3) + ')'; g.lineWidth = w * 1.8; g.stroke();
          g.strokeStyle = 'rgba(' + ring.rgb + ',' + (al * 0.75).toFixed(3) + ')'; g.lineWidth = w * 0.4; g.stroke();
          prev = q;
        }
      });
    }

    var sky = document.querySelector('.stars'), sg = sky && sky.getContext('2d');
    var stars = [], meteor = null, skyDpr = 1, skyW = 0, skyH = 0, skyCx = 0, skyCy = 0;
    var TINTS = ['219, 232, 255', '219, 232, 255', '190, 228, 255', '159, 230, 255', '201, 184, 255'];
    function buildSky() {
      if (!sg) return;
      var hr = orbit.getBoundingClientRect(), orr = stage.getBoundingClientRect();
      skyW = hr.width; skyH = hr.height;
      skyCx = orr.left + orr.width / 2 - hr.left; skyCy = orr.top + orr.height / 2 - hr.top;
      skyDpr = Math.min(1.5, window.devicePixelRatio || 1);
      sky.width = Math.round(skyW * skyDpr); sky.height = Math.round(skyH * skyDpr);
      var rnd = seeded(777), want = Math.round(skyW * skyH / 1800);
      stars = [];
      for (var tries = 0; stars.length < want && tries < want * 12; tries++) {
        var x = rnd() * skyW, y = rnd() * skyH;
        var keep = 0.18 + 0.82 * Math.exp(-Math.sqrt((x - skyCx) * (x - skyCx) + (y - skyCy) * (y - skyCy)) / 420);
        if (rnd() > keep) continue;
        var big = rnd() < 0.035;
        stars.push({ x: x, y: y, r: big ? 1.3 + rnd() * 0.6 : 0.35 + rnd() * rnd() * 1.05, a: (0.3 + rnd() * 0.7) * Math.min(1, (skyH - y) / 240),
          tw: 0.6 + rnd() * 1.8, ph: rnd() * 6.28, z: 0.2 + rnd() * 0.8, c: TINTS[Math.floor(rnd() * TINTS.length)], big: big });
      }
    }
    function drawSky(t) {
      if (!sg) return;
      var sec = t / 1000;
      sg.setTransform(skyDpr, 0, 0, skyDpr, 0, 0);
      sg.clearRect(0, 0, skyW, skyH);
      stars.forEach(function (st) {
        var x = st.x - px * 14 * st.z, y = st.y - py * 10 * st.z;
        var a = st.a * (0.55 + 0.45 * Math.sin(sec * st.tw + st.ph));
        sg.fillStyle = 'rgba(' + st.c + ',' + a.toFixed(3) + ')';
        sg.beginPath(); sg.arc(x, y, st.r, 0, 6.2832); sg.fill();
        if (st.big) {
          var len = st.r * 7 * (0.7 + 0.3 * Math.sin(sec * st.tw * 0.7 + st.ph));
          sg.strokeStyle = 'rgba(' + st.c + ',' + (a * 0.5).toFixed(3) + ')'; sg.lineWidth = 0.7;
          sg.beginPath(); sg.moveTo(x - len, y); sg.lineTo(x + len, y); sg.moveTo(x, y - len); sg.lineTo(x, y + len); sg.stroke();
        }
      });
      if (!meteor && !reduce && Math.random() < 0.0015) meteor = { x: skyCx + 120 + Math.random() * 380, y: skyCy - 320 + Math.random() * 120, born: sec };
      if (meteor) {
        var age = sec - meteor.born;
        if (age < 0 || age > 0.9) { meteor = null; return; }
        var hx = meteor.x - 492 * age, hy = meteor.y + 342 * age, fade = Math.sin(Math.PI * age / 0.9);
        var g = sg.createLinearGradient(hx, hy, hx + 107, hy - 74);
        g.addColorStop(0, 'rgba(220, 238, 255,' + (0.85 * fade).toFixed(3) + ')'); g.addColorStop(1, 'rgba(220, 238, 255, 0)');
        sg.strokeStyle = g; sg.lineWidth = 1.4; sg.lineCap = 'round';
        sg.beginPath(); sg.moveTo(hx, hy); sg.lineTo(hx + 107, hy - 74); sg.stroke();
      }
    }

    var markBox = { x0: -70, x1: 70, y0: -44, y1: 20 };
    function measureMark() {
      var mk = document.querySelector('.orb-mark'), pl = stage.querySelector('.planet');
      if (!mk || !pl) return;
      var a = mk.getBoundingClientRect(), b = pl.getBoundingClientRect(), u = b.width / (2 * R), cx = b.left + b.width / 2, cy = b.top + b.height / 2;
      if (!u) return;
      markBox = { x0: (a.left - cx) / u, x1: (a.right - cx) / u, y0: (a.top - cy) / u, y1: (a.bottom - cy) / u };
    }
    function overText(x, y, hw) {
      for (var i = -2; i <= 2; i++) {
        for (var j = -1; j <= 1; j++) {
          var sx = x + hw * i / 2, sy = y + 12 * j, ex = sx / 150, ey = (sy - 29.5) / 62, rho = Math.sqrt(ex * ex + ey * ey);
          if (sy > 24 && Math.abs(sx) < 132 && rho > 0.68 && rho < 1.16) return true;
          if (sx > markBox.x0 - 8 && sx < markBox.x1 + 8 && sy > markBox.y0 - 8 && sy < markBox.y1 + 8) return true;
        }
      }
      return false;
    }

    var W = 0, H = 0, K = 1, dive = 0, fall = 0, zoom = 1, span = 0, tile = 0, tileAsked = false, landed = false, landedAt = 0, wide = null;
    var land = { lon: 0, lat: 0, r: R }, about = document.querySelector('.abt'), terra = about && about.querySelector('.terra');
    var diving = !!(gl && terra && !reduce);
    if (diving) {
      root.classList.add('dive');
      about.querySelectorAll('[data-reveal]').forEach(function (el) { io.unobserve(el); });
    }
    function askTile() {
      if (tileAsked || !gl) return; tileAsked = true;
      var big = innerWidth > 860 && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096, b = big ? [35.176, 85, 168.594, -9.043] : [45.7229, 37.0997, 107.2462, 10.7326], im = new Image();
      im.onload = function () {
        im.decode().then(function () {
          gl.activeTexture(gl.TEXTURE3); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); gl.activeTexture(gl.TEXTURE0);
          gl.uniform4f(glU.B, b[0], b[1], 1 / (b[2] - b[0]), 1 / (b[1] - b[3])); tile = performance.now();
        });
      };
      im.src = 'img/map/' + (big ? 'littleboss' : 'shore') + '.webp';
    }
    function aimAt() {
      var m = terra.getScreenCTM(), b = about.getBoundingClientRect(), s = m.a * 36.4089;
      land = { lon: 45.7229 + (W / 2 - (m.e - b.left)) / s, lat: 37.0997 - (H / 2 - (m.f - b.top)) / s, r: s * 57.2957795 };
    }
    function sizeGL(full) {
      wide = full;
      var dpr = Math.min(1.5, window.devicePixelRatio || 1), st = glCanvas.style;
      if (full) {
        dpr = Math.min(dpr, Math.sqrt(3e6 / (W * H))) * glQ;
        glCanvas.width = Math.round(W * dpr); glCanvas.height = Math.round(H * dpr);
        st.width = W + 'px'; st.height = H + 'px'; st.left = R - W / 2 + 'px'; st.top = R - H / 2 + 'px';
      } else {
        glCanvas.width = glCanvas.height = Math.round(2 * R * S * dpr * K * glQ);
        st.width = st.height = st.left = st.top = st.transform = '';
      }
      gl.viewport(0, 0, glCanvas.width, glCanvas.height);
    }
    function setDive() {
      if (!diving) return;
      dive = Math.max(0, Math.min(1, window.scrollY / span)); if (dive > 0.995) dive = 1;
      if (dive > 0) askTile();
      var u = Math.min(1, dive / 0.94);
      fall = u * u * u * (u * (u * 6 - 15) + 10);
      aim = smooth(0, 0.55, dive); lean = TILT_X + (-land.lat * D - TILT_X) * aim; roll = TILT_Z * (1 - aim);
      zoom = Math.pow(land.r / (R * K), fall);
      if (wide !== dive > 0) sizeGL(dive > 0);
      stage.style.transform = dive ? 'scale(' + (K * zoom).toFixed(5) + ')' : '';
      if (dive) glCanvas.style.transform = 'scale(' + 1 / (K * zoom) + ')';
      if (landed !== (dive === 1)) { landed = dive === 1; landedAt = performance.now(); root.classList.toggle('landed', landed); }
      var show = dive > 0.84 ? true : dive < 0.74 ? false : null;
      if (show !== null) about.querySelectorAll('[data-reveal]').forEach(function (el) { el.classList.toggle('in', show); });
    }

    var lastT = 0, spinAt = 0, spinT = 0;
    function turn(t) {
      var dt = Math.max(0, Math.min(100, t - spinT)); spinT = t;
      if (!dive) spinAt += dt / 1000 * (Math.PI * 2 / SPIN);
      var to = -land.lon * D - spinAt;
      return spinAt + (to - Math.PI * 2 * Math.round(to / (Math.PI * 2))) * aim;
    }
    function frame(t) {
      var ease = 1 - Math.exp(-Math.max(0, Math.min(1000, t - lastT)) / 90);
      lastT = t;
      px += (tx - px) * 0.06; py += (ty - py) * 0.06;
      setDive();
      var out = 1 - smooth(0.02, 0.34, dive);
      if (fall < 0.8) drawSky(t);
      sats.forEach(function (s) {
        var q = orbitPos(s, t);
        var k = (q.d + 1) / 2;
        var scale = 0.48 + 0.74 * k;
        s.el.style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px) scale(' + scale.toFixed(3) + ')';
        s.el.style.setProperty('--lift', Math.max(0, q.d).toFixed(2));
        s.el.style.zIndex = q.d < 0 ? -1 - Math.round(-q.d * 9) : 5 + Math.round(q.d * 10);
        s.d = q.d; s.x = q.x; s.y = q.y; s.sc = scale; s.k = k;
      });
      sats.forEach(function (s) {
        var hid = sats.some(function (o) {
          if (o.d <= s.d) return false;
          var dx = o.x - s.x, dy = o.y - s.y, r = 0.85 * (o.half * o.sc + s.half * s.sc);
          return dx * dx + dy * dy < r * r;
        });
        s.fade += ((hid ? 0.15 : 1) - s.fade) * (t ? ease : 1);
        s.el.style.opacity = ((0.3 + 0.7 * s.k) * s.fade * out).toFixed(3);
        s.el.style.visibility = out ? '' : 'hidden';
      });
      trails.forEach(function (g) { g.canvas.style.opacity = out; });
      line.style.opacity = out;
      if (out) drawTrails(t);
      var spin = turn(t);
      if (gl) drawGL(spin, t / 1000); else drawEarth(spin);
      lands.forEach(function (L) {
        var q = onSphere(L.lon, L.lat, spin);
        var x = q.x * R, y = q.y * R;
        L.fade += ((overText(x, y, L.hw) ? 0 : 1) - L.fade) * (t ? ease : 1);
        var seen = smooth(0.2, 0.55, q.z) * L.fade * out;
        L.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
        L.el.style.opacity = seen.toFixed(3);
        L.el.style.visibility = seen > 0.01 ? 'visible' : 'hidden';
      });
    }

    var glQ = 1;
    function fit() {
      var w = orbit.clientWidth, h = orbit.clientHeight, narrow = w < 560;
      rings[0].r = narrow ? 210 : 285;
      rings[1].r = narrow ? 268 : 395;
      var k = Math.max(0.38, Math.min(1.5, w / (narrow ? 590 : 980), (h / 2 - 100) / 245));
      hero.style.setProperty('--k', k.toFixed(3));
      W = w; H = h; K = k; span = Math.max(1, hero.offsetHeight - h);
      if (diving) aimAt();
      var dpr = Math.min(2, window.devicePixelRatio || 1) * k;
      trails.forEach(function (g) {
        g.canvas.width = Math.round(TW * dpr); g.canvas.height = Math.round(TH * dpr);
        g.setTransform(dpr, 0, 0, dpr, TW / 2 * dpr, TH / 2 * dpr);
      });
      if (gl) sizeGL(wide === true);
      buildSky();
      measureMark();
      frame(lastT);
    }
    fit();
    var decalFinal = false;
    function headReady() {
      var ok = !document.fonts, kr = false;
      if (document.fonts) document.fonts.forEach(function (f) { if (/Space Grotesk/.test(f.family) && String(f.weight) === '700' && f.status === 'loaded') ok = true; if (/Pretendard/.test(f.family)) kr = true; });
      return ok && (!document.fonts || kr && document.fonts.check('800 40px "Pretendard Variable"', '이동찬'));
    }
    function paintDecal() { if (decalFinal) return; decalFinal = headReady(); drawDecal(); }
    if (gl) {
      if (headReady()) paintDecal(); else setTimeout(paintDecal, 3000);
      if (document.fonts) document.fonts.addEventListener('loadingdone', function () { if (headReady()) paintDecal(); });
    }
    window.addEventListener('resize', fit);
    window.addEventListener('load', fit);
    if (diving) window.addEventListener('load', function () { setTimeout(askTile, 1500); });

    if (!reduce) {
      var running = false, prevT = 0, slow = 0;
      var loop = function (t) {
        if (!running) return;
        var dt = t - prevT; prevT = t;
        if (gl && glQ > 0.5 && dt > 0 && dt < 250) {
          slow = dt > 38 ? slow + 1 : Math.max(0, slow - 1);
          if (slow > 45) { glQ -= 0.25; slow = 0; fit(); }
        }
        if (!(landed && window.scrollY > span * 0.995 && t - landedAt > 900)) frame(t);
        requestAnimationFrame(loop);
      };
      new IntersectionObserver(function (entries) {
        var on = entries[0].isIntersecting;
        if (on && !running) { running = true; requestAnimationFrame(loop); }
        else if (!on) running = false;
      }).observe(orbit);
      if (window.matchMedia('(hover: hover)').matches) {
        hero.addEventListener('pointermove', function (e) {
          var r = orbit.getBoundingClientRect();
          tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 2)));
          ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 2)));
        });
        hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; });
      }
    }
  }

  var subArc = document.querySelector('.orb-sub');
  function bendText() {
    var tp = subArc && subArc.querySelector('textPath');
    if (!tp || !tp.getComputedTextLength) return;
    var NS = 'http://www.w3.org/2000/svg', src = tp.parentNode, path = subArc.querySelector(tp.getAttribute('href'));
    var cs = getComputedStyle(src), fs = parseFloat(cs.fontSize), ls = parseFloat(cs.letterSpacing) || 0;
    var chars = tp.textContent.split('');
    var probe = document.createElementNS(NS, 'text');
    probe.style.letterSpacing = '0';
    subArc.appendChild(probe);
    var adv = chars.map(function (ch) {
      if (ch === ' ') return fs * 0.3 + ls;
      probe.textContent = ch;
      return probe.getComputedTextLength() + ls;
    });
    subArc.removeChild(probe);
    var total = path.getTotalLength(), sc = adv.map(function () { return 1; }), centers = [];
    function lay() {
      var width = 0;
      adv.forEach(function (a, i) { width += a * sc[i]; });
      var pos = total / 2 - (width - ls * sc[sc.length - 1]) / 2;
      centers = adv.map(function (a, i) { var c = pos + (a - ls) * sc[i] / 2; pos += a * sc[i]; return c; });
    }
    for (var it = 0; it < 4; it++) {
      lay();
      sc = centers.map(function (c) {
        var x = (path.getPointAtLength(Math.max(0, Math.min(total, c))).x - 175) / 165;
        return 1.08 * Math.sqrt(Math.max(0.3, 1 - x * x));
      });
    }
    lay();
    var g = subArc.querySelector('.bent');
    if (!g) { g = document.createElementNS(NS, 'g'); g.setAttribute('class', 'bent'); subArc.appendChild(g); }
    g.textContent = '';
    chars.forEach(function (ch, i) {
      if (ch === ' ') return;
      var c = Math.max(0.5, Math.min(total - 0.5, centers[i]));
      var p = path.getPointAtLength(c), a = path.getPointAtLength(c - 0.5), b = path.getPointAtLength(c + 0.5);
      var t = document.createElementNS(NS, 'text');
      t.textContent = ch;
      t.setAttribute('text-anchor', 'middle');
      t.style.letterSpacing = '0';
      t.setAttribute('transform', 'translate(' + p.x.toFixed(2) + ' ' + p.y.toFixed(2) + ') rotate(' + (Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI).toFixed(2) + ') scale(' + sc[i].toFixed(3) + ')');
      g.appendChild(t);
    });
    src.style.display = 'none';
  }
  bendText();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(bendText);
  if (document.fonts) document.fonts.addEventListener('loadingdone', bendText);

  document.querySelectorAll('.c-copy').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var text = btn.dataset.copy, label = btn.textContent;
      var done = function (ok) { btn.textContent = ok ? '복사됨' : '복사 실패'; setTimeout(function () { btn.textContent = label; }, 1600); };
      if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); }); return; }
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
      document.body.removeChild(ta);
      done(ok);
    });
  });

  // deep dive: tabs, arrow keys move between them
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.dd-tabs [role="tab"]'));
  function select(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { select(t); });
    t.addEventListener('keydown', function (e) {
      var k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!k) return;
      var next = tabs[(i + k + tabs.length) % tabs.length];
      select(next); next.focus(); e.preventDefault();
    });
  });
  // "자세히" on a project card opens its tab
  document.querySelectorAll('[data-tab]').forEach(function (a) {
    a.addEventListener('click', function () { var t = document.getElementById('tab-' + a.dataset.tab); if (t) select(t); });
  });

  // demo windows light up their steps in order while on screen
  document.querySelectorAll('.win[data-cycle]').forEach(function (win) {
    var steps = win.querySelectorAll('.step');
    if (reduce || !steps.length || !('IntersectionObserver' in window)) return;
    win.classList.add('cycling');
    var i = 0, timer = null;
    function tick() {
      if (i < steps.length) { steps[i].classList.add('on'); i++; timer = setTimeout(tick, 650); }
      else { timer = setTimeout(function () { steps.forEach(function (s) { s.classList.remove('on'); }); i = 0; tick(); }, 3000); }
    }
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting && !timer) tick();
        else if (!en.isIntersecting) { clearTimeout(timer); timer = null; }
      });
    }, { threshold: 0.2 }).observe(win);
  });

  // LittleBoss: the same three tries as backend/utils/ai.py _parse_response
  var body = '{\n  "document_type": "장학금 공지",\n  "summary": "2학기 교내 장학금 신청 안내",\n  "deadlines": [\n    {"date": "2026-09-12", "urgency": "high"}\n  ]\n}';
  var cases = {
    ok: body,
    fence: '```json\n' + body + '\n```',
    prose: '분석 결과입니다.\n' + body + '\n더 궁금한 점이 있으면 말씀해 주세요.',
    broken: '{\n  "document_type": "장학금 공지",\n  "deadlines": [\n    {"date": "2026-09-12"}'
  };
  var fallback = { document_type: '알 수 없음', summary: '분석 실패 - 다시 시도해주세요', deadlines: [] };
  function parse(raw) {
    var tries = [];
    var cleaned = raw.replace(/```json\s*|\s*```/g, '').trim();
    try { var a = JSON.parse(cleaned); tries.push('ok'); return { data: a, tries: tries }; } catch (e) { tries.push('fail'); }
    var s = cleaned.indexOf('{'), e2 = cleaned.lastIndexOf('}');
    if (s !== -1 && e2 !== -1 && e2 > s) {
      try { var b = JSON.parse(cleaned.slice(s, e2 + 1)); tries.push('ok'); return { data: b, tries: tries }; } catch (e) { tries.push('fail'); }
    } else {
      tries.push('fail');
    }
    tries.push('ok');
    return { data: fallback, tries: tries };
  }
  function esc(t) { return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function paint(raw) {
    return esc(raw)
      .replace(/(```json|```)/g, '<span class="x">$1</span>')
      .replace(/"([a-z_]+)"(?=:)/g, '<span class="k">"$1"</span>')
      .replace(/: "([^"]*)"/g, ': <span class="s">"$1"</span>');
  }
  var rawEl = document.getElementById('raw');
  var outEl = document.getElementById('out');
  var stages = document.querySelectorAll('.stages li');
  var labels = { ok: '성공', fail: '실패', skip: '건너뜀', swap: '대체' };
  function show(name) {
    var raw = cases[name];
    rawEl.innerHTML = paint(raw);
    var res = parse(raw);
    stages.forEach(function (li, i) { var r = res.tries[i] || 'skip'; if (i === 2 && r === 'ok') r = 'swap'; li.dataset.r = r; li.querySelector('em').textContent = labels[r]; });
    var d = res.data, failed = d === fallback, due = d.deadlines && d.deadlines[0];
    outEl.innerHTML =
      '<span class="doc-type' + (failed ? ' bad' : '') + '">' + esc(d.document_type) + '</span>' +
      '<span>' + esc(d.summary || '') + '</span>' +
      (due ? '<span class="due">마감 <b>' + esc(due.date) + '</b>' + (due.urgency === 'high' ? ' · 급함' : '') + '</span>' : '<span class="due">문서 내용은 살리지 못함</span>');
  }
  var vm = document.getElementById('vmodal'), vframe = vm.querySelector('.vmodal-frame');
  document.querySelectorAll('[data-video]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (!vm.showModal) return;
      e.preventDefault();
      vframe.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + a.dataset.video + '?autoplay=1&rel=0" title="시연 영상" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>';
      vm.showModal();
    });
  });
  vm.addEventListener('click', function (e) { if (e.target === vm || e.target.closest('.vmodal-x')) vm.close(); });
  vm.addEventListener('close', function () { vframe.innerHTML = ''; });

  var ptabs = document.querySelectorAll('.ptabs button');
  ptabs.forEach(function (btn) {
    btn.addEventListener('click', function () {
      ptabs.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
      show(btn.dataset.case);
    });
  });
  if (rawEl) show('ok');

  // contact: a static page can't send mail, so the form opens a filled-in draft: Gmail on desktop, the mail app on phones
  var form = document.getElementById('mailform');
  if (form) form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements;
    var who = [f.org.value.trim(), f.name.value.trim()].filter(Boolean).join('의 '), about = f.subject.value.trim();
    var subject = about || '포트폴리오를 보고 연락드립니다';
    var text = [who && '안녕하세요, ' + who + '입니다.', about && about + ' 건으로 연락드립니다.', f.message.value.trim()].filter(Boolean).join('\n\n');
    var to = 'ldd0826@naver.com', su = encodeURIComponent(subject), body = encodeURIComponent(text);
    var sky = form.closest('section'); sky.classList.remove('sent'); void sky.offsetWidth; sky.classList.add('sent');
    setTimeout(function () {
      if (matchMedia('(pointer: coarse)').matches) location.href = 'mailto:' + to + '?subject=' + su + '&body=' + body;
      else window.open('https://mail.google.com/mail/?view=cm&fs=1&to=' + to + '&su=' + su + '&body=' + body, '_blank', 'noopener');
    }, reduce ? 0 : 750);
  });
})();
