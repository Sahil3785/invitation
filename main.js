import C from './config.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const couple = C.groom + ' & ' + C.bride;
const body = document.body, site = $('site');

history.scrollRestoration = 'manual';
scrollTo(0, 0);
site.inert = true;
$('dock').inert = true;

/* Content */
document.title = `${C.groom} weds ${C.bride} | ${C.dateText}`;
document.querySelectorAll('[data-t]').forEach(el => { el.textContent = el.dataset.t === 'couple' ? couple : C[el.dataset.t]; });
const guest = new URLSearchParams(location.search).get('to');
if (guest) $('guest').textContent = 'Dear ' + guest.slice(0, 50) + ',';
$('prayers').innerHTML = C.prayers.map(([m, t]) =>
  `<p class="mantra">${m.split(' ').map(w => `<span>${esc(w)}</span>`).join(' ')}</p><p>${esc(t)}</p>`).join('');
$('farman').innerHTML = `<h2>The royal proclamation</h2><p>Be it known to all family and friends that these celebrations will be held at ${esc(C.functionsPlace)}.</p>` +
  C.days.map(d => `<div class="day"><h3><b>${esc(d.date)}</b>${esc(d.day)}, January</h3><dl>${d.events.map(([time, name, text]) =>
    `<div><dt><span>${esc(time)}</span>${esc(name)}</dt><dd>${esc(text)}</dd></div>`).join('')}</dl></div>`).join('');
$('families').innerHTML = C.families.map(f => `<article><h3>${esc(f.name)}</h3>${f.lines.map(l => `<p>${esc(l)}</p>`).join('')}</article>`).join('');
const place = p => `<h3>${esc(p.name)}</h3><p>${esc(p.address)}</p><p>${esc(p.note)}</p>${p.map ? `<a class="btn" href="${esc(p.map)}" target="_blank" rel="noopener">Open in Google Maps</a>` : ''}`;
$('fromPlace').innerHTML = place(C.from);
$('toPlace').innerHTML = place(C.to);

/* Temple bell */
let audio;
function chime(freq, volume, length) {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audio = audio || new AC();
  audio.resume();
  const now = audio.currentTime;
  [[1,1],[2,.55],[2.76,.35],[5.4,.15]].forEach(([ratio, level]) => {
    const osc = audio.createOscillator(), gain = audio.createGain();
    osc.frequency.value = freq * ratio;
    gain.gain.setValueAtTime(volume * level, now);
    gain.gain.exponentialRampToValueAtTime(.0001, now + length / Math.sqrt(ratio));
    osc.connect(gain).connect(audio.destination);
    osc.start(now); osc.stop(now + length);
  });
}

/* Everything the 3D world needs to know */
const state = { intro:0, journey:0, after:0, phera:0, lit:0, mandap:false, px:0, py:0 };
let world = null, opening = false, lastVow = -1;
const beats = [...document.querySelectorAll('.beat')];
const mantras = [...document.querySelectorAll('.mantra')].map(el => [el, [...el.children]]);
const roadPath = $('roadPath'), roadLength = roadPath.getTotalLength();
const through = (el, vh) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - vh)); };
const entering = (el, vh, from = .85, to = .35) => { const r = el.getBoundingClientRect(); return clamp((vh * from - r.top) / (vh * (from - to) + r.height * .5)); };

