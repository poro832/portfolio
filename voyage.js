(function () {
  'use strict';
  var sec = document.querySelector('.voyage'), sky = document.getElementById('space'); if (!sec || !sky) return;
  var main = sky.parentNode, panel = sec.querySelector('.atlas-map'), orb = document.createElement('canvas'), sg = null, gl = null;
  try { sg = sky.getContext('webgl2', { antialias: false }); gl = orb.getContext('webgl2', { antialias: false }); } catch (e) { gl = null; }
  if (!sg || !gl) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, D = Math.PI / 180, F = 2.7, PITCH = 17 * D, YAW = 85 * D, TURN = 155;
  var stops = [].slice.call(sec.querySelectorAll('[data-moon]')), rail = [].slice.call(sec.querySelectorAll('.atlas-rail a')); panel.insertBefore(orb, panel.firstChild);
  var MOONS = {
    ai: { far: 25, lap: 1.5, px: [.17, .20], tilt: 14, turn: 150, spin: 3.2, kind: 0, atm: [.42, .55, 1], ak: .8 },
    backend: { far: 23, lap: 1.2, px: [.15, .55], tilt: -10, turn: 60, spin: 3.4, kind: 0, atm: [.35, .85, .70], ak: .34 },
    database: { far: 20, lap: 1.5, px: [.44, .76], tilt: 11, turn: 20, spin: 4, kind: 5, atm: [1, .70, .34], ak: .34 },
    front: { far: 19, lap: 1.2, px: [.80, .78], tilt: 9, turn: 250, spin: 3.4, kind: 0, atm: [.58, .60, 1], ak: .6 }
  };

  var STAR_VS = '#version 300 es\nin vec4 a; uniform float uGo, uF, uAsp, uPx; uniform mat3 uR; out float v; const float B = 46.0;' +
    'void main() { vec3 p = uR * (mod(a.xyz * B + vec3(0.0, 0.0, uGo), B) - B * 0.5); float z = max(-p.z, 0.04); vec2 q = uF * p.xy / z;' +
    'gl_Position = p.z > -0.05 ? vec4(2.0, 2.0, 2.0, 1.0) : vec4(q.x / uAsp, q.y, 0.0, 1.0); float b = fract(a.x * 91.7 + a.y * 37.1); v = (0.35 + 0.65 * b * b) * smoothstep(23.0, 14.0, length(p)) * smoothstep(1.0, 5.0, -p.z); gl_PointSize = uPx * (1.1 + 1.4 * b * b); }';
  var STAR_FS = '#version 300 es\nprecision highp float; in float v; out vec4 o; void main() { float d = smoothstep(0.5, 0.15, length(gl_PointCoord - 0.5)); o = vec4(vec3(0.82, 0.9, 1.0) * v * d, v * d); }';
  var PATH_VS = '#version 300 es\nin vec4 a; uniform vec3 uC, uW, uT; uniform vec4 uS[6]; uniform float uF, uAsp, uA; out float v;' +
    'void main() { vec3 p = uC + uW * a.x + uT * a.y; float n = length(p); vec3 d = p / n; v = uA * smoothstep(46.0, 10.0, n);' +
    'for (int i = 0; i < 6; i++) { vec4 s = uS[i]; float b = dot(s.xyz, d), m = dot(s.xyz, s.xyz) - b * b; if (length(p - s.xyz) < s.w || (b > 0.0 && b < n && m < s.w * s.w)) v = 0.0; }' +
    'float z = max(-p.z, 0.05); gl_Position = vec4(uF * p.x / uAsp, uF * p.y, z * 0.5, z); }';
  var PATH_FS = '#version 300 es\nprecision highp float; in float v; out vec4 o; void main() { o = vec4(vec3(0.46, 0.68, 1.0) * v, v); }';
  var BALL_VS = '#version 300 es\nin vec4 a; void main() { gl_Position = vec4(a.xy, 0.0, 1.0); }';
  var BALL_FS = [
    '#version 300 es', 'precision highp float;',
    'uniform vec2 uRes; uniform float uF, uR, uKind, uLod, uA, uAk, uDim, uT; uniform vec3 uC, uL, uAtm; uniform mat3 uM; uniform sampler2D uX; out vec4 o;',
    'const float PI = 3.14159265; float LD;',
    'vec2 ll(vec3 w) { float e = exp2(LD) / 1024.0; return vec2(atan(w.x, w.z) / (2.0 * PI) + 0.5, clamp(0.5 - asin(clamp(w.y, -1.0, 1.0)) / PI, e, 1.0 - e)); }',
    'vec4 skin(vec3 w) { vec2 c = ll(w); return textureLod(uX, vec2(c.x, c.y * 0.5), LD); }',
    'vec3 bump(vec3 w) { vec2 c = ll(w); float e = exp2(LD) / 1024.0, h = clamp(c.x, e, 1.0 - e) * 0.5, k = max(length(w.xz), 0.001); vec3 E = vec3(w.z, 0.0, -w.x) / k;',
    '  return E * (textureLod(uX, vec2(h, 0.5 + c.y * 0.5), LD).g - 0.5) + cross(w, E) * (textureLod(uX, vec2(h + 0.5, 0.5 + c.y * 0.5), LD).g - 0.5); }',
    'vec4 look(vec2 at) {',
    '  vec2 q = (at * 2.0 - uRes) / uRes.y; vec3 rd = normalize(vec3(q, -uF)); float b = dot(uC, rd), m = sqrt(max(dot(uC, uC) - b * b, 0.0)), px = 2.0 * length(uC) / (uF * uRes.y), R = uKind == 4.0 ? uR * 1.07 : uR;',
    '  float a = b > 0.0 ? smoothstep(px, -px, m - R) : 0.0; vec3 col = vec3(0.0), ro = -uC * uM / uR, ld = rd * uM; float lb = -dot(ro, ld), lm = dot(ro, ro) - lb * lb;',
    '  if (a > 0.0) {',
    '    vec3 w = normalize(ro + ld * (lb - sqrt(max(1.0 - lm, 0.0)))), glow = vec3(0.0); float rim = sqrt(max(1.0 - lm, 0.0)); LD = uLod + clamp(-0.8 * log2(max(rim, 0.06)), 0.0, 3.0); float t0 = lb - sqrt(max(1.0 - lm, 0.0)), shine = 0.22; bool face = false;',
    '    if (uKind == 4.0) { bool hit = false; for (int i = 16; i >= 0; i--) { float k = float(i) / 16.0, r = 1.0 + 0.07 * k, d = r * r - lm; if (d < 0.0) continue; vec3 p = (ro + ld * (lb - sqrt(d))) / r; if (skin(p).a * 2.0 - 1.0 >= k - 0.004) { w = p; hit = true; break; } } if (!hit) a = 0.0; shine = 0.0; }',
    '    vec3 n = uM * w, N, base; float lit = dot(n, uL);',
    '    if (uKind == 5.0) {',
    '      float f = (w.y * 0.5 + 0.5) * 5.0, g = floor(f + 0.5), hw = 0.17;',
    '      if (g > 0.5 && g < 4.5 && abs(f - g) < hw) {',
    '        float yb = ((g + (ld.y > 0.0 ? hw : -hw)) / 5.0) * 2.0 - 1.0, tp = (yb - ro.y) / ld.y, A = dot(ld.xz, ld.xz), Bq = dot(ro.xz, ld.xz), Cq = dot(ro.xz, ro.xz) - 0.30, D = Bq * Bq - A * Cq, tc = D > 0.0 ? (-Bq - sqrt(D)) / A : 1e6; vec3 p = ro + ld * tp; float r = length(p.xz), lim = sqrt(1.0 - yb * yb);',
    '        if (tc > t0 && tc < tp) { face = true; vec3 c = ro + ld * tc; col = vec3(1.0, 0.64, 0.25) * (0.80 + 0.12 * sin(uT * 0.9 + g) + 0.30 * smoothstep(-0.3, 0.6, sin(atan(c.x, c.z) * 40.0))); }',
    '        else if (tp > t0 && r < lim) { face = true; float k = clamp((r - 0.55) / max(lim - 0.55, 0.05), 0.0, 1.0); col = vec3(0.30, 0.34, 0.42) * (0.55 + 0.45 * sin(r * 110.0)) * (0.10 + 0.55 * max(lit, 0.0)) + vec3(1.0, 0.60, 0.20) * (0.62 * exp(-k * 2.6) + 0.05); }',
    '        else { a = 0.0; face = true; }',
    '      } else { float e = min(abs(f - g) - hw, 1.0); if (g > 0.5 && g < 4.5) glow += vec3(1.0, 0.64, 0.25) * 0.55 * exp(-e * 26.0); }',
    '    }',
    '    if (!face) {',
    '      vec4 tx; N = n;',
    '      if (uKind == 1.0) { float d = degrees(asin(clamp(w.y, -1.0, 1.0))); tx = vec4(textureLod(uX, vec2(atan(w.x, w.z) / (2.0 * PI) + 0.1527778, (85.0 - d) / 160.0), uLod).rgb, 1.0); tx.rgb = mix(vec3(0.016, 0.05, 0.14), tx.rgb, smoothstep(-74.0, -56.0, d) * (1.0 - smoothstep(75.0, 84.0, d))); shine = 0.0; }',
    '      else { tx = skin(w); N = normalize(n - uM * bump(w) * 2.4 * smoothstep(0.02, 0.34, uKind == 4.0 ? 1.0 : rim)); }',
    '      float dif = max(dot(N, uL), 0.0) * smoothstep(-0.08, 0.2, lit); if (uKind == 1.0 || uKind == 4.0) dif = mix(dif, smoothstep(-0.15, 1.0, lit), uKind == 4.0 ? 0.35 : 0.55);',
    '      col = tx.rgb * (0.03 + 1.34 * dif) + vec3(0.8, 0.9, 1.0) * shine * smoothstep(0.1, 0.5, rim) * pow(max(dot(N, normalize(uL - rd)), 0.0), 22.0) * smoothstep(0.0, 0.2, lit);',
    '      if (uKind != 4.0) col += tx.rgb * (2.0 - 2.0 * tx.a) * (0.86 + 0.22 * sin(dot(w, vec3(4.0, 6.0, 3.0)) - uT * 0.9));',
    '      col += glow + uAtm * pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 3.0) * smoothstep(-0.35, 0.5, lit) * uAk;',
    '    }',
    '    col = col / (1.0 + col * 0.16) * uDim * a;',
    '  }',
    '  if (b > 0.0 && a < 1.0) { vec3 g = normalize(rd * b - uC); float h = exp(-max(m / uR - 1.0, 0.0) * 17.0) * 0.62 * min(uAk, 1.0) * uDim * (0.12 + 0.88 * smoothstep(-0.7, 0.7, dot(g, uL))) * (1.0 - a); col += uAtm * h; a += h * 0.5; }',
    '  return vec4(col, clamp(a, 0.0, 1.0));',
    '}',
    'void main() { vec2 p = gl_FragCoord.xy; o = (uKind < 4.0 ? look(p) : (look(p + vec2(-0.125, -0.375)) + look(p + vec2(0.375, -0.125)) + look(p + vec2(0.125, 0.375)) + look(p + vec2(-0.375, 0.125))) * 0.25) * uA; }'].join('\n');

  function program(gl, vs, fs) {
    var p = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); return null; }
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p: p, u: u };
  }
  var stars = program(sg, STAR_VS, STAR_FS), path = program(gl, PATH_VS, PATH_FS), ball = program(gl, BALL_VS, BALL_FS); if (!stars || !path || !ball) return;
  var N = 26000, SEG = 720, seed = 7, pts = new Float32Array(N * 4), ring = new Float32Array((SEG + 1) * 4);
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var i = 0; i < N; i++) { var x = rnd(), y = rnd(), z = rnd(); pts.set([x, y, z, 0], i * 4); }
  for (i = 0; i <= SEG; i++) ring.set([Math.cos(i / SEG * 2 * Math.PI), Math.sin(i / SEG * 2 * Math.PI), 0, 0], i * 4);
  function buffer(gl, d) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; }
  buffer(sg, pts); var ringBuf = buffer(gl, ring), quad = buffer(gl, new Float32Array([-1, -1, 0, 0, 3, -1, 0, 0, -1, 3, 0, 0]));
  [sg, gl].forEach(function (g) { g.enableVertexAttribArray(0); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); });
  sg.useProgram(stars.p); sg.vertexAttribPointer(0, 4, sg.FLOAT, false, 0, 0); sg.uniformMatrix3fv(stars.u.uR, false, rot(0, YAW * .05)); sg.uniform1f(stars.u.uF, F);

  var queue = Promise.resolve();
  function texture(w, src) {
    queue = queue.then(function () { return fetch(src); }).then(function (r) { if (!r.ok) throw r.status; return r.blob(); }).then(function (f) { return createImageBitmap(f, { premultiplyAlpha: 'none' }); }).then(function (im) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (w.tex) gl.deleteTexture(w.tex); w.tex = t; w.wide = im.width; im.close(); wake(); return new Promise(function (r) { setTimeout(r, 50); });
    }).catch(function () {});
  }
  function rot(x, y) { var a = Math.cos(y), b = Math.sin(y), c = Math.cos(x), d = Math.sin(x); return [a, d * b, -c * b, 0, c, d, b, -d * a, c * a]; }
  function mul(m, v) { return [m[0] * v[0] + m[3] * v[1] + m[6] * v[2], m[1] * v[0] + m[4] * v[1] + m[7] * v[2], m[2] * v[0] + m[5] * v[1] + m[8] * v[2]]; }
  function back(m, v) { return [m[0] * v[0] + m[1] * v[1] + m[2] * v[2], m[3] * v[0] + m[4] * v[1] + m[5] * v[2], m[6] * v[0] + m[7] * v[1] + m[8] * v[2]]; }
  function add(a, b) { return [a[0] + b[0], a[1] + b[1], a[2] + b[2]]; }
  function step(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }

  var moons = stops.map(function (el) { return Object.assign({ id: el.dataset.moon, r: 1, el: el }, MOONS[el.dataset.moon]); });
  var home = { r: 5, tilt: 12, turn: TURN, spin: 0, kind: 1, atm: [.3, .55, 1], ak: .9 };
  var W = 0, H = 0, dpr = 1, narrow = false, loaded = false, top0 = 0, hold = 1, size = 0, R = rot(PITCH, YAW);

  function fit(c, w, h) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
  function measure() {
    narrow = matchMedia('(max-width: 860px)').matches; dpr = Math.min(narrow ? 2 : 1.5, devicePixelRatio || 1);
    var host = narrow ? panel : main; if (sky.parentNode !== host) host.insertBefore(sky, host.firstChild);
    fit(sky, sky.clientWidth, sky.clientHeight); W = panel.clientWidth; H = panel.clientHeight; fit(orb, W, H);
    var r = sec.getBoundingClientRect(), asp = W / H, far = narrow ? 25.6 : 26 / Math.min(1, asp / 1.5);
    top0 = r.top + scrollY; size = r.height; hold = panel.parentNode.clientHeight - H;
    home.c = [(narrow ? .34 : asp - .435) * far / F, (narrow ? .24 : .14) * far / F, -far];
    moons.forEach(function (w, i) {
      var h = w.el.firstElementChild, q = h.getBoundingClientRect(), gap = parseFloat(getComputedStyle(h).paddingLeft), x = narrow ? w.px[0] * W : q.left + gap * .4, y = narrow ? w.px[1] * H : q.top - r.top - hold + q.height / 2 - 4, px = narrow ? H * .07 : gap * .43;
      w.r = px / H * 2 * w.far / F; w.at = back(R, [(x / W * 2 - 1) * asp * w.far / F - home.c[0], (1 - y / H * 2) * w.far / F - home.c[1], home.c[2] * -1 - w.far]);
      var l = Math.hypot(w.at[0], w.at[1], w.at[2]), k = l / Math.hypot(w.at[0], w.at[2]), g = [w.at[2] * k, 0, -w.at[0] * k], s = mul(R, g)[2] > 0 ? -1 : 1; w.way = g.map(function (v) { return v * s; });
      if (narrow && rail[i]) { rail[i].style.left = x + 'px'; rail[i].style.top = y + px + 2 + 'px'; }
    });
    home.turn = TURN; var G = body(home, 0, R);
    sky.globe = { x: .5 + F * home.c[0] / far / asp / 2, y: .5 - F * home.c[1] / far / 2, z: F * home.r / Math.sqrt(far * far - home.r * home.r), s: home.r / far, lon: Math.atan2(G[2], G[8]) / D, lat: Math.asin(G[5]) / D, roll: Math.atan2(-G[3], G[4]) };
    if (sky.tell) sky.tell(); wake();
  }
  function body(w, t, R) {
    var a = (w.turn + (reduce ? 0 : t * w.spin)) * D, z = w.tilt * D, ca = Math.cos(a), sa = Math.sin(a), cz = Math.cos(z), sz = Math.sin(z);
    function m(v) { var p = [ca * v[0] + sa * v[2], v[1], -sa * v[0] + ca * v[2]]; return mul(R, [cz * p[0] - sz * p[1], sz * p[0] + cz * p[1], p[2]]); }
    return [].concat(m([1, 0, 0]), m([0, 1, 0]), m([0, 0, 1]));
  }
  function draw(w, t, R) {
    if (!w.tex || w.show <= .003) return;
    var C = w.c, z = -C[2]; if (z < w.r) return;
    var f = F * orb.height / 2, pr = f * w.r / Math.sqrt(Math.max(z * z - w.r * w.r, .01)), X = f * C[0] / z + orb.width / 2, Y = f * C[1] / z + orb.height / 2, S = pr * 1.6 + 4, u = ball.u;
    if (X + S < 0 || X - S > orb.width || Y + S < 0 || Y - S > orb.height) return;
    gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(X - S), Math.floor(Y - S), Math.ceil(S * 2), Math.ceil(S * 2));
    gl.bindTexture(gl.TEXTURE_2D, w.tex); gl.uniform1f(u.uR, w.r); gl.uniform1f(u.uKind, w.kind); gl.uniform1f(u.uLod, Math.max(0, Math.log2(w.wide / (2 * Math.PI) / pr))); gl.uniform1f(u.uA, w.show); gl.uniform1f(u.uAk, w.ak); gl.uniform1f(u.uDim, w.dim || 1); gl.uniform1f(u.uT, reduce ? 0 : t % 1000);
    gl.uniform3fv(u.uC, C); gl.uniform3fv(u.uAtm, w.atm); gl.uniformMatrix3fv(u.uM, false, body(w, t, R)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
  }

  var u = 0, sy = scrollY, last = 0, near = false, busy = false;
  function wake() { if (!busy) { busy = true; last = 0; requestAnimationFrame(paint); } }
  function paint(now) {
    busy = false; if (!W || !H) return;
    var dt = last ? Math.min(60, now - last) : 16, y = scrollY - top0, here = y >= -1, go = reduce ? +(y > hold * .95) : Math.max(0, Math.min(1, y / hold)), k = reduce || !go ? 1 : 1 - Math.exp(-dt / 130), t = now / 1000; last = now;
    u += (go - u) * k; sy += (scrollY - sy) * k; if (Math.abs(go - u) < 1e-4) u = go;
    sg.viewport(0, 0, sky.width, sky.height); sg.clear(sg.COLOR_BUFFER_BIT); sg.uniform1f(stars.u.uGo, sy * .0015); sg.uniform1f(stars.u.uAsp, sky.width / sky.height); sg.uniform1f(stars.u.uPx, dpr); sg.drawArrays(sg.POINTS, 0, N);
    gl.viewport(0, 0, orb.width, orb.height); gl.clear(gl.COLOR_BUFFER_BIT);
    if (near && here && y < size) {
      home.show = 1; home.turn = TURN + (reduce ? 0 : 8 * Math.sin(t * .1) * u);
      moons.forEach(function (w, j) { var e = step(.06 * j, .76 + .08 * j, u), q = (1 - e) * w.lap; w.c = add(mul(R, w.at.map(function (x, n) { return x * Math.cos(q) + w.way[n] * Math.sin(q); })), home.c); w.show = step(0, .3, e); if (rail[j]) rail[j].style.opacity = step(.9, 1, e); });
      var all = moons.concat(home).sort(function (a, b) { return a.c[2] - b.c[2]; }), balls = new Float32Array(24); all.forEach(function (w, i) { balls.set([w.c[0], w.c[1], w.c[2], w.tex && w.show > .4 ? w.r : 0], i * 4); });
      gl.useProgram(path.p); gl.bindBuffer(gl.ARRAY_BUFFER, ringBuf); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.uniform3fv(path.u.uC, home.c); gl.uniform1f(path.u.uF, F); gl.uniform1f(path.u.uAsp, W / H); gl.uniform4fv(path.u['uS[0]'], balls);
      moons.forEach(function (w) { if (!w.tex || !home.tex) return; gl.uniform3fv(path.u.uW, mul(R, w.at)); gl.uniform3fv(path.u.uT, mul(R, w.way)); gl.uniform1f(path.u.uA, w.show * .3); gl.drawArrays(gl.LINE_STRIP, 0, SEG + 1); });
      gl.useProgram(ball.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.uniform2f(ball.u.uRes, orb.width, orb.height); gl.uniform1f(ball.u.uF, F); gl.uniform3f(ball.u.uL, -.55, .50, .669);
      all.forEach(function (w) { draw(w, t, R); });
    }
    sec.classList.toggle('here', here); moons.forEach(function (w, j) { w.el.classList.toggle('live', go > .4 + .12 * j); });
    if ((near && !reduce) || Math.abs(go - u) > 1e-4 || Math.abs(scrollY - sy) > .5) { busy = true; requestAnimationFrame(paint); }
  }
  new IntersectionObserver(function (es) {
    near = es[0].isIntersecting; if (near && !loaded) { loaded = true; texture(home, 'img/map/world-m.webp'); moons.forEach(function (w) { texture(w, 'img/world/' + w.id + '-m.webp'); }); }
    wake();
  }, { rootMargin: '150% 0px' }).observe(sec);
  document.documentElement.classList.add('flying'); sec.classList.add('on');
  new ResizeObserver(measure).observe(main); addEventListener('resize', measure); addEventListener('scroll', wake, { passive: true }); measure();
})();
