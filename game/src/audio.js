// All sound is synthesised with WebAudio — no audio files, no network.
// One job: every effect and the music loop, behind a tiny API the game
// calls (gobble, jump, knife, hit, spotted, sizzle, win, lose, music).

export function createAudio() {
  const api = {
    enabled: true,
    ctx: null,
    master: null,
    musicTimer: null,
    musicStep: 0,
    muted: false,
  };

  api.ensure = function ensure() {
    if (api.ctx) {
      if (api.ctx.state === 'suspended') api.ctx.resume();
      return true;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      api.ctx = new Ctor();
      api.master = api.ctx.createGain();
      api.master.gain.value = 0.5;
      api.master.connect(api.ctx.destination);
      return true;
    } catch (err) {
      return false;
    }
  };

  api.setMuted = function setMuted(muted) {
    api.muted = muted;
    if (api.master) api.master.gain.value = muted ? 0 : 0.5;
  };

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (!api.ctx || api.muted) return;
    const t0 = api.ctx.currentTime + (delay || 0);
    const osc = api.ctx.createOscillator();
    const gain = api.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(api.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, delay) {
    if (!api.ctx || api.muted) return;
    const t0 = api.ctx.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(api.ctx.sampleRate * dur));
    const buffer = api.ctx.createBuffer(1, len, api.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = api.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = api.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = api.ctx.createGain();
    gain.gain.setValueAtTime(vol || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(api.master);
    src.start(t0);
    src.stop(t0 + dur);
  }

  // The turkey's own voice: three fast descending warbles.
  api.gobble = function gobble() {
    for (let i = 0; i < 3; i += 1) {
      tone(420 - i * 60, 0.09, 'sawtooth', 0.16, 180, i * 0.09);
      tone(640 - i * 80, 0.07, 'square', 0.07, 300, i * 0.09 + 0.02);
    }
  };

  api.jump = function jump() {
    noise(0.16, 0.1, 2400);
    tone(280, 0.16, 'sine', 0.12, 620);
  };

  api.land = function land() {
    noise(0.08, 0.12, 700);
  };

  // A thrown carving knife: a rising whistle.
  api.knife = function knife() {
    tone(1400, 0.35, 'sine', 0.1, 3200);
    noise(0.3, 0.05, 3600);
  };

  api.hit = function hit() {
    tone(160, 0.22, 'square', 0.22, 60);
    noise(0.18, 0.2, 900);
  };

  api.corn = function corn() {
    tone(880, 0.07, 'sine', 0.14, 1320);
    tone(1320, 0.09, 'sine', 0.1, 1760, 0.06);
  };

  // The farmer spots the turkey: two-note alarm.
  api.spotted = function spotted() {
    tone(660, 0.12, 'square', 0.16);
    tone(880, 0.18, 'square', 0.16, null, 0.13);
  };

  api.hide = function hide() {
    noise(0.25, 0.1, 800);
  };

  api.oven = function oven() {
    noise(0.5, 0.1, 3000);
    tone(90, 0.4, 'sawtooth', 0.06, 70);
  };

  api.bell = function bell() {
    tone(1244, 0.5, 'sine', 0.2, 1244);
    tone(1866, 0.4, 'sine', 0.08, 1866, 0.02);
    tone(1244, 0.7, 'sine', 0.18, 1200, 0.5);
  };

  api.win = function win() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((freq, i) => tone(freq, 0.28, 'triangle', 0.2, null, i * 0.13));
  };

  api.lose = function lose() {
    const notes = [392, 370, 349, 311];
    notes.forEach((freq, i) => tone(freq, 0.42, 'sawtooth', 0.12, null, i * 0.3));
  };

  // A plodding autumn bassline with a plucked melody on top. Steps through
  // a 16-step loop on a timer; nothing is scheduled far ahead, so muting
  // and pausing stay honest.
  const BASS = [110, 0, 110, 0, 131, 0, 110, 0, 98, 0, 98, 0, 147, 0, 131, 0];
  const MELODY = [440, 0, 523, 659, 0, 587, 523, 0, 440, 0, 392, 440, 0, 523, 0, 0];

  api.startMusic = function startMusic() {
    if (!api.ctx || api.musicTimer) return;
    api.musicStep = 0;
    api.musicTimer = window.setInterval(() => {
      if (api.muted || !api.ctx) return;
      const step = api.musicStep % 16;
      if (BASS[step]) tone(BASS[step], 0.22, 'triangle', 0.14);
      if (MELODY[step]) tone(MELODY[step], 0.18, 'sine', 0.08);
      api.musicStep += 1;
    }, 170);
  };

  api.stopMusic = function stopMusic() {
    if (api.musicTimer) {
      window.clearInterval(api.musicTimer);
      api.musicTimer = null;
    }
  };

  return api;
}
