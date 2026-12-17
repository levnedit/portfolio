/* =========================================================
   Живой фон. Два оформления (выбор — <html data-look>, см. LOOKS):
   «Чёрный шёлк» (noir, SILK) — глянцевые складки, по ним бегут блики от курсора;
   «Шторм» (storm, FOG): полноэкранный шейдер (WebGL1) под всем сайтом —
   грозовое небо, облака, хребты в дымке. Реагирует на курсор (параллакс),
   прокрутку (скорость разгоняет облака и туман, горы уходят вверх, фон слегка темнеет)
   и наведение на работы (вспышка акцента у курсора).
   (Другие варианты — шёлк, воронка, светлый туман — есть в истории git.)
   ========================================================= */

export const LOOKS = {
  noir:  { mode: 'SILK', dark: true, accent: '#e3120b' },
  storm: { mode: 'FOG',  dark: true, accent: '#c6ff1a' },
  mono:  { mode: 'FOG',  dark: true, accent: '#ffffff', mono: true },
};
export function currentLook() {
  const id = document.documentElement.dataset.look;
  return { id: LOOKS[id] ? id : 'noir', ...(LOOKS[id] || LOOKS.noir) };
}

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uPhase, uScroll, uVel, uDark, uPulse, uCalm;
uniform vec2 uMouse, uFocus;
uniform vec3 uAccent;
// свет от красных слов заголовков: xy — центр, zw — полуразмеры (в координатах p), uLightA — сила
uniform vec4 uLights[5];
uniform float uLightA[5];

float hash(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + vec2(1.7, 9.2); a *= 0.5; }
  return v;
}

