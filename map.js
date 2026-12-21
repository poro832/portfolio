(function () {
  var LANDS = {"nulbom":{"t":"늘봄","pins":["점수는 LLM 없이 규칙으로","음성 비용 5분의 1로","100번 분석해도 같은 점수"],"b":[-45.684,76.914,44.492,-33.652],"c":[-0.1,26.9],"z":[71.3,78.6],"p":[[-3.1,4.7],[-14.6,51.4],[14.2,30.7]]},
"littleboss":{"t":"LittleBoss","pins":["AI 응답 예외 처리","S3로 직접 업로드","마감 7·3·1일 전 알림"],"b":[35.176,85.0,168.594,-9.043],"c":[98.9,39.6],"z":[107.7,75.4],"p":[[105.8,28.8],[57.5,76.7],[66.6,38.4]]},
"studyreel":{"t":"StudyReel","pins":["토큰 한도 실측","결정 기록 5건","테스트 61개"],"b":[154.18,38.242,244.707,-16.074],"c":[199.0,11.0],"z":[73.0,38.1],"p":[[213.4,17.9],[177.6,16.1],[185.8,-5.4]]},
"keel":{"t":"Keel","pins":["범위 밖이면 정지","가설은 하나","증거 없이 완료 없음"],"b":[215.352,-8.164,278.809,-61.777],"c":[246.9,-35.1],"z":[46.3,38.0],"p":[[239.5,-34.7],[261.4,-27.0],[241.9,-49.6]]},
"3dayofai":{"t":"3DayOfAI","pins":["30일을 3일로","실습 32개","챗봇, RAG, 에이전트"],"b":[222.91,69.707,305.0,-5.703],"c":[267.7,31.6],"z":[59.8,57.9],"p":[[268.8,20.7],[274.9,44.3],[242.1,40.6]]},
"localarchive":{"t":"LocalArchive","pins":["알람 6종","장애 메일","운영현황 페이지"],"b":[90.02,-11.504,187.754,-67.754],"c":[138.7,-39.3],"z":[81.8,39.6],"p":[[133.8,-32.2],[122.6,-51.1],[106.1,-34.9]]},
"flowtimer":{"t":"FlowTimer","pins":["코어 하나, 환경 셋","Jest 테스트 52개"],"b":[-55.0,-17.129,15.84,-65.996],"c":[-21.1,-41.6],"z":[57.8,33.1],"p":[[-15.8,-36.1],[-35.0,-46.0]]},
"yourconnect":{"t":"YourConnect","pins":["창업경진대회 우수상","화면 4종 개발","REST API 연동"],"b":[21.816,-9.219,89.668,-63.359],"c":[55.2,-36.2],"z":[49.4,38.9],"p":[[62.9,-39.0],[66.1,-21.3],[45.0,-51.4]]}};
  var D = Math.PI / 180, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sec = document.querySelector('.atlas'); if (!sec) return;
  var view = sec.querySelector('.atlas-map'), canvas = view.querySelector('canvas'), tags = view.querySelector('.atlas-tags');
  var stops = [].slice.call(sec.querySelectorAll('[data-stop]'));
  var rail = [].slice.call(sec.querySelectorAll('.atlas-rail a'));
  var gl = null;
  try { gl = canvas.getContext('webgl2', { antialias: false }) || canvas.getContext('webgl', { antialias: false }); } catch (e) { gl = null; }
  if (!gl) { sec.classList.add('flat'); return; }
  var two = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;

  var VS = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }';
  var FS = [
    'precision highp float;',
    'uniform sampler2D uW, uL, uT, uM; uniform vec2 uC, uR; uniform float uH, uZ, uY, uK, uTilt, uLon, uNight, uA, uV, uG, uS, uQ, uX; uniform vec2 uO; uniform vec4 uB; uniform vec3 uF;',
    'const float PI = 3.14159265;',
    'float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
    'float arc(float x) { float y = x * x; return abs(x) < 0.3 ? x * (1.0 + y * (0.1666667 + y * (0.075 + y * (0.0446429 + y * 0.0303819)))) : asin(x); }',
    'void main() {',
    '  vec3 bg = vec3(0.0196, 0.0275, 0.051);',
    '  vec2 s = (gl_FragCoord.xy - uC) / uH; float d = max(1.0 - uTilt * s.y, 0.05); vec2 q = s / d / uZ; float r = length(vec2(q.x, q.y + uY));',
    '  vec2 raw = q, at = vec2(0.0); q = vec2(q.x * cos(uQ) + q.y * sin(uQ), q.y * cos(uQ) - q.x * sin(uQ) + uY);',
    '  vec4 outc = vec4(bg, 1.0); float globe = uG, off = 0.0, rim = 0.0, geo = 0.0; vec3 n = vec3(0.0), sun = vec3(-0.55, 0.50, 0.669);',
    '  if (globe > 0.0) {',
    '    float k = sqrt(1.0 - uS * uS), X = uO.x * raw.y - uO.y * raw.x; vec2 w = uO + raw * uS / k; float ww = 1.0 + dot(w, w), rw = dot(raw, w) / k, rr = sqrt((dot(raw, raw) + X * X) / ww) / k;',
    '    float nz = (rw + sqrt(max(rw * rw - ww * (dot(raw, raw) / (k * k) - 1.0), 0.0))) / ww; n = normalize(vec3(raw / k - nz * w, nz)); rim = pow(1.0 - clamp(dot(n, normalize(vec3(-w, 1.0))), 0.0, 1.0), 3.0);',
    '    vec3 g = vec3(raw.x - X * w.y, raw.y + X * w.x, dot(raw, w)); float h = exp(-max(rr - 1.0, 0.0) * 17.0) * 0.558 * (0.12 + 0.88 * smoothstep(-0.7, 0.7, dot(g, sun) / max(length(g), 0.001))) * globe * (1.0 - uX);',
    '    outc = vec4(vec3(0.3, 0.55, 1.0) * h, h * 0.5); off = smoothstep(1.0 - 2.5 / uH / uZ, 1.0, rr) * smoothstep(0.0, 0.5, globe); geo = rr < 1.0 ? globe : 0.0;',
    '    if (off >= 1.0) { gl_FragColor = outc + vec4(vec3((hash(gl_FragCoord.xy) - 0.5) / 255.0), 0.0); return; }',
    '    vec3 m = vec3(n.x * cos(uQ) + n.y * sin(uQ), n.y * cos(uQ) - n.x * sin(uQ), n.z); at = vec2(atan(m.x, m.z * cos(uY) - m.y * sin(uY)), asin(clamp(m.y * cos(uY) + m.z * sin(uY), -1.0, 1.0)));',
    '  }',
    '  float ky = uK * q.y, p = arc(clamp(ky, -1.0, 1.0)) / uK, a = uK * q.x / (1.0 - uK + uK * cos(p)), l = arc(clamp(a, -1.0, 1.0)) / uK;',
    '  if (abs(ky) >= 1.0 || abs(a) >= 1.0 || abs(l) > PI || (globe == 0.0 && abs(p) > PI * 0.5)) { gl_FragColor = outc; return; }',
    '  l = mix(l, at.x, geo); p = mix(p, at.y, geo);',
    '  float lat = p / PI * 180.0; float lon = uLon + l / PI * 180.0;',
    '  vec2 uv = vec2((lon + 55.0) / 360.0, (85.0 - lat) / 160.0);',
    '  vec3 col = texture2D(uW, uv).rgb; float li = texture2D(uL, uv).r;',
    '  float ln = mod(lon + 55.0, 360.0) - 55.0; vec2 tu = vec2((ln - uB.x) * uB.z, (uB.y - lat) * uB.w);',
    '  vec2 e = smoothstep(vec2(0.0), vec2(0.04), tu) * smoothstep(vec2(0.0), vec2(0.04), 1.0 - tu); float ta = e.x * e.y * uA;',
    '  if (ta > 0.0) { col = mix(col, texture2D(uT, tu).rgb, ta); li = mix(li, texture2D(uM, tu).r, ta); }',
    '  float dl = mod(lon - uF.x + 540.0, 360.0) - 180.0; float ds = length(vec2(dl * cos(uF.y * PI / 180.0), lat - uF.y)) / uF.z; float near = 1.0 - smoothstep(0.75, 1.5, ds);',
    '  col *= mix(1.0, mix(0.34, 0.92, near), uNight);',
    '  vec3 lamp = mix(vec3(1.0, 0.55, 0.20), vec3(1.0, 0.84, 0.56), li);',
    '  col += lamp * li * mix(0.42, mix(0.12, 1.15, near), uNight) * (1.0 - uV) * (1.0 - globe);',
    '  float pole = smoothstep(-74.0, -54.0, lat) * (1.0 - smoothstep(75.0, 84.5, lat)); col = mix(bg, col, pole);',
    '  if (geo > 0.0) { float lit = dot(n, sun), dif = mix(max(lit, 0.0) * smoothstep(-0.08, 0.2, lit), smoothstep(-0.15, 1.0, lit), 0.55);',
    '    vec3 g = col * (0.03 + 1.34 * dif) + vec3(0.27, 0.495, 0.9) * rim * smoothstep(-0.35, 0.5, lit); col = mix(col, g / (1.0 + g * 0.16), geo); }',
    '  float ea = smoothstep(PI, PI * 0.93, abs(l)); col = mix(bg, col, mix(ea, 1.0, globe));',
    '  if (uV > 0.0) { float vq = length(vec2(lon, lat) - vec2(79.78, 22.82)) / 17.03; float dark = vq < 0.5 ? mix(0.2, 0.56, vq * 2.0) : mix(0.56, 0.8, min(vq * 2.0 - 1.0, 1.0));',
    '    float edge = min(gl_FragCoord.y, uR.y - gl_FragCoord.y) / uR.y; col = mix(col, bg, uV * (1.0 - (1.0 - dark) * clamp(edge / 0.22, 0.0, 1.0))); }',
    '  gl_FragColor = mix(vec4(col, 1.0), outc, off) + vec4(vec3((hash(gl_FragCoord.xy) - 0.5) / 255.0), 0.0);',
    '}'].join('\n');
  function sh(t, src) { var o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; } return o; }
  var v = sh(gl.VERTEX_SHADER, VS), f = sh(gl.FRAGMENT_SHADER, FS), prog = gl.createProgram();
  if (!v || !f) { sec.classList.add('flat'); return; }
  gl.attachShader(prog, v); gl.attachShader(prog, f); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
  var U = {}; ['W', 'L', 'T', 'M', 'C', 'R', 'H', 'Z', 'Y', 'K', 'Tilt', 'Lon', 'Night', 'A', 'B', 'F', 'V', 'G', 'S', 'Q', 'X', 'O'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, 'u' + n); });
  ['W', 'L', 'T', 'M'].forEach(function (n, i) { gl.uniform1i(U[n], i); });
  var aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  function tex(unit, wrap, px) {
    var t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(px));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function put(unit, t, img, mip) {
    gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
    if (mip) { gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
  }
  function load(src, cb) { var im = new Image(); im.decoding = 'async'; im.onload = function () { (im.decode ? im.decode() : Promise.resolve()).then(function () { cb(im); }, function () { cb(im); }); }; im.src = src; }
  var small = Math.min(innerWidth, screen.width) < 760 || gl.getParameter(gl.MAX_TEXTURE_SIZE) < 4096;
  var W0 = tex(0, true, [5, 10, 24, 255]), L0 = tex(1, true, [0, 0, 0, 255]), blank = tex(2, false, [0, 0, 0, 255]), blankL = tex(3, false, [0, 0, 0, 255]);
  var started = false, tiles = {};
  function start() {
    if (started) return; started = true;
    load('img/map/world-m.webp', function (im) {
      put(0, W0, im, true); view.classList.add('ready'); ask();
      if (!small) load('img/map/world.webp', function (big) { put(0, W0, big, true); ask(); });
    });
    load('img/map/lights.webp', function (im) { put(1, L0, im, true); ask(); });
  }
  function want(id) {
    if (!id || tiles[id]) return; var t = tiles[id] = { n: 0, a: 0 };
    load('img/map/' + id + '.webp', function (im) { t.c = tex(2, false, [0, 0, 0, 255]); put(2, t.c, im, two); t.n++; t.at = performance.now(); ask(); });
    load('img/map/' + id + '-l.webp', function (im) { t.l = tex(3, false, [0, 0, 0, 255]); put(3, t.l, im, two); t.n++; t.at = performance.now(); ask(); });
  }

  var root = document.documentElement, terra = document.querySelector('.abt .terra'), back = !!terra && root.classList.contains('dive'), said = back && document.querySelector('.abt > .wrap'), sky = document.getElementById('space'), next = sec.nextElementSibling, end = 0;
  var W = 0, H = 0, full = 0, pin = 0, dpr = 1, narrow = false, warm = false, keys = [], pos = [];
  function keyframes() {
    var half = H / 2;
    keys = stops.map(function (el) {
      var k = el.dataset.stop, L = LANDS[k];
      if (k === 'globe') return { at: k, lon: 60, lat: 14, k: 1, z: narrow ? Math.min(.72, W / H * .72) : Math.min(.76, W * .26 / half), x: narrow ? .5 : .69, y: narrow ? .58 : .52, tilt: 0, night: 0 };
      if (k === 'all') return { at: k, lon: 125, lat: 4, k: .02, z: (narrow ? W * .98 : Math.min(W * (terra ? .88 : .94), 1640)) / (2 * Math.PI) / half, x: narrow || !terra ? .5 : .47, y: narrow ? .54 : .55, tilt: .12, night: 0 };
      var zw = (narrow ? W * .74 : Math.min(W * .5, 860)) / (L.z[0] * D * Math.cos(L.c[1] * D) * .5 + L.z[0] * D * .5), zh = H * (narrow ? .66 : .64) / (L.z[1] * D);
      return { id: k, at: k, lon: L.c[0], lat: L.c[1], k: .3, z: Math.min(zw, zh) / half, x: narrow ? .5 : Math.max(.64, 1 - (W * .5 - 30) / W * .74), y: narrow ? .53 : .5, tilt: .26, night: 1 };
    });
    if (sky && sky.globe) keys.push(Object.assign({ at: 'leave', k: 1, tilt: 0, night: 0 }, sky.globe));
    if (!back) return;
    var m = terra.getScreenCTM(), s = m.a * 36.4089, mid = innerHeight / 2;
    keys.unshift({ at: 'about', lon: 45.7229 + (W / 2 - m.e) / s, lat: 37.0997 - (mid - (m.f + scrollY - pin)) / s, k: .02, z: s / D / half, x: .5, y: mid / H, tilt: 0, night: 0 });
  }
  function line(y) { return y + (narrow ? H + (innerHeight - H) / 2 : innerHeight / 2); }
  function measure() {
    W = view.clientWidth; H = view.clientHeight; full = canvas.clientHeight; narrow = matchMedia('(max-width: 860px)').matches; dpr = Math.min(narrow ? 2 : 1.5, devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(full * dpr); gl.viewport(0, 0, canvas.width, canvas.height);
    var y = scrollY; pos = stops.map(function (el) { var r = el.getBoundingClientRect(); return r.top + y + r.height / 2; });
    pin = sec.getBoundingClientRect().top + y; if (back) pos.unshift(line(pin)), pos[1] = mix(pos[0], pos[2], .58); else pos[0] = Math.max(pos[0], line(0));
    if (sky && sky.globe) { pos.push(line(next.getBoundingClientRect().top + y)); end = line(sec.getBoundingClientRect().bottom + y - H); }
    pins.forEach(function (p) { p.w = p.el.lastChild.offsetWidth + 16; }); keyframes(); ask();
  }
  function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * t * (t * (t * 6 - 15) + 10); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function cam() {
    var l = line(scrollY), i = 0;
    while (i < pos.length - 2 && l > pos[i + 1]) i++;
    var f = Math.max(0, Math.min(1, (l - pos[i]) / (pos[i + 1] - pos[i]))), a = keys[i], b = keys[i + 1];
    var out = back && i === 0, exit = b.at === 'leave', fo = exit ? Math.max(0, (f - .1) / .9) : Math.min(1, f / .94), e = reduce ? (f < .5 ? 0 : 1) : out || exit ? fo * fo * (3 - 2 * fo) : ease((f - .22) / .56), z = Math.exp(mix(Math.log(a.z), Math.log(b.z), e)), g = out ? (1 / z - 1 / a.z) / (1 / b.z - 1 / a.z) : e;
    var dl = ((b.lon - a.lon + 540) % 360) - 180, far = Math.hypot(dl, b.lat - a.lat) / 130;
    var dip = a.id && b.id ? Math.min(.55, .2 + far * .35) : 0, hop = Math.sin(Math.PI * e);
    return { i: i, f: f, e: e, act: f < .5 ? i : i + 1, out: out, exit: exit, done: exit && f >= 1 ? Math.min(1, (l - pos[i + 1]) / (end - pos[i + 1])) : 0, roll: exit ? b.roll * e : 0, s: exit ? b.s * e : 0, lon: a.lon + dl * g, lat: mix(a.lat, b.lat, g), k: exit ? a.k : mix(a.k, b.k, e), z: z * (1 - dip * hop), x: mix(a.x, b.x, e), y: mix(a.y, b.y, e), tilt: mix(a.tilt, b.tilt, e) * (1 - .4 * hop * (dip ? 1 : 0)), night: mix(a.night, b.night, e) * (1 - .8 * hop * (dip ? 1 : 0)) };
  }
  function globe(c) { return c.exit ? c.e : ease((c.k - .8) / .2); }
  function project(c, lon, lat) {
    var l = (((lon - c.lon + 540) % 360 + 360) % 360 - 180) * D, p = lat * D, half = H / 2, x, y, seen = 1;
    if (c.k > .8) {
      var g = ease((c.k - .8) / .2), y0 = c.lat * D, n = [Math.sin(l) * Math.cos(p), Math.sin(p), Math.cos(l) * Math.cos(p)], yy = n[1] * Math.cos(y0) - n[2] * Math.sin(y0), zz = n[1] * Math.sin(y0) + n[2] * Math.cos(y0);
      x = n[0]; y = yy; seen = Math.max(0, Math.min(1, zz * 3)) * g;
    } else {
      x = Math.sin(l * c.k) / c.k * (1 - c.k + c.k * Math.cos(p)); y = Math.sin(p * c.k) / c.k - Math.sin(c.lat * D * c.k) / c.k;
      if (Math.abs(l * c.k) > 1.5) seen = 0;
    }
    x *= c.z; y *= c.z; var dn = 1 + c.tilt * y; if (dn < .2) seen = 0;
    return [c.x * W + x / dn * half, c.y * H - y / dn * half, seen];
  }

  var names = {}, pins = [];
  Object.keys(LANDS).forEach(function (id) {
    var L = LANDS[id], a = document.createElement('a'); a.className = 'tag'; a.href = (document.getElementById('p-' + id) ? '#p-' : 'projects.html#p-') + id; a.textContent = L.t; tags.appendChild(a); names[id] = { el: a, L: L };
    L.pins.forEach(function (t, i) { var s = document.createElement('span'); s.className = 'pin' + (i ? '' : ' peak'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<i></i><b>' + t + '</b>'; tags.appendChild(s); pins.push({ el: s, id: id, at: L.p[i], w: 0 }); });
  });
  var shown = '';
  function place(c) {
    var act = keys[c.act].id, off = Math.abs(c.f - (c.act === c.i ? 0 : 1)), clear = Math.max(0, Math.min(1, (.30 - off) / .1));
    var all = keys[c.act].at === 'all' ? Math.max(0, Math.min(1, (.34 - off) / .12)) : 0;
    Object.keys(names).forEach(function (id) {
      var n = names[id], q = project(c, n.L.c[0], n.L.c[1]), dim = act ? (id === act ? 0 : (narrow ? 0 : .55 * clear)) : Math.max(all, c.k > .8 ? q[2] * clear * .0 : 0), o = q[2] * dim;
      if (act && !narrow && q[0] < W * .46) o = 0;
      if (q[0] < 30 || q[0] > W - 30 || q[1] < 70 || q[1] > H - 20) o = 0;
      n.el.style.transform = 'translate(' + q[0].toFixed(1) + 'px,' + q[1].toFixed(1) + 'px) translate(-50%,-50%)'; n.el.style.opacity = o.toFixed(2); n.el.style.visibility = o > .05 ? 'visible' : 'hidden'; n.el.classList.toggle('big', all > 0);
    });
    pins.forEach(function (p) {
      if (p.id !== act) { p.el.style.visibility = 'hidden'; return; }
      var q = project(c, p.at[0], p.at[1]); p.el.style.visibility = clear > .03 ? 'visible' : 'hidden'; p.el.style.opacity = clear.toFixed(2);
      p.el.style.transform = 'translate(' + q[0].toFixed(1) + 'px,' + q[1].toFixed(1) + 'px)'; p.el.classList.toggle('flip', q[0] + p.w > W - 6);
    });
    var key = keys[c.act].at;
    if (key !== shown) { shown = key; rail.forEach(function (a) { var on = a.dataset.land === key; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); view.dataset.at = keys[c.act].id ? 'land' : key === 'globe' ? key : 'all'; }
  }
  var queued = false, vis = false;
  function ask() { if (!queued && vis) { queued = true; requestAnimationFrame(paint); } }
  function paint(now) {
    queued = false; if (!W) return;
    if (back) {
      var away = scrollY > pin && view.classList.contains('ready'); root.classList.toggle('away', away);
      if (scrollY > 0) want('littleboss');
      if (!away) { said.style.opacity = said.style.pointerEvents = ''; if (warm) return; }
      warm = view.classList.contains('ready');
    }
    var c = cam(), id = c.out || c.exit ? 'littleboss' : keys[c.act].id, nx = keys[Math.min(keys.length - 1, c.act + 1)].id; if (!back || away) want(id), want(nx); if (away) want(keys[2].id);
    if (away) { var left = c.out ? 1 - ease((c.e - .15) / .5) : 0; said.style.opacity = left; said.style.pointerEvents = left > .5 ? '' : 'none'; }
    view.style.opacity = c.done ? 1 - c.done : ''; view.style.visibility = c.done === 1 ? 'hidden' : ''; if (c.done === 1) { place(c); return; }
    var show = H + (full - H) * (c.out ? 1 - ease((c.e - .5) / .5) : 0); if (full > H) view.style.clipPath = 'inset(0 0 ' + (H - show).toFixed(1) + 'px)';
    var t = id && tiles[id], ta = t && t.n === 2 ? Math.min(1, (now - t.at) / 350) * (c.out || c.exit ? 1 - ease((c.e - .3) / .4) : 1) : 0, g = globe(c), L = id ? LANDS[id] : LANDS.nulbom, px = canvas.height / full, half = H * px / 2;
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, W0); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, L0);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, ta > 0 ? t.c : blank); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, ta > 0 ? t.l : blankL);
    gl.uniform2f(U.C, c.x * canvas.width, canvas.height - c.y * H * px); gl.uniform2f(U.R, canvas.width, canvas.height); gl.uniform1f(U.V, c.out ? 1 - Math.min(1, c.e * 1.6) : 0); gl.uniform1f(U.H, half); gl.uniform1f(U.Z, c.z); gl.uniform1f(U.K, c.k);
    gl.uniform1f(U.Y, mix(Math.sin(c.lat * D * c.k) / c.k, c.lat * D, g)); gl.uniform1f(U.G, g); gl.uniform1f(U.S, c.s); gl.uniform1f(U.Q, c.roll); gl.uniform1f(U.X, c.done ? 1 : 0); var bend = c.s / c.z / Math.sqrt(1 - c.s * c.s) * 2 / H; gl.uniform2f(U.O, (c.x - .5) * W * bend, (.5 - c.y) * H * bend);
    gl.uniform1f(U.Tilt, c.tilt); gl.uniform1f(U.Lon, c.lon); gl.uniform1f(U.Night, c.night); gl.uniform1f(U.A, ta);
    gl.uniform4f(U.B, L.b[0], L.b[1], 1 / (L.b[2] - L.b[0]), 1 / (L.b[1] - L.b[3])); gl.uniform3f(U.F, L.c[0], L.c[1], Math.max(L.z[0] * Math.cos(L.c[1] * D), L.z[1]) / 2);
    gl.drawArrays(gl.TRIANGLES, 0, 3); place(c); if (t && t.n === 2 && now - t.at < 350) ask();
  }
  new IntersectionObserver(function (es) { vis = es[0].isIntersecting; if (vis) { start(); measure(); } }, { rootMargin: '100% 0px' }).observe(sec);
  addEventListener('scroll', ask, { passive: true });
  if (back) addEventListener('load', function () { setTimeout(function () { want('littleboss'); want('nulbom'); }, 2000); });
  if (sky) sky.tell = measure;
  new ResizeObserver(measure).observe(sec.parentNode); addEventListener('resize', measure);
  canvas.addEventListener('webglcontextlost', function () { sec.classList.add('flat'); });
})();
