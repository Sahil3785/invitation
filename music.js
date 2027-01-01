import C from './config.js';

/* A soft tune written for this site, in the rhythm of the Mangalam shloka.
   If a song is set in config.js, that song plays instead and this tune is the
   fallback when the song cannot be loaded. */
const BEAT = .47, SA = 293.66, VOLUME = .2, CYCLE = 80;
const LINES = [
  { notes:[4,4,2,0,2,4,7,4],    beats:[2,1,2,1,1,2,2,4] },
  { notes:[7,7,9,7,4,4,2,2],    beats:[2,1,2,1,1,2,1,5] },
  { notes:[4,7,9,12,9,12,9,7],  beats:[2,1,2,2,1,2,2,4] },
  { notes:[9,7,4,2,4,2,-3,0],   beats:[2,1,2,1,1,2,1,5] }
];
const INTERLUDE = [0,4,7,9,12,9,7,4,2,4,7,4,2,0,-3,0];
const freq = semi => SA * 2 ** (semi / 12);

const score = [];
LINES.forEach(({ notes, beats }, line) => {
  let at = line * 16;
  notes.forEach((n, i) => { score.push({ at, type:'flute', note:n, beats:beats[i] }); at += beats[i]; });
  [0, 4, 8, 12].forEach((b, i) => score.push({ at:line * 16 + b, type:'santoor', note:[0, 7, 4, 7][i], level:.1 }));
});
INTERLUDE.forEach((n, i) => score.push({ at:64 + i, type:'santoor', note:n + 12, level:.2 }));
for (let b = 0; b < CYCLE; b += 2) score.push({ at:b, type:'tanpura', note:[-17, -12, -12, -24][b / 2 % 4] });
score.sort((a, b) => a.at - b.at);

let ctx, dry, wet, flute, cycleStart, index = 0, playing = false;

function setup() {
  const master = ctx.createGain();
  master.gain.setValueAtTime(0, ctx.currentTime);
  master.gain.linearRampToValueAtTime(VOLUME, ctx.currentTime + 5);
  master.connect(ctx.destination);

  dry = ctx.createGain();
  dry.gain.value = .75;
  dry.connect(master);
  wet = ctx.createConvolver();
  const size = ctx.sampleRate * 2.8, room = ctx.createBuffer(2, size, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = room.getChannelData(ch);
    for (let i = 0; i < size; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / size) ** 3;
  }
  wet.buffer = room;
  const wetGain = ctx.createGain();
  wetGain.gain.value = .5;
  wet.connect(wetGain).connect(master);

  /* One continuous flute voice, so notes glide into each other */
  const envelope = ctx.createGain(), vibrato = ctx.createOscillator(), depth = ctx.createGain();
  envelope.gain.value = 0;
  vibrato.frequency.value = 4.8;
  depth.gain.value = 9;
  vibrato.connect(depth);
  vibrato.start();
  const voices = [[1, .5], [2, .13], [3, .04]].map(([ratio, level]) => {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.frequency.value = freq(4) * ratio;
    gain.gain.value = level;
    depth.connect(osc.detune);
    osc.connect(gain).connect(envelope);
    osc.start();
    return { osc, ratio };
  });
  envelope.connect(dry);
  envelope.connect(wet);
  flute = { voices, envelope };
  cycleStart = ctx.currentTime + 2.6;
}

