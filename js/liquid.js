/* =========================================================
   Косая черта из логотипа «в жидком металле» — над камерой на первом экране.
   Шейдер — адаптация Liquid Logo (Alan Ang, github.com/collidingScopes/liquid-logo, MIT License,
   Copyright (c) 2025 Alan Ang), который основан на шейдере «Plasma» XorDev. Пресет «Chrome».
   Отличия: одна форма (черта из SVG логотипа) вместо загруженной картинки, без интерфейса и экспорта,
   рисуется только пока первый экран виден и вкладка активна.
   ========================================================= */

const VERT = 'attribute vec2 aPos; void main() { gl_Position = vec4(aPos, 0.0, 1.0); }';

const FRAG = `
precision highp float;
uniform vec2 u_resolution;
uniform float u_time;
uniform sampler2D u_logo;

// пресет «Chrome» из liquid-logo (noiseIntensity — значение интерфейса по умолчанию)
const float SPEED = 0.4;
const float ITER = 15.0;
const float SCALE = 3.12;
const float DOT_FACTOR = 0.04;
const float DOT_MUL = 0.21;
const float V_OFFSET = 5.1;
const float INTENSITY = 0.07;
const float EXP_FACTOR = 0.2;
const vec3 COLOR_F = vec3(1.1, 0.7, 0.9);
const float COLOR_SHIFT = 0.9;
const float NOISE = 4.0;
const float INTERACT = 0.4;

float random(vec2 st) { return fract(sin(dot(st, vec2(12.9898, 78.233))) * 43758.5453123); }
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float detectEdges(vec2 uv, float threshold) {
  float dx = 1.0 / u_resolution.x;
  float dy = 1.0 / u_resolution.y;
  vec4 c = texture2D(u_logo, uv);
  float diff = length(c - texture2D(u_logo, uv - vec2(dx, 0.0))) + length(c - texture2D(u_logo, uv + vec2(dx, 0.0)))
             + length(c - texture2D(u_logo, uv - vec2(0.0, dy))) + length(c - texture2D(u_logo, uv + vec2(0.0, dy)));
  return smoothstep(0.0, threshold, diff);
}

void main() {
  vec2 r = u_resolution;
  vec2 FC = gl_FragCoord.xy;
  float time = u_time * SPEED;
  vec2 uv = FC / r;
  vec2 logoUV = vec2(uv.x, 1.0 - uv.y);
  float logoAlpha = texture2D(u_logo, logoUV).a;
  if (logoAlpha <= 0.1) discard;

  float edge = detectEdges(logoUV, 0.2) * INTERACT;
  // узор крупнее, чем в оригинале: черта маленькая, и мелкие ячейки читаются как фольга
  vec2 p = (FC * 2.0 - r) / r.y * 0.6;
  vec2 l = vec2(0.0);
  l.x += abs(DOT_FACTOR - dot(p, p)) * DOT_MUL;
  vec2 v = p * (1.0 - l.x) / SCALE;
  v += vec2(sin(edge * 10.0), cos(edge * 8.0)) * edge * 20.0;
  float flowNoise = snoise(vec3(p * 2.0, time * 0.15)) * NOISE;
  v += vec2(flowNoise, flowNoise * 0.7);

  vec4 o = vec4(0.0);
  for (float i = 0.0; i < 16.0; i++) {
    if (i >= ITER) break;
    float idx = i + 1.0;
    vec2 offset = cos(v.yx * idx + vec2(0.0, idx) + time) / idx + V_OFFSET;
    if (edge > 0.1) offset *= 1.0 + edge * 4.0;
    v += offset;
    o += (sin(vec4(v.x, v.y, v.y, v.x)) + 1.0) * abs(v.x - v.y) * INTENSITY;
  }
  o = o.wxyz * COLOR_SHIFT + o * (1.0 - COLOR_SHIFT);
  vec4 expPy = exp(p.y * vec4(COLOR_F, 0.0));
  float expLx = exp(-EXP_FACTOR * l.x);
  vec4 ratio = expPy * expLx / o;
  vec4 exp2x = exp(2.0 * ratio);
  o = (exp2x - 1.0) / (exp2x + 1.0);
  o += vec4(random(FC / 1.5 + time * 0.0004) * 0.12 - 0.075);

  // металлический блик по краю
  float hl = pow(0.5 + 0.5 * sin(edge * 6.0), 8.0) * edge;
  o.rgb += hl * vec3(0.4, 0.3, 0.5);
  o = clamp(o, 0.0, 1.0);

  vec4 col = mix(o, vec4(o.rgb * 0.8 + 0.2, logoAlpha), 0.3);
  col.rgb += pow(edge * 1.2, 4.0) * vec3(0.6, 0.7, 0.8);
  // сайт тёмно-серый — металл без цветного отлива, чуть холодный, с глубокими тенями
  float lum = dot(col.rgb, vec3(0.299, 0.587, 0.114));
  col.rgb = mix(vec3(lum), col.rgb, 0.25) * vec3(0.97, 0.99, 1.03);
  col.rgb = smoothstep(0.18, 0.98, col.rgb);
  // объём: к краям формы металл темнеет, как у отлитой полоски
  vec2 k = vec2(0.1 * r.y / r.x, 0.05);
  float inner = (texture2D(u_logo, logoUV + vec2(k.x, 0.0)).a + texture2D(u_logo, logoUV - vec2(k.x, 0.0)).a
               + texture2D(u_logo, logoUV + vec2(0.0, k.y)).a + texture2D(u_logo, logoUV - vec2(0.0, k.y)).a) * 0.25;
  col.rgb *= mix(0.45, 1.0, smoothstep(0.4, 1.0, inner));
  gl_FragColor = vec4(col.rgb, logoAlpha);
}
`;