/* ---------- SILK: глянцевые складки, по ним бегут блики ---------- */
float silkH(vec2 p, float t) {
  vec2 q = p;
  q += 0.28 * vec2(sin(q.y * 1.6 + t * 0.9), sin(q.x * 1.2 - t * 0.7));
  float h = sin(q.x * 2.1 + q.y * 1.2 + t) * 0.55;
  h += sin(-q.x * 1.0 + q.y * 2.7 - t * 1.3 + sin(q.x * 1.4 + t) * 1.3) * 0.32;
  h += sin(length(q - vec2(0.7, -0.35)) * 3.6 - t * 1.6) * 0.14;
  return h;
}
vec3 scene(vec2 p, out float strength) {
  float t = uPhase;
#if defined(SILK)
  p = p * 1.45 + uMouse * vec2(0.06, -0.05);
  float e = 0.003;
  float h = silkH(p, t);
  vec2 g = vec2(silkH(p + vec2(e, 0.0), t) - h, silkH(p + vec2(0.0, e), t) - h) / e;
  vec3 n = normalize(vec3(-g * 0.75, 1.0));
  vec3 L = normalize(vec3(-0.45 + uMouse.x * 0.7, 0.55 - uMouse.y * 0.5, 0.75));
  float dif = clamp(dot(n, L), 0.0, 1.0);
  float spec = pow(clamp(dot(reflect(-L, n), vec3(0.0, 0.0, 1.0)), 0.0, 1.0), 42.0);
  float fres = pow(1.0 - n.z, 1.5);
  // композиция: складки сильнее справа-сверху, слева у текста спокойнее
  float comp = smoothstep(-1.1, 0.7, p.x * 0.9 + p.y * 0.5);
  strength = comp;
  float soft = pow(dif, 4.0);
  vec3 dark = vec3(0.025) + vec3(0.42) * soft + vec3(1.0) * spec + uAccent * fres * 0.12;
  vec3 light = vec3(0.935, 0.932, 0.915) * (0.60 + 0.40 * pow(dif, 1.6)) + vec3(0.12) * spec;
  vec3 baseC = mix(vec3(0.925, 0.922, 0.905), vec3(0.03), uDark);
  return mix(baseC, mix(light, dark, uDark), 0.3 + 0.7 * comp);
#else
  // FOG: туманный пейзаж — небо, облака, хребты в дымке; при прокрутке горы уходят вверх
  vec3 skyD = mix(vec3(0.16, 0.165, 0.175), vec3(0.50, 0.505, 0.51), smoothstep(-0.45, 0.7, p.y));
  vec3 skyL = mix(vec3(0.97, 0.968, 0.958), vec3(0.86, 0.862, 0.855), smoothstep(-0.4, 0.7, p.y));
  vec3 sky = mix(skyL, skyD, uDark);
  float cl = fbm(vec2(p.x * 1.2 - t * 0.25, p.y * 2.2 + t * 0.05) + uMouse * 0.05);
  sky = mix(sky, sky * mix(1.04, 0.70, uDark), smoothstep(0.35, 0.8, cl) * 0.9);
  vec3 col = sky;
  vec3 rockD = vec3(0.018), rockL = vec3(0.50, 0.50, 0.49);
  vec3 rock = mix(rockL, rockD, uDark);
  strength = 0.0;
  for (int i = 3; i >= 0; i--) {
    float z = float(i);
    float par = 1.0 / (1.0 + z * 0.8);
    float x = p.x + uMouse.x * 0.05 * par + t * 0.02 * par + z * 3.7;
    // при прокрутке горы уходят вверх вместе со страницей (ближние быстрее — параллакс);
    // подъём плавно замедляется, чтобы хребты не закрыли всё небо (останавливаются около середины экрана)
    float rise = 1.0 - exp(-uScroll);
    float base = -0.18 - 0.11 * (3.0 - z) + rise * 0.55 * par;
    float ridge = 1.0 - abs(noise(vec2(x * 2.2, z * 7.0)) * 2.0 - 1.0);
    float hgt = base + 0.28 * fbm(vec2(x * 1.3, z * 5.0)) + 0.08 * ridge * par;
    float inside = smoothstep(0.004, -0.004, p.y - hgt);
    float tex = fbm(vec2(x * 9.0, p.y * 9.0)) * 0.35;
    float haze = clamp(z * mix(0.24, 0.2, uDark) + mix(0.1, 0.0, uDark), 0.0, 0.85);
    vec3 lc = mix(rock * (0.8 + tex), sky, haze);
    col = mix(col, lc, inside);
    strength = max(strength, inside * (1.0 - haze));
    // туман у подножия хребта
    float mist = fbm(vec2(x * 1.6 - t * 0.35, p.y * 4.0 + z));
    float band = smoothstep(0.25, 0.0, abs(p.y - hgt + 0.06)) * smoothstep(0.35, 0.75, mist);
    col = mix(col, sky * mix(1.02, 1.15, uDark), band * 0.75);
  }
  return col;
#endif
}

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  float strength;
  vec3 col = scene(p, strength);
#if defined(SILK)
  // под контентом шёлк затихает, чтобы не мешать тексту
  col = mix(col, mix(vec3(0.04), col, 0.45), uCalm);
#else
  // при первой прокрутке фон чуть темнеет (за первый экран)
  col *= 1.0 - 0.2 * smoothstep(0.0, 1.0, uScroll);
#endif
  // виньетка
  vec2 v = gl_FragCoord.xy / uRes - 0.5;
  col *= 1.0 - dot(v, v) * mix(0.12, 0.6, uDark);
  // вспышка акцента у курсора (наведение на работы)
  vec2 m = vec2(uMouse.x, -uMouse.y) * vec2(uRes.x / uRes.y, 1.0) * 0.5;
  col = mix(col, uAccent, uPulse * 0.22 * exp(-length(p - m) * 3.0));
  // красные слова светят на фон: мягкое пятно по форме слова, слегка «дышит»
  for (int i = 0; i < 5; i++) {
    vec2 d = (p - uLights[i].xy) / uLights[i].zw;
    float g = exp(-dot(d, d) * 1.1);
    col = mix(col, uAccent, uLightA[i] * g * (0.085 + 0.015 * sin(uTime * 1.3 + float(i) * 1.7)));
  }
  // плёночное зерно (в «Монохроме» — заметнее, это его фактура)
