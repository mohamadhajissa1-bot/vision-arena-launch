/* What is behind everything: the loading screen's crimson smoke with light behind it,
   the tiger lines cut through it, embers, and the sparks of the launch. */
(function () {
  const sky = document.getElementById('sky');
  const fx = document.getElementById('fx');
  const small = window.innerWidth < 760;
  const WIDE = small ? 420 : 720;

  const FRAGMENT = `
precision highp float;
uniform vec2 size; uniform float time; uniform float energy; uniform vec2 mouse; uniform float burst;
float hash(vec2 p) { p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p; a *= 0.5; }
  return v;
}
float claw(float d, float w) { return exp(-abs(d) / (w * 2.0)); }
void main() {
  vec2 p = (gl_FragCoord.xy - vec2(0.5, 0.6) * size) / size.y + mouse * 0.014;
  float t = time * (0.06 + 0.05 * energy);
  vec2 q = vec2(fbm(p * 2.0 + vec2(0.0, -t * 2.0)), fbm(p * 2.0 + vec2(5.2, t)));
  float smoke = fbm(p * 2.2 + q * 1.5 + vec2(t * 0.8, -t * 1.6));
  float wisps = fbm(p * 4.6 + q * 2.4 - vec2(t, t * 2.6));

  float far = length(p * vec2(0.7, 1.0));
  float light = exp(-far * (2.6 - 0.9 * energy)) * (0.8 + 0.6 * energy + 1.6 * burst);
  vec3 crimson = vec3(0.80, 0.085, 0.125);
  smoke = smoothstep(0.22, 0.86, smoke);
  vec3 col = vec3(0.020, 0.020, 0.024);
  col += crimson * light * (0.05 + 0.95 * smoke * smoke);
  col += vec3(0.95, 0.22, 0.18) * pow(wisps, 3.5) * light * (0.8 + burst);
  col += vec3(0.07, 0.065, 0.08) * smoke * 0.4;

  // The tiger lines, cut through the smoke.
  float d = p.x + p.y * -0.51;
  float fade = exp(-p.y * p.y * 2.6);
  float lit = claw(d + 0.083, 0.030) + 0.6 * claw(d - 0.066, 0.019);
  col += crimson * lit * fade * (0.16 + 0.6 * smoke) * (0.5 + 0.8 * energy + 2.0 * burst);

  col *= 1.0 - 0.42 * smoothstep(0.35, 1.35, far);
  col += (hash(gl_FragCoord.xy + fract(time)) - 0.5) * 0.016;
  gl_FragColor = vec4(pow(max(col, 0.0), vec3(0.94)), 1.0);
}`;

  function makeSmoke() {
    const gl = sky.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
    if (!gl) return null;
    const compile = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, 'attribute vec2 at; void main() { gl_Position = vec4(at, 0.0, 1.0); }'));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.bindAttribLocation(program, 0, 'at');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const at = {};
    for (const name of ['size', 'time', 'energy', 'mouse', 'burst']) at[name] = gl.getUniformLocation(program, name);
    return (time, energy, mouse, burst) => {
      const high = Math.max(1, Math.round((WIDE * window.innerHeight) / Math.max(1, window.innerWidth)));
      if (sky.width !== WIDE || sky.height !== high) {
        sky.width = WIDE;
        sky.height = high;
        gl.viewport(0, 0, WIDE, high);
      }
      gl.uniform2f(at.size, WIDE, high);
      gl.uniform1f(at.time, time);
      gl.uniform1f(at.energy, energy);
      gl.uniform2f(at.mouse, mouse.x, -mouse.y);
      gl.uniform1f(at.burst, burst);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  let smoke = null;
  try { smoke = makeSmoke(); } catch (e) { /* no graphics for it */ }

  // ── embers and sparks ──────────────────────────────────────────────────────
  const pen = fx.getContext('2d');
  const sprite = (stops) => {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const s = c.getContext('2d');
    const g = s.createRadialGradient(16, 16, 0, 16, 16, 16);
    stops.forEach(([at, colour]) => g.addColorStop(at, colour));
    s.fillStyle = g;
    s.fillRect(0, 0, 32, 32);
    return c;
  };
  const ember = sprite([[0, 'rgba(255,214,190,1)'], [0.18, 'rgba(255,110,96,0.9)'], [0.5, 'rgba(215,53,67,0.28)'], [1, 'rgba(215,53,67,0)']]);
  const white = sprite([[0, 'rgba(255,255,255,1)'], [0.2, 'rgba(255,220,210,0.9)'], [0.55, 'rgba(232,86,98,0.3)'], [1, 'rgba(215,53,67,0)']]);

  const born = (old) => ({ x: Math.random(), y: old ? Math.random() : 1.05, r: 1.5 + Math.random() ** 3 * 7, up: 0.02 + Math.random() * 0.06, sway: Math.random() * 6.3 });
  const embers = Array.from({ length: small ? 34 : 60 }, () => born(true));
  let sparks = [];
  let rings = [];
  const SHARD = ['#d73543', '#e85662', '#f2efe8', '#8d2130', '#ffffff'];

  function drawFx(dt, time, energy) {
    const w = window.innerWidth, h = window.innerHeight;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (fx.width !== Math.round(w * dpr) || fx.height !== Math.round(h * dpr)) {
      fx.width = Math.round(w * dpr);
      fx.height = Math.round(h * dpr);
    }
    pen.setTransform(dpr, 0, 0, dpr, 0, 0);
    pen.clearRect(0, 0, w, h);
    pen.globalCompositeOperation = 'lighter';
    const unit = Math.min(w / 1920, h / 1080) * (small ? 1.6 : 1);

    embers.forEach((e, i) => {
      e.y -= e.up * dt * (1 + energy * 2.2);
      e.x += Math.sin(time * 0.7 + e.sway) * 0.012 * dt;
      if (e.y < -0.05) embers[i] = born(false);
      pen.globalAlpha = Math.max(0, Math.min(1, (1.05 - e.y) * 4, e.y * 1.6)) * (0.35 + 0.4 * Math.sin(time * 2 + e.sway * 5) ** 2 + 0.25 * energy);
      const r = e.r * unit * 2;
      pen.drawImage(ember, e.x * w - r, e.y * h - r, r * 2, r * 2);
    });

    rings = rings.filter((g) => (g.life += dt) < g.max);
    rings.forEach((g) => {
      if (g.life <= 0) return; // a ring that starts a little later
      const k = g.life / g.max;
      pen.globalAlpha = (1 - k) ** 1.6;
      pen.strokeStyle = g.colour;
      pen.lineWidth = g.width * (1 - k) + 1;
      pen.shadowColor = 'rgba(215,53,67,0.9)';
      pen.shadowBlur = 20;
      pen.beginPath();
      pen.arc(g.x, g.y, g.size * (1 - (1 - k) ** 3), 0, Math.PI * 2);
      pen.stroke();
      pen.shadowBlur = 0;
    });

    sparks = sparks.filter((s) => (s.life += dt) < s.max);
    sparks.forEach((s) => {
      s.vx *= 1 - s.drag * dt;
      s.vy = s.vy * (1 - s.drag * dt) + s.fall * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.spin += s.vs * dt;
      const k = s.life / s.max;
      pen.globalAlpha = Math.min(1, (1 - k) * 1.6);
      if (s.shard) {
        pen.globalCompositeOperation = 'source-over';
        pen.save();
        pen.translate(s.x, s.y);
        pen.rotate(s.spin);
        pen.transform(1, 0, -0.45, 1, 0, 0);
        pen.fillStyle = s.colour;
        pen.fillRect(-s.size * 0.25, -s.size, s.size * 0.5, s.size * 2 * (0.4 + 0.6 * Math.abs(Math.cos(s.spin * 1.7))));
        pen.restore();
        pen.globalCompositeOperation = 'lighter';
      } else {
        const r = s.size * (1 - k * 0.5);
        pen.drawImage(s.hot ? white : ember, s.x - r, s.y - r, r * 2, r * 2);
      }
    });
    pen.globalAlpha = 1;
    pen.globalCompositeOperation = 'source-over';
  }

  /** A blast of sparks and shards from x, y (pixels). power 0..1. */
  function blast(x, y, power = 1) {
    const w = window.innerWidth, h = window.innerHeight;
    const reach = Math.max(w, h) * (0.55 + 0.6 * power);
    const count = Math.round((small ? 140 : 260) * power);
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = reach * (0.25 + Math.random() ** 0.7 * 0.9);
      const shard = Math.random() < 0.3;
      sparks.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.8 - reach * 0.15, drag: shard ? 1.6 : 2.4, fall: shard ? 520 : 260,
        life: 0, max: 1.4 + Math.random() * 2.2, size: shard ? 6 + Math.random() * 10 : 6 + Math.random() * 18,
        shard, hot: Math.random() < 0.35, spin: Math.random() * 6, vs: (Math.random() - 0.5) * 14, colour: SHARD[(Math.random() * SHARD.length) | 0],
      });
    }
    rings.push({ x, y, life: 0, max: 1.2, size: reach * 0.9, width: 14 * power + 2, colour: 'rgba(255,170,160,0.9)' });
    rings.push({ x, y, life: -0.12, max: 1.5, size: reach * 0.6, width: 6, colour: 'rgba(215,53,67,0.9)' });
  }

  /** A soft beat: one ring, a few sparks. */
  function pulse(x, y) {
    rings.push({ x, y, life: 0, max: 0.9, size: Math.min(window.innerWidth, window.innerHeight) * 0.42, width: 5, colour: 'rgba(232,86,98,0.85)' });
    for (let i = 0; i < 18; i += 1) {
      const a = Math.random() * Math.PI * 2, v = 160 + Math.random() * 260;
      sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: 3, fall: 60, life: 0, max: 0.8 + Math.random() * 0.6, size: 6 + Math.random() * 10, hot: true, spin: 0, vs: 0 });
    }
  }

  /** Sparks rising from the bottom edge, for a while after the launch. */
  function fountain(power = 1) {
    const w = window.innerWidth, h = window.innerHeight;
    for (let i = 0; i < 8 * power; i += 1) {
      const x = Math.random() * w;
      sparks.push({ x, y: h + 10, vx: (Math.random() - 0.5) * 80, vy: -(h * (0.5 + Math.random() * 0.7)), drag: 0.9, fall: 260, life: 0, max: 2 + Math.random() * 1.5, size: 5 + Math.random() * 12, hot: Math.random() < 0.3, spin: 0, vs: 0 });
    }
  }

  const world = { energy: 0, burst: 0, mouse: { x: 0, y: 0 }, fountain: 0, blast, pulse };
  let last = 0, energy = 0, burst = 0;
  const eased = { x: 0, y: 0 };
  const STEP = small ? 31 : 15;

  function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < STEP) return;
    const dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    energy += (world.energy - energy) * Math.min(1, dt * 1.5);
    burst += (world.burst - burst) * Math.min(1, dt * 6);
    world.burst *= Math.max(0, 1 - dt * 0.45);
    eased.x += (world.mouse.x - eased.x) * Math.min(1, dt * 3);
    eased.y += (world.mouse.y - eased.y) * Math.min(1, dt * 3);
    if (world.fountain > 0) { world.fountain -= dt; fountain(Math.min(1, world.fountain / 3)); }
    const root = document.documentElement.style;
    root.setProperty('--energy', energy.toFixed(3));
    root.setProperty('--mx', eased.x.toFixed(3));
    root.setProperty('--my', eased.y.toFixed(3));
    if (smoke) smoke(now / 1000 + 20, energy, eased, burst);
    drawFx(dt, now / 1000, energy);
  }
  requestAnimationFrame(frame);

  window.addEventListener('pointermove', (e) => {
    world.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    world.mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
  });

  window.visionSky = world;
})();
