'use strict';
const $ = id => document.getElementById(id);
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

function show(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('active', s.id === 's-' + name));
  const late = document.querySelector('#s-' + name + ' .late');
  if (late) setTimeout(() => late.classList.add('show'), 2000);
  if (name === 'game') startGame();
  if (name === 'pack') packShown = performance.now();
  if (name === 'final') { confetti(220); playSong(); }
}

/* ---------- sound (starts on the first tap) ---------- */
let audio, muted = false;
function beep(freq, len = .15, type = 'triangle', delay = 0, end = freq) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    const t = audio.currentTime + delay, o = audio.createOscillator(), g = audio.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(end, t + len);
    g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + len);
  } catch (e) { /* sound is optional */ }
}
const tune = (notes, step) => notes.forEach((n, i) => beep(n, step * 1.8, 'triangle', i * step));
$('mute').onclick = () => {
  muted = !muted;
  $('mute').textContent = muted ? '🔇' : '🔊';
  $('mute').setAttribute('aria-pressed', muted);
  const f = document.querySelector('#song iframe');
  if (f) f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: muted ? 'mute' : 'unMute', args: [] }), 'https://www.youtube.com');
};

/* The song plays through YouTube's own player. If a phone blocks autoplay, the visible player can be tapped. */
const SONG = 'Syu5rA74u1Q';
function playSong() {
  if (document.querySelector('#song iframe')) return;
  const f = document.createElement('iframe');
  f.title = 'Bakgrunnssang';
  f.allow = 'autoplay; encrypted-media';
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  f.src = `https://www.youtube.com/embed/${SONG}?autoplay=1&playsinline=1&loop=1&playlist=${SONG}&enablejsapi=1&mute=${muted ? 1 : 0}&origin=${encodeURIComponent(location.origin)}`;
  $('song').append(f);
}

/* ---------- snow and confetti ---------- */
function fit(c) {
  const d = Math.min(devicePixelRatio || 1, 2), w = innerWidth, h = innerHeight;
  if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
  const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0);
  return [x, w, h];
}
const flakes = Array.from({ length: 60 }, () => ({ x: Math.random(), y: Math.random(), r: 1 + Math.random() * 2.5 }));
(function snow() {
  const [x, w, h] = fit($('snow'));
  x.clearRect(0, 0, w, h); x.fillStyle = '#ffffffa0';
  for (const f of flakes) {
    if (!calm) f.y = (f.y + f.r * .0006) % 1;
    x.beginPath(); x.arc(f.x * w + Math.sin(f.y * 12 + f.r) * 12, f.y * h, f.r, 0, 7); x.fill();
  }
  if (!calm) requestAnimationFrame(snow);
})();

