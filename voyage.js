(function () {
  'use strict';
  var sec = document.querySelector('.voyage'), sky = document.getElementById('space'); if (!sec || !sky) return;
  var gl = null; try { gl = sky.getContext('webgl2', { antialias: false }); } catch (e) { gl = null; }
  if (!gl) return;
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, D = Math.PI / 180, F = 2.7, PITCH = 17 * D;
  var main = sky.parentNode, panel = sec.querySelector('.atlas-map'), stops = [].slice.call(sec.querySelectorAll('.stop')), rail = [].slice.call(sec.querySelectorAll('.atlas-rail a'));
  var MOONS = {
    ai: { size: .50, y: -.20, hy: .34, tilt: 14, turn: 150, spin: 3.2, kind: 0, atm: [.42, .55, 1], ak: .8 },
    backend: { size: .46, y: -.10, hy: .42, tilt: -10, turn: 60, spin: 3.4, kind: 0, atm: [.35, .85, .70], ak: .34 },
    database: { size: .47, y: -.22, hy: .32, tilt: 11, turn: 20, spin: 4, kind: 5, atm: [1, .70, .34], ak: .34 },
    front: { size: .50, y: -.20, hy: .34, tilt: 9, turn: 250, spin: 3.4, kind: 0, atm: [.58, .60, 1], ak: .6 }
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

  function program(vs, fs) {
    var p = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (x) { var s = gl.createShader(x[0]); gl.shaderSource(s, x[1]); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); });
    gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); return null; }
    var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var k = gl.getActiveUniform(p, i).name; u[k] = gl.getUniformLocation(p, k); } return { p: p, u: u };
  }
  var stars = program(STAR_VS, STAR_FS), path = program(PATH_VS, PATH_FS), ball = program(BALL_VS, BALL_FS); if (!stars || !path || !ball) return;
  var N = 26000, SEG = 720, seed = 7, pts = new Float32Array(N * 4), ring = new Float32Array((SEG + 1) * 4);
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  for (var i = 0; i < N; i++) { var x = rnd(), y = rnd(), z = rnd(); pts.set([x, y, z, 0], i * 4); }
  for (i = 0; i <= SEG; i++) ring.set([Math.cos(i / SEG * 2 * Math.PI), Math.sin(i / SEG * 2 * Math.PI), 0, 0], i * 4);
  function buffer(d) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; }
  var starBuf = buffer(pts), ringBuf = buffer(ring), quad = buffer(new Float32Array([-1, -1, 0, 0, 3, -1, 0, 0, -1, 3, 0, 0]));
  gl.enableVertexAttribArray(0); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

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
  function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (t * 6 - 15) + 10); }

  var moons = stops.map(function (el) { var w = Object.assign({ id: el.dataset.stop, r: 1 }, MOONS[el.dataset.stop]); w.side = el.classList.contains('r') ? -1 : 1; return w; }), last5 = moons.length;
  var home = { id: 'home', r: 5, tilt: 12, turn: 155, spin: 0, kind: 1, atm: [.3, .55, 1], ak: .9 };
  var W = 0, H = 0, dpr = 1, narrow = false, pos = [], poses = [], loaded = false, top0 = 0, TURN = home.turn;

  function line(y) { return y + (narrow ? H + (innerHeight - H) / 2 : innerHeight / 2); }
  function measure() {
    narrow = matchMedia('(max-width: 860px)').matches;
    var host = narrow ? panel : main; if (sky.parentNode !== host) host.insertBefore(sky, host.firstChild);
    W = sky.clientWidth; H = sky.clientHeight; dpr = Math.min(narrow ? 2 : 1.5, devicePixelRatio || 1); sky.width = Math.round(W * dpr); sky.height = Math.round(H * dpr);
    var y = scrollY, vh = innerHeight, r = sec.getBoundingClientRect(), off = line(0), asp = W / H;
    top0 = r.top + y; pos = [sec.previousElementSibling.getBoundingClientRect().bottom + y - panel.clientHeight + off].concat(stops.map(function (el) { var q = el.getBoundingClientRect(); return q.top + y + q.height / 2; }), [r.bottom + y + off - vh * .42]); if (narrow) pos[1] = line(stops[0].getBoundingClientRect().top + y - H);
    var fit = narrow ? .86 : Math.min(1, asp / 1.5), mx = narrow ? -.14 : Math.min(asp * .42, .78), hx = narrow ? .34 : mx + .3; poses = [null];
    moons.forEach(function (w, i) {
      var d = F / (w.size * fit), yaw = (85 - 80 * i) * D, far = (i ? 15 : 22) / fit, at = [w.side * hx * far / F, (w.hy - (narrow ? .1 : 0)) * far / F, -far], m = [w.side * mx * d / F, (w.y - (narrow ? .06 : 0)) * d / F, -d];
      w.at = back(rot(PITCH, yaw), [m[0] - at[0], m[1] - at[1], m[2] - at[2]]);
      var l = Math.hypot(w.at[0], w.at[1], w.at[2]), k = l / Math.hypot(w.at[0], w.at[2]); w.way = [w.at[2] * k, 0, -w.at[0] * k];
      poses.push({ yaw: yaw, at: at });
    });
    poses[0] = poses[1]; poses.push({ yaw: poses[last5].yaw - 60 * D, at: [moons[last5 - 1].side * 1.2 * 30 / F, .5 * 30 / F, -30] });
    home.turn = TURN; var G = body(home, 0, rot(PITCH, poses[1].yaw)), at = poses[1].at, far = -at[2];
    sky.globe = { x: .5 + F * at[0] / far / asp / 2, y: .5 - F * at[1] / far / 2, z: F * home.r / Math.sqrt(far * far - home.r * home.r), s: home.r / far, lon: Math.atan2(G[2], G[8]) / D, lat: Math.asin(G[5]) / D, roll: Math.atan2(-G[3], G[4]) };
    if (sky.tell) sky.tell(); wake();
  }
  function target() {
    var l = line(scrollY), i = 0; while (i < pos.length - 2 && l > pos[i + 1]) i++;
    var f = Math.max(0, Math.min(1, (l - pos[i]) / (pos[i + 1] - pos[i])));
    if (reduce) return i + (f < .5 ? 0 : 1);
    return i + (i === 0 ? f * (.8 + f * (1.4 - 1.2 * f)) : i === pos.length - 2 ? f * f : ease((f - .16) / .68));
  }
  function camera(u) {
    var i = Math.min(poses.length - 2, Math.floor(u)), e = u - i, a = poses[i], b = poses[i + 1], h = i ? Math.sin(Math.PI * e) : 0;
    return { yaw: a.yaw + (b.yaw - a.yaw) * e, at: [a.at[0] + (b.at[0] - a.at[0]) * e, (a.at[1] + (b.at[1] - a.at[1]) * e) * (1 - .6 * h), (a.at[2] + (b.at[2] - a.at[2]) * e) * (1 + .75 * h)], h: h };
  }
  function body(w, t, R) {
    var a = (w.turn + (reduce ? 0 : t * w.spin)) * D, z = w.tilt * D, ca = Math.cos(a), sa = Math.sin(a), cz = Math.cos(z), sz = Math.sin(z);
    function m(v) { var p = [ca * v[0] + sa * v[2], v[1], -sa * v[0] + ca * v[2]]; return mul(R, [cz * p[0] - sz * p[1], sz * p[0] + cz * p[1], p[2]]); }
    return [].concat(m([1, 0, 0]), m([0, 1, 0]), m([0, 0, 1]));
  }
  function draw(w, t, R) {
    if (!w.tex || w.show <= .003) return;
    var C = w.c, z = -C[2]; if (z < w.r) return;
    var f = F * sky.height / 2, pr = f * w.r / Math.sqrt(Math.max(z * z - w.r * w.r, .01)), X = f * C[0] / z + sky.width / 2, Y = f * C[1] / z + sky.height / 2, S = pr * 1.6 + 4, u = ball.u;
    if (X + S < 0 || X - S > sky.width || Y + S < 0 || Y - S > sky.height) return;
    gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(X - S), Math.floor(Y - S), Math.ceil(S * 2), Math.ceil(S * 2));
    gl.bindTexture(gl.TEXTURE_2D, w.tex); gl.uniform1f(u.uR, w.r); gl.uniform1f(u.uKind, w.kind); gl.uniform1f(u.uLod, Math.max(0, Math.log2(w.wide / (2 * Math.PI) / pr))); gl.uniform1f(u.uA, w.show); gl.uniform1f(u.uAk, w.ak); gl.uniform1f(u.uDim, w.dim || 1); gl.uniform1f(u.uT, reduce ? 0 : t % 1000);
    gl.uniform3fv(u.uC, C); gl.uniform3fv(u.uAtm, w.atm); gl.uniformMatrix3fv(u.uM, false, body(w, t, R)); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
  }

  var u = null, sy = scrollY, last = 0, near = false, busy = false, live = -2;
  function wake() { if (!busy) { busy = true; last = 0; requestAnimationFrame(paint); } }
  function paint(now) {
    busy = false; if (!W || !H) return;
    var dt = last ? Math.min(60, now - last) : 16, go = target(), k = reduce || !go ? 1 : 1 - Math.exp(-dt / 130 / Math.min(1, go * 3)), t = now / 1000, here = scrollY >= top0 - 1; last = now;
    if (u === null || Math.abs(go - u) > 2.2) u = go; u += (go - u) * k; sy += (scrollY - sy) * k; if (Math.abs(go - u) < 1e-4) u = go;
    var c = camera(u), R = rot(PITCH, c.yaw);
    gl.viewport(0, 0, sky.width, sky.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(stars.p); gl.bindBuffer(gl.ARRAY_BUFFER, starBuf); gl.uniform1f(stars.u.uGo, sy * .0015); gl.uniformMatrix3fv(stars.u.uR, false, rot(0, c.yaw * .05)); gl.uniform1f(stars.u.uF, F); gl.uniform1f(stars.u.uAsp, W / H); gl.uniform1f(stars.u.uPx, dpr); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.POINTS, 0, N);
    if (near) {
      var over = u > last5 ? Math.max(0, 1 - (u - last5) * 1.6) : 1, fade = step(0, .3, u) * over, e = u - Math.floor(u), open = u < 1 ? 0 : step(.2, .42, e) * (1 - step(.62, .84, e));
      home.c = c.at; home.show = here ? over : 0; home.dim = u < 1 ? 1 - .28 * u : .72 + .28 * c.h; home.turn = TURN + (reduce ? 0 : 8 * Math.sin(t * .1) * Math.min(1, u));
      moons.forEach(function (w, j) { var q = u < 1 && !j ? (1 - u) * .16 : 0, o = w.at.map(function (x, n) { return x * Math.cos(q) + w.way[n] * Math.sin(q); }); w.c = add(mul(R, o), c.at); w.near = u < 1 ? +!j : 1 - step(.3, .7, Math.abs(u - j - 1)); w.show = fade * Math.max(w.near, open); });
      var all = moons.concat(home).sort(function (a, b) { return a.c[2] - b.c[2]; }), balls = new Float32Array(24); all.forEach(function (w, i) { balls.set([w.c[0], w.c[1], w.c[2], w.tex && w.show > .4 ? w.r : 0], i * 4); });
      gl.useProgram(path.p); gl.bindBuffer(gl.ARRAY_BUFFER, ringBuf); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.uniform3fv(path.u.uC, c.at); gl.uniform1f(path.u.uF, F); gl.uniform1f(path.u.uAsp, W / H); gl.uniform4fv(path.u['uS[0]'], balls);
      moons.forEach(function (w) { if (!w.tex || !home.tex) return; gl.uniform3fv(path.u.uW, mul(R, w.at)); gl.uniform3fv(path.u.uT, mul(R, w.way)); gl.uniform1f(path.u.uA, fade * Math.max(w.near * .26, open * .42)); gl.drawArrays(gl.LINE_STRIP, 0, SEG + 1); });
      gl.useProgram(ball.p); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.uniform2f(ball.u.uRes, sky.width, sky.height); gl.uniform1f(ball.u.uF, F); gl.uniform3f(ball.u.uL, -.55, .50, .669);
      all.forEach(function (w) { draw(w, t, R); });
      var i1 = Math.max(0, Math.min(last5 - 1, Math.round(u) - 1)); if (!narrow && Math.abs(go - u) < .02) [i1, i1 + 1].forEach(function (j) { var w = moons[j]; if (w && !w.full) { w.full = true; texture(w, 'img/world/' + w.id + '.webp'); } });
    }
    var at = Math.round(go), on = !near ? -1 : go > last5 ? last5 - 1 : Math.abs(go - at) < .3 ? at - 1 : -1;
    sec.classList.toggle('here', here); sec.classList.toggle('gone', go > last5 + .05);
    if (on !== live) { live = on; stops.forEach(function (el, i) { el.classList.toggle('live', i === on); }); rail.forEach(function (a, i) { var h = i === at - 1; a.classList.toggle('on', h); if (h) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }
    if ((near && !reduce) || Math.abs(go - u) > 1e-4 || Math.abs(scrollY - sy) > .5) { busy = true; requestAnimationFrame(paint); }
  }
  new IntersectionObserver(function (es) {
    near = es[0].isIntersecting; if (near && !loaded) { loaded = true; texture(home, 'img/map/world-m.webp'); moons.forEach(function (w) { texture(w, 'img/world/' + w.id + '-m.webp'); }); }
    wake();
  }, { rootMargin: '150% 0px' }).observe(sec);
  document.documentElement.classList.add('flying'); sec.classList.add('on');
  new ResizeObserver(measure).observe(main); addEventListener('resize', measure); addEventListener('scroll', wake, { passive: true }); measure();
})();