/**
 * host — элемент с готовым SVG-слешем внутри (он же запасной вариант без WebGL).
 * pathD — контур черты, box — её рамка в координатах SVG логотипа [x, y, w, h].
 */
export function createLiquidSlash(host, pathD, box) {
  const canvas = document.createElement('canvas');
  canvas.className = 'liquid-slash__gl';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: true, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const uRes = gl.getUniformLocation(prog, 'u_resolution');
  const uTime = gl.getUniformLocation(prog, 'u_time');
  gl.uniform1i(gl.getUniformLocation(prog, 'u_logo'), 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  const tex = gl.createTexture();
  // форма черты → текстура того же размера, что и холст (края — по контуру логотипа)
  function size() {
    const rect = host.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 1.5);
    const w = Math.max(8, Math.round(rect.width * dpr));
    const h = Math.max(8, Math.round(rect.height * dpr));
    if (canvas.width === w && canvas.height === h) return;
    canvas.width = w; canvas.height = h;
    gl.viewport(0, 0, w, h);
    gl.uniform2f(uRes, w, h);
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    ctx.setTransform(w / box[2], 0, 0, h / box[3], -box[0] * w / box[2], -box[1] * h / box[3]);
    ctx.fillStyle = '#fff';
    ctx.fill(new Path2D(pathD));
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
  }

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let visible = true, raf = 0;
  const t0 = performance.now();
  function draw(now) {
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1f(uTime, (now - t0) / 1000 + 20.0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function loop(now) {
    raf = 0;
    if (!visible || document.hidden) return;
    draw(now);
    if (!still) raf = requestAnimationFrame(loop);
  }
  const kick = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(loop); };

  size();
  host.appendChild(canvas);
  host.classList.add('has-gl');
  new IntersectionObserver((e) => { visible = e[0].isIntersecting; kick(); }).observe(host);
  document.addEventListener('visibilitychange', kick);
  addEventListener('resize', () => { size(); kick(); });
  kick();
  return { canvas };
}
