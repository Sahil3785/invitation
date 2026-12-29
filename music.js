import C from './config.js';

/* A soft tune written for this site, in the rhythm of the Mangalam shloka.
   If a song is set in config.js, that song plays instead. */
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
  ctx = new (window.AudioContext || window.webkitAudioContext)();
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

const tune = document.getElementById('tune');
if (!C.music && (window.AudioContext || window.webkitAudioContext)) {
  document.getElementById('seal').addEventListener('click', () => {
    setup();
    ctx.resume();
    playing = true;
    tune.hidden = false;
    setInterval(pump, 300);
    pump();
  }, { once:true });

  tune.addEventListener('click', () => {
    playing = !playing;
    playing ? ctx.resume() : ctx.suspend();
    tune.setAttribute('aria-pressed', playing);
  });

  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.hidden) ctx.suspend();
    else if (playing) ctx.resume();
  });
}
