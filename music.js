/* The Vision score, from the loading screen: made here, not loaded.
   Three layers of the same eight bars in D minor. More of them are heard the closer the launch is;
   all of them, and the hit of the claws, when it opens. */
(function () {
  const RATE = 32000, BEAT = 60 / 88, BARS = 8, LENGTH = BARS * 4 * BEAT, TAIL = 4;
  const midi = (n) => 440 * 2 ** ((n - 69) / 12);
  const CHORDS = [[38, 50, 57, 62, 65], [34, 46, 53, 62, 65], [31, 43, 55, 58, 62], [33, 45, 52, 61, 64]];

  async function layer(paint) {
    const c = new OfflineAudioContext(2, Math.ceil((LENGTH + TAIL) * RATE), RATE);
    const out = c.createGain();
    out.connect(c.destination);

    const noise = c.createBuffer(1, RATE * 2, RATE);
    const grain = noise.getChannelData(0);
    for (let i = 0; i < grain.length; i += 1) grain[i] = Math.random() * 2 - 1;

    const hall = c.createBuffer(2, RATE * 3, RATE);
    for (let side = 0; side < 2; side += 1) {
      const tail = hall.getChannelData(side);
      let low = 0;
      for (let i = 0; i < tail.length; i += 1) {
        low = low * 0.6 + (Math.random() * 2 - 1) * 0.4;
        tail[i] = low * (1 - i / tail.length) ** 3.5;
      }
    }
    const room = c.createConvolver();
    room.buffer = hall;
    room.connect(out);

    const voice = (at, d, g, { rise = 0.01, wet = 0, pan = 0 } = {}) => {
      const gain = c.createGain();
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(g, at + rise);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + d);
      const side = c.createStereoPanner();
      side.pan.value = pan;
      gain.connect(side).connect(out);
      if (wet) {
        const send = c.createGain();
        send.gain.value = wet;
        side.connect(send).connect(room);
      }
      return gain;
    };
    const tone = (type, f, at, d, g, how = {}) => {
      const osc = c.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(f, at);
      if (how.to) osc.frequency.exponentialRampToValueAtTime(how.to, at + (how.slide || d));
      osc.detune.value = how.detune || 0;
      let node = osc;
      if (how.cut) {
        const low = c.createBiquadFilter();
        low.type = 'lowpass';
        low.Q.value = how.q || 0.7;
        low.frequency.setValueAtTime(how.cut, at);
        if (how.open) low.frequency.linearRampToValueAtTime(how.open, at + d * 0.5);
        if (how.open) low.frequency.linearRampToValueAtTime(how.cut, at + d);
        node = osc.connect(low);
      }
      node.connect(voice(at, d, g, how));
      osc.start(at);
      osc.stop(at + d + 0.05);
    };
    const air = (f, at, d, g, how = {}) => {
      const src = c.createBufferSource();
      src.buffer = noise;
      src.loop = true;
      const filter = c.createBiquadFilter();
      filter.type = how.kind || 'bandpass';
      filter.Q.value = how.q || 1;
      filter.frequency.setValueAtTime(f, at);
      if (how.to) filter.frequency.exponentialRampToValueAtTime(how.to, at + d);
      src.connect(filter).connect(voice(at, d, g, how));
      src.start(at);
      src.stop(at + d + 0.05);
    };
    paint({ tone, air });

    const long = await c.startRendering();
    const size = Math.round(LENGTH * RATE);
    const loop = c.createBuffer(2, size, RATE);
    for (let side = 0; side < 2; side += 1) {
      const from = long.getChannelData(side), to = loop.getChannelData(side);
      to.set(from.subarray(0, size));
      for (let i = size; i < from.length; i += 1) to[i - size] += from[i];
    }
    return loop;
  }

  const bar = (n) => n * 4 * BEAT;

  function bed({ tone, air }) {
    CHORDS.forEach((notes, i) => {
      const at = bar(i * 2), d = bar(2) + 1.6;
      tone('sine', midi(notes[0]), at, d, 0.2, { rise: 0.5 });
      tone('triangle', midi(notes[0] + 12), at, d, 0.05, { rise: 0.8, cut: 400 });
      notes.slice(1).forEach((n, k) => {
        for (const detune of [-9, 8]) tone('sawtooth', midi(n), at, d, 0.028, { rise: 1.8, cut: 260, open: 820, detune, wet: 0.7, pan: (k - 1.5) * 0.3 + detune / 40 });
      });
      air(300, at, d, 0.02, { rise: 2.5, to: 900, wet: 0.6, q: 0.8 });
    });
  }

  function pulse({ tone, air }) {
    for (let b = 0; b < BARS; b += 1) {
      const root = CHORDS[b >> 1][0];
      for (let e = 0; e < 8; e += 1) {
        const at = bar(b) + (e * BEAT) / 2;
        tone('sawtooth', midi(root + 12), at, 0.26, e % 4 === 0 ? 0.085 : 0.055, { cut: 420, q: 3 });
        if (e % 2) air(7500, at, 0.05, 0.014, { kind: 'highpass', pan: e % 4 === 1 ? -0.4 : 0.4 });
      }
      const hits = b % 4 === 3 ? [0, 1.5, 2, 3, 3.5] : [0, 1.5, 3];
      hits.forEach((beat, k) => {
        tone('sine', 112, bar(b) + beat * BEAT, 0.5, k === 0 ? 0.42 : 0.28, { to: 42, slide: 0.14, wet: 0.3 });
        air(220, bar(b) + beat * BEAT, 0.16, 0.07, { wet: 0.7, q: 0.6 });
      });
      air(1700, bar(b) + 2 * BEAT, 0.2, 0.05, { wet: 0.9, q: 0.7 });
    }
  }

  function top({ tone, air }) {
    const LINE = [[0, 74], [1.5, 77], [3, 76], [4, 74], [8, 77], [9.5, 74], [11, 72], [12, 70], [16, 70], [17.5, 74], [19, 72], [20, 70], [24, 69], [25.5, 73], [27, 76], [28, 73]];
    LINE.forEach(([beat, n]) => {
      tone('triangle', midi(n), beat * BEAT, 2.2, 0.06, { wet: 0.9, pan: 0.15 });
      tone('sine', midi(n + 12), beat * BEAT, 1.2, 0.022, { wet: 1, pan: -0.25 });
    });
    CHORDS.forEach((notes, i) => {
      for (let k = 0; k < 16; k += 1) tone('sine', midi(notes[2 + (k % 3)] + 12), bar(i * 2) + (k * BEAT) / 2, 0.5, 0.02, { wet: 0.6, pan: k % 2 ? 0.5 : -0.5 });
    });
    air(400, bar(7), bar(1), 0.06, { rise: bar(1) * 0.94, to: 5200, wet: 0.4, q: 0.8 });
  }

  const music = { on: false, ready: false, volume: 0.55 };
  let ctx, master, parts = [], level = 0, loading = null;
  const BOOST = 3.2;

  music.rise = function (p) {
    level = p;
    if (!ctx || !parts.length) return;
    const mix = [1, Math.max(0, Math.min(1, (p - 0.08) / 0.3)), Math.max(0, Math.min(1, (p - 0.5) / 0.25))];
    parts.forEach((g, i) => g.gain.setTargetAtTime(mix[i], ctx.currentTime, 1.5));
  };

  function out() {
    return ctx && music.on ? music.volume : 0;
  }

  /** One second less: a short, dry click with a low knock. */
  music.tick = function (strong) {
    const v = out();
    if (!v) return;
    const t = ctx.currentTime;
    const g = ctx.createGain();
    g.connect(ctx.destination);
    g.gain.setValueAtTime(v * (strong ? 0.9 : 0.6), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(strong ? 180 : 140, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.35);
    osc.connect(g);
    osc.start(t);
    osc.stop(t + 0.55);
    const hi = ctx.createOscillator();
    const hg = ctx.createGain();
    hi.type = 'square';
    hi.frequency.value = strong ? 1760 : 1320;
    hg.gain.setValueAtTime(v * 0.05, t);
    hg.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    hi.connect(hg).connect(ctx.destination);
    hi.start(t);
    hi.stop(t + 0.08);
  };

  /** The claws: a deep drop, two tearing swipes, then everything plays. */
  music.boom = function () {
    const v = out();
    if (!v) return;
    const t = ctx.currentTime;
    const g = ctx.createGain();
    g.connect(ctx.destination);
    g.gain.setValueAtTime(Math.min(1, v * 1.6), t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    const osc = ctx.createOscillator();
    osc.frequency.setValueAtTime(150, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 1.2);
    osc.connect(g);
    osc.start(t);
    osc.stop(t + 2.5);
    for (const [at, pan] of [[0.06, -0.6], [0.2, 0.6]]) {
      const src = ctx.createBufferSource();
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * Math.sin((i / data.length) * Math.PI) ** 2;
      src.buffer = buffer;
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.Q.value = 1.2;
      f.frequency.setValueAtTime(600, t + at);
      f.frequency.exponentialRampToValueAtTime(6000, t + at + 0.5);
      const s = ctx.createStereoPanner();
      s.pan.value = pan;
      const loud = ctx.createGain();
      loud.gain.value = v * 0.8;
      src.connect(f).connect(loud).connect(s).connect(ctx.destination);
      src.start(t + at);
    }
    // A bright chord that rings out over it: D major, the answer to the minor.
    [62, 66, 69, 74, 78].forEach((n, i) => {
      const o = ctx.createOscillator();
      const og = ctx.createGain();
      o.type = i < 2 ? 'sawtooth' : 'triangle';
      o.frequency.value = midi(n);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(600, t + 0.3);
      lp.frequency.exponentialRampToValueAtTime(3200, t + 1.5);
      og.gain.setValueAtTime(0.0001, t + 0.3);
      og.gain.exponentialRampToValueAtTime(v * 0.06, t + 0.6);
      og.gain.exponentialRampToValueAtTime(0.0001, t + 5);
      o.connect(lp).connect(og).connect(ctx.destination);
      o.start(t + 0.3);
      o.stop(t + 5.1);
    });
  };

  music.setOn = async function (on) {
    music.on = on;
    if (on && !ctx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      ctx = new Ctx();
      master = ctx.createGain();
      master.gain.value = 0;
      const limit = ctx.createDynamicsCompressor();
      limit.threshold.value = -10;
      limit.ratio.value = 8;
      master.connect(limit).connect(ctx.destination);
      loading = (async () => {
        const buffers = [];
        for (const paint of [bed, pulse, top]) buffers.push(await layer(paint));
        const at = ctx.currentTime + 0.1;
        parts = buffers.map((buffer, i) => {
          const g = ctx.createGain();
          g.gain.value = i === 0 ? 1 : 0;
          const src = ctx.createBufferSource();
          src.buffer = buffer;
          src.loop = true;
          src.connect(g).connect(master);
          src.start(at);
          return g;
        });
        music.ready = true;
        music.rise(level);
      })();
    }
    if (!ctx) return;
    master.gain.setTargetAtTime(on ? music.volume * BOOST : 0, ctx.currentTime, on ? 0.6 : 0.15);
    // Without a tap the browser may hold this promise until one comes: never wait on it.
    if (ctx.state === 'suspended') ctx.resume().catch(() => undefined);
  };

  /** 'running' once the browser lets it play; 'suspended' while it waits for a tap. */
  music.state = () => (ctx ? ctx.state : 'none');
  music.wake = () => { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => undefined); };

  window.visionMusic = music;
})();