let bits = [];
function confetti(n) {
  const idle = !bits.length;
  for (let i = 0; i < n; i++) bits.push({
    x: innerWidth / 2, y: innerHeight * .45, vx: (Math.random() - .5) * 900, vy: -Math.random() * 850 - 60,
    a: Math.random() * 6, s: 6 + Math.random() * 8, c: ['#f0c35a', '#c8312f', '#fff4dc', '#3fa577'][i % 4]
  });
  if (!idle) return;
  let last = performance.now();
  requestAnimationFrame(function draw(t) {
    const dt = Math.min(.04, Math.max(0, (t - last) / 1000)); last = t;
    const [x, w, h] = fit($('confetti'));
    x.clearRect(0, 0, w, h);
    for (const b of bits) {
      b.vy += 900 * dt; b.vx *= 1 - dt; b.x += b.vx * dt; b.y += b.vy * dt; b.a += 6 * dt;
      x.save(); x.translate(b.x, b.y); x.rotate(b.a); x.fillStyle = b.c; x.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); x.restore();
    }
    bits = bits.filter(b => b.y < h + 20);
    if (bits.length) requestAnimationFrame(draw);
  });
}
function flash() { const f = $('flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }

/* ---------- 1 + 2: gift and Adama ---------- */
let cardOpened = 0;
$('julekort').onclick = () => {
  $('bigcard').hidden = false; // pops out, then the front folds open
  $('julekort').hidden = true;
  tune([523, 659, 784], .1);
};
$('close-card').onclick = async () => {
  if (cardOpened) return;
  cardOpened = performance.now();
  $('bigcard').classList.add('closing');
  await wait(300);
  $('bigcard').hidden = true;
  $('tag').hidden = false;
  $('gift').classList.add('ready');
  $('gift-hint').textContent = 'Nå kan du åpne gaven';
  beep(784, .15);
};
$('gift').onclick = async () => {
  if (!cardOpened) { // the card must be read first
    const k = $('julekort');
    k.classList.remove('no'); void k.offsetWidth; k.classList.add('no');
    setTimeout(() => k.classList.remove('no'), 500);
    beep(180, .15, 'square', 0, 120);
    return;
  }
  if ($('gift').classList.contains('open') || performance.now() - cardOpened < 600) return; // ignore double taps
  $('gift-hint').textContent = '';
  $('gift').classList.add('open');
  tune([392, 523, 659], .1);
  await wait(650);
  show('adama');
  beep(220, .9, 'sawtooth', 0, 60);
};
$('to-game').onclick = () => show('game');

/* ---------- 3: Flappy Adama. You cannot die. ---------- */
const head = new Image(); head.src = 'head.png';
const GAME_MS = 15000;
function startGame() {
  const canvas = $('game');
  let y = innerHeight * .45, vy = 0, rot = 0, bonk = 0, started = false, over = false, last = performance.now();
  const gapFor = () => Math.min(250, innerHeight * .36);
  const newPipe = x => ({ x, mid: .3 + Math.random() * .35, hit: false });
  let pipes = [];

  function flap() {
    if (over) return;
    if (!started) {
      started = true;
      $('game-hint').hidden = true;
      const first = Math.min(innerWidth * .8, innerWidth * .28 + 330);
      const count = Math.ceil((innerWidth + 210 * GAME_MS / 1000) / 290) + 1;
      pipes = Array.from({ length: count }, (_, i) => newPipe(first + i * 290));
      setTimeout(() => {
        over = true;
        removeEventListener('keydown', onKey);
        canvas.onpointerdown = null;
        // short pause so a leftover game tap cannot press the button
        setTimeout(() => { $('to-pack').hidden = false; }, 600);
      }, GAME_MS);
    }
    vy = -430; beep(420, .09, 'square', 0, 640);
  }
  function onKey(e) { if (e.code === 'Space' || e.code === 'ArrowUp') { e.preventDefault(); if (!e.repeat) flap(); } }
  canvas.onpointerdown = e => { e.preventDefault(); flap(); };
  addEventListener('keydown', onKey);
  if (document.activeElement) document.activeElement.blur();

  function hit(up) { vy = up ? -380 : 260; bonk = .45; beep(150, .16, 'square', 0, 70); }

  requestAnimationFrame(function frame(t) {
    if (over) return;
    const dt = Math.min(.04, Math.max(0, (t - last) / 1000)); last = t;
    const [x, w, h] = fit(canvas), ground = h - 60, size = Math.min(92, h * .16), r = size * .4, px = w * .28, gap = gapFor();
    if (started) {
      vy += 1350 * dt; y += vy * dt; bonk = Math.max(0, bonk - dt);
      if (y > ground - r) { y = ground - r; hit(true); }
      if (y < r) { y = r; hit(false); }
      for (const p of pipes) {
        p.x -= 210 * dt;
        const m = p.mid * h, inside = px + r > p.x && px - r < p.x + 70;
        if (inside && !p.hit && (y - r < m - gap / 2 || y + r > m + gap / 2)) { p.hit = true; hit(y > m); }
      }
    } else y = h * .45 + Math.sin(t / 260) * 10;
    rot = bonk > 0 ? rot + 14 * dt : Math.max(-.4, Math.min(.7, vy / 700));

    x.fillStyle = '#6ec6e8'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ffffffb0';
    for (let i = 0; i < 4; i++) { const cx = ((i * 260 - t * .02) % (w + 200) + w + 200) % (w + 200) - 100; x.beginPath(); x.arc(cx, 90 + i * 45, 26, 0, 7); x.arc(cx + 30, 80 + i * 45, 34, 0, 7); x.arc(cx + 64, 92 + i * 45, 24, 0, 7); x.fill(); }
    for (const p of pipes) {
      const m = p.mid * h, a = m - gap / 2, b = m + gap / 2;
      x.fillStyle = '#c8312f'; x.fillRect(p.x, 0, 70, a); x.fillRect(p.x, b, 70, ground - b);
      x.fillStyle = '#fff4dc';
      for (let k = 14; k < a - 30; k += 44) x.fillRect(p.x, k, 70, 18);
      for (let k = b + 40; k < ground - 10; k += 44) x.fillRect(p.x, k, 70, Math.min(18, ground - k));
      x.fillStyle = '#8f1f20'; x.fillRect(p.x - 6, a - 24, 82, 24); x.fillRect(p.x - 6, b, 82, 24);
    }
    x.fillStyle = '#fff'; x.fillRect(0, ground, w, 60); x.fillStyle = '#d5e8ee'; x.fillRect(0, ground, w, 7);
    if (head.complete && head.naturalWidth) {
      const hw = size * head.naturalWidth / head.naturalHeight;
      x.save(); x.translate(px, y); x.rotate(rot); x.drawImage(head, -hw / 2, -size / 2, hw, size); x.restore();
    }
    if (bonk > 0) { x.font = 'bold 30px Arial'; x.textAlign = 'center'; x.fillStyle = '#8f1f20'; x.fillText('BONK!', px, Math.max(40, y - size * .7)); }
    requestAnimationFrame(frame);
  });
}

$('to-pack').onclick = () => show('pack');

/* ---------- 4: pack opening ---------- */
document.querySelectorAll('.heads').forEach(box => {
  // [left %, top %, width px]
  [[-4, 3, 120], [70, 9, 105], [-7, 41, 100], [80, 44, 115], [4, 76, 125], [66, 79, 110], [38, 88, 85]].forEach(([l, t, w], i) => {
    const img = document.createElement('img');
    img.src = 'head.png'; img.alt = '';
    img.style.cssText = `left:${l}%;top:${t}%;width:${w}px;animation-delay:-${i * 1.3}s`;
    box.append(img);
  });
});
let packShown = 0;
$('pack').onclick = async () => {
  const pack = $('pack');
  if (pack.classList.contains('rip') || performance.now() - packShown < 400) return; // ignore double taps
  pack.classList.add('rip');
  beep(90, 1.3, 'sawtooth', 0, 700);
  await wait(1300);
  flash();
  $('pack-intro').style.display = 'none';
  $('walkout').classList.add('on');
  await wait(700);
  for (const id of ['c-flag', 'c-pos', 'c-club']) {
    $(id).classList.add('on'); beep(110, .5, 'triangle', 0, 55); beep(660, .3, 'triangle', .05);
    await wait(1400);
    $(id).classList.remove('on');
  }
  flash();
  $('card').classList.add('on');
  confetti(160); tune([523, 523, 523, 698, 880, 1047], .13);
  await wait(2200);
  $('to-neida').classList.add('on');
};
$('to-neida').onclick = () => { bits = []; beep(300, .7, 'sawtooth', 0, 80); show('neida'); };

/* ---------- 5 + 6 ---------- */
$('to-delivery').onclick = () => show('delivery');
document.querySelectorAll('.nei').forEach(b => { b.onclick = () => show('final'); });