function readScroll() {
  const vh = innerHeight;
  state.journey = through($('journey'), vh);
  const prayer = $('prayers').getBoundingClientRect(), phera = $('pheras').getBoundingClientRect();
  state.after = clamp((vh - prayer.top) / Math.max(1, phera.top - prayer.top));
  beats.forEach((b, i) => {
    const a = +b.dataset.in, z = +b.dataset.out, p = state.journey;
    const shown = i === 0 && !body.classList.contains('ready') ? 0 : smooth(a, a + .06, p) * (1 - smooth(z - .06, z, p));
    b.style.opacity = shown;
    b.style.transform = `translateZ(0) scale(${1 + Math.max(0, p - Math.max(a, 0)) * .7})`;
  });
  mantras.forEach(([el, words]) => {
    const p = entering(el, vh, .85, .45);
    words.forEach((w, i) => w.classList.toggle('on', p > (i + .5) / words.length));
  });

  const farman = $('farman'), box = farman.getBoundingClientRect();
  const shown = clamp(vh * .8 - box.top, 24, box.height);
  farman.style.clipPath = `inset(0 0 ${box.height - shown}px 0)`;
  $('roller').style.transform = `translateY(${shown - 12}px)`;
  $('roller').style.backgroundPosition = `${shown * .4}px 0,0 0`;

  const knot = entering($('knot'), vh);
  $('knot').style.setProperty('--p', clamp(knot / .8));
  $('knot').style.setProperty('--tie', smooth(.75, 1, knot));
  const road = entering($('road'), vh, .75, .3);
  $('road').style.setProperty('--p', road);
  const pt = roadPath.getPointAtLength(roadLength * road);
  $('lamp').setAttribute('transform', `translate(${pt.x} ${pt.y})`);

  state.mandap = phera.top < vh * .5;
  $('veil').style.opacity = clamp(1.25 - Math.abs(phera.top / vh - .5) / .4);
  state.phera = through($('pheras'), vh);
  const n = Math.min(C.vows.length - 1, Math.floor(state.phera * C.vows.length));
  state.lit = state.mandap ? n + 1 : 0;
  if (n !== lastVow) {
    $('vowNo').textContent = `Phera ${n + 1}`;
    $('vowText').textContent = C.vows[n];
    if (state.mandap && n > lastVow) chime([262,294,330,349,392,440,494][n] || 494, .1, 2);
    lastVow = n;
  }
}

