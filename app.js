/* Vision Arena · launch countdown.
   Launch: Thursday 17 December 2026, 22:00 Egypt (UTC+2) = 15:00 New Jersey (UTC-5) = 20:00 UTC.
   Try it: ?preview=15 opens 15 seconds from now, ?live shows the open arena. */
(function () {
  const LAUNCH = Date.UTC(2026, 11, 17, 20, 0, 0);
  const SERVER = '194.45.197.64:30120';
  const DAY = 86400000;

  const query = new URLSearchParams(location.search);
  let target = LAUNCH;
  if (query.has('preview')) target = Date.now() + (Number(query.get('preview')) || 15) * 1000 + 400;
  if (query.has('live')) target = Date.now() - 1000;

  const $ = (id) => document.getElementById(id);
  const root = document.documentElement;
  const sky = window.visionSky;
  const music = window.visionMusic;

  // ── words ──────────────────────────────────────────────────────────────────
  const WORDS = {
    en: {
      soundOn: 'Sound on', soundOff: 'Sound off', kicker: 'Official launch', tagline: 'Competitive PvP on FiveM. The arena opens in',
      days: 'Days', hours: 'Hours', minutes: 'Minutes', seconds: 'Seconds', egypt: 'Egypt', nj: 'New Jersey', yours: 'your time',
      calendar: 'Add to calendar', copy: 'Copy server address', copied: 'Copied: connect ' + SERVER,
      liveKicker: 'The wait is over', liveTag: 'Early access is open. The arena is waiting for you.', play: 'Play now',
      help: 'Needs FiveM. Not opening? In FiveM press F8 and type', getFivem: 'Get FiveM',
      sModes: 'game modes', sArenas: 'official arenas', sLevels: 'levels to climb', sPrestige: 'prestiges', sBig: 'biggest fights',
      modesTitle: 'Choose your fight',
      p1t: 'Pure skill', p1: 'Same guns, same rules. No roleplay, no grind for power: only aim, movement and nerve.',
      p2t: 'Ranked', p2: 'Climb Ascension, a hidden skill rating that matches you with players at your level.',
      p3t: 'Clean lobbies', p3: 'Our own anti-cheat watches every hit, every shot through a wall, every impossible move.',
      early: 'Early access', earlyNote: 'The game is still in development. What you see does not reflect the final edition.',
      title: 'Vision Arena · Official Launch', titleLive: 'Vision Arena · Live now',
      gate: 'Enter the arena', gateNote: 'Tap anywhere · sound on',
    },
    ar: {
      soundOn: 'تشغيل الصوت', soundOff: 'إيقاف الصوت', kicker: 'الإطلاق الرسمي', tagline: 'قتال تنافسي على FiveM. الساحة تفتح بعد',
      days: 'أيام', hours: 'ساعات', minutes: 'دقائق', seconds: 'ثواني', egypt: 'مصر', nj: 'نيوجيرسي', yours: 'بتوقيتك',
      calendar: 'أضف للتقويم', copy: 'انسخ عنوان السيرفر', copied: 'تم النسخ: connect ' + SERVER,
      liveKicker: 'انتهى الانتظار', liveTag: 'الوصول المبكر مفتوح. الساحة بانتظارك.', play: 'العب الآن',
      help: 'تحتاج FiveM. ما فتحت؟ داخل FiveM اضغط F8 واكتب', getFivem: 'حمّل FiveM',
      sModes: 'أطوار لعب', sArenas: 'ساحة رسمية', sLevels: 'مستوى', sPrestige: 'برستيج', sBig: 'أكبر المعارك',
      modesTitle: 'اختر معركتك',
      p1t: 'مهارة فقط', p1: 'نفس الأسلحة ونفس القوانين. بدون رول بلاي وبدون تجميع قوة: تصويبك وحركتك وأعصابك.',
      p2t: 'التصنيف', p2: 'اصعد في Ascension، تقييم مهارة مخفي يجمعك مع لاعبين بمستواك.',
      p3t: 'سيرفر نظيف', p3: 'نظام مكافحة الغش الخاص فينا يراقب كل إصابة وكل طلقة من ورا الجدار وكل حركة مستحيلة.',
      early: 'وصول مبكر', earlyNote: 'اللعبة لسه قيد التطوير. اللي تشوفه الحين ما يمثل النسخة النهائية.',
      title: 'Vision Arena · الإطلاق الرسمي', titleLive: 'Vision Arena · متاحة الآن',
      gate: 'ادخل الساحة', gateNote: 'اضغط في أي مكان · الصوت يشتغل',
    },
  };
  const MODES = [
    { icon: 'M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 6.5 6 3H3v3l3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2', n: '01',
      t: ['Team Deathmatch', 'ديث ماتش فرق'], p: ['Two teams. First to 75 eliminations.', 'فريقين، أول فريق يوصل 75 قتلة يفوز.'],
      f: [['75', ['to win', 'للفوز']], ['16', ['players', 'لاعب']]] },
    { icon: 'M11 7a7 7 0 1 0 6 3M15 5l2 2M17 3l1 1M19 5l1 1', n: '02',
      t: ['Search & Destroy', 'البحث والتدمير'], p: ['One life per round. Plant the bomb, or stop them.', 'حياة واحدة في كل جولة: ازرعوا القنبلة أو امنعوهم.'],
      f: [['1', ['life', 'حياة']], ['5', ['rounds', 'جولات']]] },
    { icon: 'M5 21V4M5 4h11l-2 4 2 4H5', n: '03',
      t: ['Domination', 'السيطرة'], p: ['Three zones. Hold them, and the points come by themselves.', 'ثلاث مناطق، سيطروا عليها واجمعوا النقاط.'],
      f: [['3', ['zones', 'مناطق']], ['200', ['to win', 'للفوز']]] },
    { icon: 'M3 8l4 4 5-7 5 7 4-4-2 11H5z', n: '04',
      t: ['Gun Game', 'سباق الأسلحة'], p: ['Everybody for themselves. Every kill gives the next weapon.', 'كل واحد لنفسه، وكل قتلة تعطيك السلاح التالي.'],
      f: [['17', ['weapons', 'سلاح']], ['12', ['players', 'لاعب']]] },
    { icon: 'M4 20 16 8M14 4l6 6M18 2l4 4M8 16l-4 4', n: '05',
      t: ['Duel', 'مبارزة'], p: ['One against one, same weapons. First to five rounds.', 'واحد ضد واحد بنفس السلاح، أول من يفوز بخمس جولات.'],
      f: [['1v1', ['or 2v2', 'أو 2v2']], ['5', ['rounds', 'جولات']]] },
  ];

  let lang = 'en';
  try { lang = localStorage.getItem('vision.lang') || (navigator.language || '').startsWith('ar') && 'ar' || 'en'; } catch (e) { /* default */ }

  function cards() {
    const i = lang === 'ar' ? 1 : 0;
    $('cards').innerHTML = MODES.map((m) => `
      <article class="card reveal">
        <span class="n">${m.n}</span>
        <svg viewBox="0 0 24 24" class="icon"><path d="${m.icon}"/></svg>
        <h3>${m.t[i]}</h3>
        <p>${m.p[i]}</p>
        <div class="facts">${m.f.map(([b, s]) => `<div><b>${b}</b><span>${s[i]}</span></div>`).join('')}</div>
      </article>`).join('');
    watch(document.querySelectorAll('#cards .reveal'));
    document.querySelectorAll('.card').forEach(tilt);
  }

  function setLang(next) {
    lang = WORDS[next] ? next : 'en';
    try { localStorage.setItem('vision.lang', lang); } catch (e) { /* fine */ }
    root.lang = lang;
    const w = WORDS[lang];
    document.querySelectorAll('[data-t]').forEach((el) => { if (w[el.dataset.t]) el.textContent = w[el.dataset.t]; });
    document.querySelectorAll('[data-lang]').forEach((b) => b.classList.toggle('on', b.dataset.lang === lang));
    soundLabel();
    times();
    cards();
    document.title = launched ? w.titleLive : w.title;
  }

  // ── the times ──────────────────────────────────────────────────────────────
  function fmt(zone, opts) {
    try { return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', { timeZone: zone, ...opts }).format(new Date(LAUNCH)); }
    catch (e) { return ''; }
  }
  function times() {
    const clock = { hour: 'numeric', minute: '2-digit' };
    $('w-date').textContent = fmt('Africa/Cairo', { weekday: 'short', day: 'numeric', month: 'short' });
    $('w-cairo').textContent = fmt('Africa/Cairo', clock);
    $('w-nj').textContent = fmt('America/New_York', clock);
    const mine = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const local = fmt(mine, { weekday: 'short', hour: 'numeric', minute: '2-digit' });
    const showLocal = mine && mine !== 'Africa/Cairo' && mine !== 'America/New_York';
    $('w-local').parentElement.hidden = !showLocal;
    $('w-local').textContent = local;
  }

  // ── the digits ─────────────────────────────────────────────────────────────
  const shown = {};
  function setDigits(id, value) {
    const text = String(value).padStart(2, '0');
    if (shown[id] === text) return;
    const box = $(id);
    while (box.children.length < text.length) {
      const d = document.createElement('span');
      d.className = 'd';
      d.innerHTML = '<b>0</b>';
      box.prepend(d);
    }
    while (box.children.length > text.length) box.firstElementChild.remove();
    [...text].forEach((ch, i) => {
      const d = box.children[i];
      const now = d.querySelector('b:not(.out)');
      if (now && now.textContent === ch) return;
      if (shown[id] === undefined) { now.textContent = ch; return; }
      if (now) {
        now.classList.remove('in');
        now.classList.add('out');
        setTimeout(() => now.remove(), 450);
      }
      const b = document.createElement('b');
      b.className = 'in';
      b.textContent = ch;
      d.append(b);
    });
    shown[id] = text;
  }

  // ── the clock ──────────────────────────────────────────────────────────────
  let launched = false, lastSecond = null;
  const finalN = $('final-n');

  function emblemCentre() {
    const r = $('emblem').getBoundingClientRect();
    if (r.width && r.bottom > 0 && r.top < window.innerHeight) return [r.left + r.width / 2, r.top + r.height / 2];
    return [window.innerWidth / 2, window.innerHeight * 0.42];
  }

  function tick() {
    const left = target - Date.now();
    if (left <= 0) { launch(); return; }
    const s = Math.ceil(left / 1000);
    setDigits('d-days', Math.floor(s / 86400));
    setDigits('d-hours', Math.floor((s % 86400) / 3600));
    setDigits('d-mins', Math.floor((s % 3600) / 60));
    setDigits('d-secs', s % 60);

    // the ring fills through the last day; the room warms up through the last two
    const day = Math.max(0, Math.min(1, 1 - left / DAY));
    $('ring').style.strokeDasharray = `${(day * 100).toFixed(2)} 100`;
    const near = Math.max(0, Math.min(1, 1 - left / (2 * DAY)));
    const minute = Math.max(0, Math.min(1, 1 - left / 60000));
    sky.energy = 0.12 + 0.55 * near * near + 0.33 * minute;
    music.rise(Math.max(near * 0.9, minute > 0 ? 0.6 + 0.4 * minute : 0, left < 3600000 ? 0.55 : 0));

    root.classList.toggle('is-close', s <= 60);
    root.classList.toggle('is-final', s <= 10);
    if (s !== lastSecond) {
      if (lastSecond !== null && s <= 10) {
        finalN.textContent = s;
        finalN.classList.remove('go');
        void finalN.offsetWidth;
        finalN.classList.add('go');
        music.tick(s <= 3);
        const [x, y] = [window.innerWidth / 2, window.innerHeight / 2];
        sky.pulse(x, y);
        if (navigator.vibrate && s <= 3) navigator.vibrate(40);
      } else if (lastSecond !== null && s <= 60) {
        music.tick(false);
      }
      lastSecond = s;
    }
  }

  // ── the launch ─────────────────────────────────────────────────────────────
  function launch(quiet) {
    if (launched) return;
    launched = true;
    clearInterval(timer);
    root.classList.remove('is-final', 'is-close');
    document.title = WORDS[lang].titleLive;

    const open = () => {
      $('pre').hidden = true;
      $('live').hidden = false;
      $('hero').classList.add('is-live');
      window.scrollTo({ top: 0, behavior: quiet ? 'auto' : 'smooth' });
      const [x, y] = emblemCentre();
      sky.blast(x, y, quiet ? 0.6 : 1);
      setTimeout(() => sky.blast(x, y, 0.5), 420);
    };

    sky.energy = 1;
    sky.burst = 1;
    sky.fountain = quiet ? 5 : 9;
    music.rise(1);
    music.boom();
    root.classList.add('is-launch');
    if (navigator.vibrate) navigator.vibrate([80, 60, 180]);
    if (quiet) open(); else setTimeout(open, 260);

    // more bursts across the screen for a while
    let n = 0;
    const more = setInterval(() => {
      n += 1;
      const w = window.innerWidth, h = window.innerHeight;
      sky.blast(w * (0.15 + Math.random() * 0.7), h * (0.15 + Math.random() * 0.45), 0.35 + Math.random() * 0.25);
      if (n >= (quiet ? 3 : 7)) clearInterval(more);
    }, 1300);
    setTimeout(() => root.classList.remove('is-launch'), 2200);
    setTimeout(() => { sky.energy = 0.7; }, 12000);
  }

  // ── the controls ───────────────────────────────────────────────────────────
  const soundBtn = $('sound');
  function soundLabel() {
    const label = soundBtn.querySelector('[data-t]');
    label.textContent = WORDS[lang][music.on ? 'soundOff' : 'soundOn'];
    soundBtn.setAttribute('aria-pressed', String(music.on));
  }
  let mutedByUser = false;
  try { mutedByUser = localStorage.getItem('vision.muted') === '1'; } catch (e) { /* fine */ }
  soundBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    music.setOn(!music.on);
    mutedByUser = !music.on;
    try { localStorage.setItem('vision.muted', mutedByUser ? '1' : '0'); } catch (err) { /* fine */ }
    soundLabel();
  });
  // The first touch anywhere starts the score, unless it was turned off before.
  const wake = (e) => {
    if (e && e.target && soundBtn.contains(e.target)) return; // the button itself decides
    if (!mutedByUser) { music.setOn(true); music.wake(); soundLabel(); }
    window.removeEventListener('pointerdown', wake);
    window.removeEventListener('keydown', wake);
  };
  window.addEventListener('pointerdown', wake);
  window.addEventListener('keydown', wake);

  document.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => setLang(b.dataset.lang)));

  const toast = $('toast');
  let toastTimer;
  function say(text) {
    toast.textContent = text;
    toast.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('on'), 2600);
  }
  async function copy() {
    const text = 'connect ' + SERVER;
    try { await navigator.clipboard.writeText(text); }
    catch (e) {
      const area = document.createElement('textarea');
      area.value = text;
      document.body.append(area);
      area.select();
      document.execCommand('copy');
      area.remove();
    }
    say(WORDS[lang].copied);
  }
  document.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', copy));

  $('play').addEventListener('click', () => {
    const [x, y] = emblemCentre();
    sky.blast(x, y, 0.4);
    music.tick(true);
  });

  const cal = new URLSearchParams({
    action: 'TEMPLATE',
    text: 'Vision Arena · Official Launch',
    dates: '20261217T200000Z/20261217T220000Z',
    details: 'Vision Arena opens. Play: in FiveM press F8 and type  connect ' + SERVER,
    location: 'FiveM · ' + SERVER,
  });
  $('calendar').href = 'https://calendar.google.com/calendar/render?' + cal.toString();

  // ── on scroll, and under the pointer ───────────────────────────────────────
  const seen = 'IntersectionObserver' in window ? new IntersectionObserver((list) => {
    list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); } });
  }, { threshold: 0.15 }) : null;
  function watch(nodes) {
    nodes.forEach((n, i) => {
      n.style.transitionDelay = `${(i % 5) * 70}ms`;
      if (seen) seen.observe(n); else n.classList.add('is-in');
    });
  }
  watch(document.querySelectorAll('.stats.reveal, .head.reveal, .pillars .reveal'));

  function tilt(card) {
    if (!window.matchMedia('(hover: hover)').matches) return;
    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      card.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 10}deg`);
      card.style.setProperty('--rx', `${-((e.clientY - r.top) / r.height - 0.5) * 10}deg`);
    });
    card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  }

  // the letters of VISION come in one by one
  document.querySelectorAll('.pre .title .w1').forEach((w) => {
    w.innerHTML = [...w.textContent].map((c, i) => `<span class="ch" style="animation-delay:${450 + i * 60}ms">${c}</span>`).join('');
  });

  // ── sound on by default ────────────────────────────────────────────────────
  // Start the score at once. Most browsers hold it until the first tap: then a way-in screen asks for that tap.
  const gate = $('gate');
  function openGate() {
    if (gate.hidden) return;
    music.setOn(true);
    music.wake();
    soundLabel();
    gate.classList.add('is-out');
    setTimeout(() => { gate.hidden = true; }, 750);
  }
  gate.addEventListener('click', openGate);
  gate.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') openGate(); });
  if (!mutedByUser) {
    music.setOn(true);
    soundLabel();
    setTimeout(() => {
      if (music.state() !== 'running' && !mutedByUser) {
        gate.hidden = false;
        gate.focus({ preventScroll: true });
      }
    }, 250);
  }

  // ── go ─────────────────────────────────────────────────────────────────────
  setLang(lang);
  let timer = null;
  if (target - Date.now() <= 0) {
    launch(true);
  } else {
    tick();
    timer = setInterval(tick, 100);
  }
})();