function pluck(f, t, level, length, wave, cutoff) {
  const osc = ctx.createOscillator(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.value = f;
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(cutoff, t);
  filter.frequency.exponentialRampToValueAtTime(cutoff * .35, t + length);
  gain.gain.setValueAtTime(.0001, t);
  gain.gain.exponentialRampToValueAtTime(level, t + .012);
  gain.gain.exponentialRampToValueAtTime(.0001, t + length);
  osc.connect(filter).connect(gain);
  gain.connect(dry);
  gain.connect(wet);
  osc.start(t);
  osc.stop(t + length + .05);
}

function play(e, t) {
  if (e.type === 'tanpura') return pluck(freq(e.note), t, .13, 3.8, 'sawtooth', 850);
  if (e.type === 'santoor') return pluck(freq(e.note), t, e.level, 1.9, 'triangle', 4200);
  const length = e.beats * BEAT;
  flute.voices.forEach(({ osc, ratio }) => osc.frequency.setTargetAtTime(freq(e.note) * ratio, t, .035));
  flute.envelope.gain.setTargetAtTime(.62, t, .07);
  flute.envelope.gain.setTargetAtTime(e.beats > 3 ? 0 : .34, t + length * .78, .12);
}

function pump() {
  if (!playing || ctx.state !== 'running') return;
  for (;;) {
    const e = score[index], t = cycleStart + e.at * BEAT;
    if (t > ctx.currentTime + 1.5) break;
    if (t >= ctx.currentTime) play(e, t);
    if (++index === score.length) { index = 0; cycleStart += CYCLE * BEAT; }
  }
}

/* The song: heard faintly through the closed doors, it opens up as they swing
   apart, sits lower while guests read the vows or fill the RSVP, and dips
   under each phera bell. */
const FULL = .5, SOFT = .27;
const SOFT_SECTIONS = ['rsvp', 'pheras'];
const AC = window.AudioContext || window.webkitAudioContext;
const tune = document.getElementById('tune');
const songFile = C.music && AC
  ? fetch(C.music, { priority:'low' }).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
  : null;
songFile?.catch(() => {});       // handled when the doors open

let fade, sleepTimer;

function startSong(buffer, tappedAt) {
  const source = ctx.createBufferSource(), doors = ctx.createBiquadFilter();
  const level = ctx.createGain(), duck = ctx.createGain();
  fade = ctx.createGain();
  source.buffer = buffer;
  source.loop = true;
  [source.loopStart, source.loopEnd] = C.musicLoop || [0, buffer.duration];
  doors.type = 'lowpass';
  level.gain.value = FULL;
  source.connect(doors).connect(level).connect(duck).connect(fade).connect(ctx.destination);

  const t = Math.max(ctx.currentTime + .05, tappedAt + 1);     // let the temple bell ring first
  doors.frequency.setValueAtTime(320, t);
  doors.frequency.exponentialRampToValueAtTime(1100, t + 1.6);
  doors.frequency.exponentialRampToValueAtTime(18000, t + 3.6);
  fade.gain.setValueAtTime(0, t);
  fade.gain.linearRampToValueAtTime(.35, t + 1.6);
  fade.gain.linearRampToValueAtTime(1, t + 5);
  source.start(t);

  const soft = new Set();
  const watcher = new IntersectionObserver(entries => {
    entries.forEach(e => soft[e.isIntersecting ? 'add' : 'delete'](e.target));
    level.gain.setTargetAtTime(soft.size ? SOFT : FULL, ctx.currentTime, .8);
  }, { rootMargin:'-50% 0px -50% 0px' });
  SOFT_SECTIONS.forEach(id => { const el = document.getElementById(id); if (el) watcher.observe(el); });

  addEventListener('vow', () => {
    const now = ctx.currentTime;
    duck.gain.cancelScheduledValues(now);
    duck.gain.setTargetAtTime(.45, now, .06);
    duck.gain.setTargetAtTime(1, now + .7, .6);
  });
}

/* Play and pause glide instead of cutting */
function glide(to, seconds) {
  if (!fade) return;
  const now = ctx.currentTime, from = fade.gain.value;
  fade.gain.cancelScheduledValues(now);
  fade.gain.setValueAtTime(from, now);
  fade.gain.linearRampToValueAtTime(to, now + seconds);
}
function refresh() {
  clearTimeout(sleepTimer);
  if (playing && !document.hidden) {
    ctx.resume();
    glide(1, 1.2);
  } else {
    glide(0, .5);
    sleepTimer = setTimeout(() => ctx.suspend(), fade ? 600 : 0);
  }
}

if (AC) {
  document.getElementById('seal').addEventListener('click', async () => {
    ctx = new AC();              // must be created inside the tap, or phones stay silent
    ctx.resume();
    const tappedAt = ctx.currentTime;
    playing = true;
    try {
      if (!songFile) throw new Error('No song set');
      startSong(await ctx.decodeAudioData(await songFile), tappedAt);
    } catch (err) {
      if (C.music) console.warn('Song not available, playing the soft tune instead.', err);
      setup();
      setInterval(pump, 300);
      pump();
    }
    tune.hidden = false;

    tune.addEventListener('click', () => {
      playing = !playing;
      tune.setAttribute('aria-pressed', playing);
      refresh();
    });
    document.addEventListener('visibilitychange', refresh);
    // A phone call can stop the sound; the next touch brings it back
    addEventListener('pointerup', () => { if (playing && !document.hidden && ctx.state !== 'running') ctx.resume(); });
  }, { once:true });
}