/* Main loop */
let before = performance.now();
function loop(now) {
  const dt = Math.min(.05, (now - before) / 1000);
  const frame = now - before;
  before = now;
  if (opening) {
    state.intro = Math.min(1, state.intro + dt / (world ? 5.2 : 1));
    $('flare').style.opacity = world ? .75 * Math.sin(Math.PI * smooth(.42, .86, state.intro)) : 0;
    if (state.intro === 1) {
      opening = false;
      $('gate').remove();
      $('flare').remove();
      body.classList.remove('locked');
      body.classList.add('ready');
      site.inert = false;
      $('dock').inert = false;
    }
  }
  readScroll();
  if (world) {
    world.render(state, dt, now / 1000, frame);
    if (state.intro === 0) {
      const p = world.seal();
      $('seal').style.left = p.x + 'px';
      $('seal').style.top = p.y + 'px';
    }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

addEventListener('pointermove', e => { state.px = e.clientX / innerWidth * 2 - 1; state.py = e.clientY / innerHeight * 2 - 1; }, { passive:true });
addEventListener('deviceorientation', e => {
  if (e.gamma === null) return;
  state.px = clamp(e.gamma / 25, -1, 1);
  state.py = clamp((e.beta - 45) / 30, -1, 1);
});

/* Load everything first, then lift the curtain on the finished scene */
function readyToOpen() {
  $('seal').disabled = false;
  $('sealText').textContent = 'Tap to open';
  requestAnimationFrame(() => requestAnimationFrame(() => {
    body.classList.add('loaded');
    setTimeout(() => $('curtain').remove(), 900);
  }));
}
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  body.classList.add('flat');
  readyToOpen();
} else {
  import('./world.js').then(m => m.create($('world'))).then(w => { world = w; })
    .catch(err => { console.error(err); body.classList.add('flat'); })
    .finally(readyToOpen);
}

const song = $('song'), music = $('music');
$('seal').addEventListener('click', () => {
  opening = true;
  $('gate').classList.add('open');
  chime(620, .22, 4);
  setTimeout(() => chime(620, .16, 4), 650);
  if (C.music) {
    song.src = C.music;
    song.play().then(() => { music.hidden = false; }).catch(() => {});
  }
}, { once:true });
music.addEventListener('click', () => {
  if (song.paused) { song.play(); music.textContent = 'Pause music'; }
  else { song.pause(); music.textContent = 'Play music'; }
});

/* Countdown */
const target = new Date(C.countdownTo).getTime();
const arc = (id, part) => $(id).setAttribute('stroke-dasharray', `${clamp(part) * 100} 100`);
function tick() {
  const left = Math.floor((target - Date.now()) / 1000);
  if (left <= 0) {
    $('dial').hidden = true;
    $('countTitle').textContent = 'The baraat is on its way!';
    clearInterval(clock);
    return;
  }
  const d = Math.floor(left / 86400), h = Math.floor(left / 3600) % 24, m = Math.floor(left / 60) % 60, s = left % 60;
  $('d').textContent = d; $('h').textContent = h; $('m').textContent = m; $('s').textContent = s;
  arc('rd', d / 30); arc('rh', h / 24); arc('rm', m / 60); arc('rs', s / 60);
}
const clock = setInterval(tick, 1000);
tick();

/* RSVP */
const form = $('form'), online = C.supabaseUrl && C.supabaseKey;
if (!online) $('send').textContent = 'Send RSVP on WhatsApp';
const syncGuests = () => {
  const no = form.elements.attending.value === 'no';
  $('countBox').hidden = no;
  form.elements.guests.disabled = no;
};
form.addEventListener('change', syncGuests);
const say = (text, bad) => { $('status').textContent = text; $('status').classList.toggle('bad', !!bad); };
form.addEventListener('submit', async e => {
  e.preventDefault();
  const f = form.elements, yes = f.attending.value === 'yes';
  const data = { name:f.name.value.trim(), phone:f.phone.value.trim(), attending:yes, guests:yes ? Number(f.guests.value) : 0, message:f.message.value.trim() };
  if (data.name.length < 2) { say('Please enter your name.', true); return; }
  if (!online) {
    const text = `RSVP for ${couple}\nName: ${data.name}\nPhone: ${data.phone}\nAttending: ${yes ? 'Yes, ' + data.guests + ' guest(s)' : 'No'}${data.message ? '\nMessage: ' + data.message : ''}`;
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
    say('Choose your contact in our family on WhatsApp and press send.');
    return;
  }
  $('send').disabled = true;
  say('Sending...');
  try {
    const res = await fetch(C.supabaseUrl.replace(/\/$/, '') + '/rest/v1/rsvps', {
      method:'POST',
      headers:{ apikey:C.supabaseKey, 'Content-Type':'application/json', Prefer:'return=minimal' },
      body:JSON.stringify(data)
    });
    if (!res.ok) throw new Error(res.status);
    form.reset();
    syncGuests();
    say(yes ? 'Thank you! We look forward to welcoming you.' : 'Thank you for letting us know. We will miss you.');
  } catch (err) {
    say("Your RSVP wasn't sent. Check your internet and try again.", true);
  } finally {
    $('send').disabled = false;
  }
});

/* Calendar and share */
const day = C.date.replace(/-/g, '');
const after = new Date(Date.parse(C.date + 'T00:00:00Z') + 864e5).toISOString().slice(0, 10).replace(/-/g, '');
$('calendar').href = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({
  action:'TEMPLATE', text:`${C.groom} weds ${C.bride}`, dates:day + '/' + after,
  details:C.days.map(d => d.events.map(([t, n]) => `${d.day} ${d.date} January, ${t}: ${n}`).join('\n')).join('\n'),
  location:C.to.name + ', ' + C.to.address
});
$('share').href = 'https://wa.me/?text=' + encodeURIComponent(`You are invited to the wedding of ${couple} on ${C.dateText}. ${location.origin}${location.pathname}`);