#if defined(MONO)
  col = vec3(dot(col, vec3(0.299, 0.587, 0.114)));
  col += (hash(gl_FragCoord.xy + fract(uTime * 7.0) * 100.0) - 0.5) * 0.075;
#else
  col += (hash(gl_FragCoord.xy + fract(uTime * 7.0) * 100.0) - 0.5) * 0.035;
#endif
  gl_FragColor = vec4(col, 1.0);
}
`;

export function createBackground(look) {
  const canvas = document.createElement('canvas');
  canvas.className = 'bg';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;

  const compile = (type, src) => {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  };
  let prog;
  try {
    prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, `#define ${look.mode}\n${look.mono ? '#define MONO\n' : ''}${FRAG}`));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  } catch (err) {
    console.warn('Фон-шейдер не собрался:', err);
    return null;
  }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const U = {};
  ['uRes', 'uTime', 'uPhase', 'uScroll', 'uVel', 'uDark', 'uPulse', 'uCalm', 'uMouse', 'uFocus', 'uAccent']
    .forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));
  U.uLights = gl.getUniformLocation(prog, 'uLights[0]');
  U.uLightA = gl.getUniformLocation(prog, 'uLightA[0]');
  gl.uniform3fv(U.uAccent, hex(look.accent));

  document.body.prepend(canvas);

  // фон мягкий — рендерим в пониженном разрешении (слабая видеокарта), браузер растягивает
  const BASE = look.mode === 'FOG' ? 0.4 : 0.5;
  let SCALE = BASE;
  function resize() {
    canvas.width = Math.max(2, Math.round(innerWidth * SCALE));
    canvas.height = Math.max(2, Math.round(innerHeight * SCALE));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
  }
  resize();
  addEventListener('resize', resize);

  let phase = 0;
  const lightV = new Float32Array(20), lightA = new Float32Array(5);
  return {
    canvas,
    // слабый компьютер: main.js понижает разрешение фона (f — доля от обычного)
    setScale(f) { SCALE = BASE * f; resize(); },
    // s: { time, dt, scroll (экраны), vel (-1..1), dark (0..1), pulse, calm, mouse {x,y}, focus {x,y} в NDC }
    update(s) {
      if (document.hidden) return;
      phase += s.dt * (0.12 + Math.abs(s.vel) * 0.9);
      const aspect = canvas.width / canvas.height;
      gl.uniform1f(U.uTime, s.time);
      gl.uniform1f(U.uPhase, phase);
      gl.uniform1f(U.uScroll, s.scroll);
      gl.uniform1f(U.uVel, s.vel);
      gl.uniform1f(U.uDark, s.dark);
      gl.uniform1f(U.uPulse, s.pulse);
      gl.uniform1f(U.uCalm, s.calm);
      gl.uniform2f(U.uMouse, s.mouse.x, s.mouse.y);
      gl.uniform2f(U.uFocus, s.focus.x * aspect * 0.5, s.focus.y * 0.5);
      // свет от слов: прямоугольники в px окна → координаты шейдера (центр экрана, единица — высота)
      const L = s.lights || [];
      for (let i = 0; i < 5; i++) {
        const r = L[i];
        if (r) {
          const H = innerHeight;
          lightV[i * 4] = (r.x + r.w / 2 - innerWidth / 2) / H;
          lightV[i * 4 + 1] = -(r.y + r.h / 2 - H / 2) / H;
          lightV[i * 4 + 2] = Math.max(r.w / H * 0.75, 0.05);
          lightV[i * 4 + 3] = Math.max(r.h / H * 1.3, 0.05);
          lightA[i] = r.a;
        } else { lightA[i] = 0; lightV[i * 4 + 2] = lightV[i * 4 + 3] = 1; }
      }
      gl.uniform4fv(U.uLights, lightV);
      gl.uniform1fv(U.uLightA, lightA);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
