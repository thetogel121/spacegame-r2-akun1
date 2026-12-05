// Procedural bleeps: no audio assets, everything synthesised on first gesture.
export function createAudio() {
  const audio = { ctx: null, muted: false, ready: false };
  audio.unlock = () => {
    if (audio.ready) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      audio.ctx = new Ctx();
      audio.ready = true;
    } catch { /* silent without audio */ }
  };
  audio.tone = (freq, dur, type, vol, slide) => {
    if (!audio.ready || audio.muted) return;
    try {
      if (audio.ctx.state === 'suspended') audio.ctx.resume();
      const t = audio.ctx.currentTime;
      const osc = audio.ctx.createOscillator();
      const gain = audio.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t);
      if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t + dur);
      gain.gain.setValueAtTime(vol || 0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain); gain.connect(audio.ctx.destination);
      osc.start(t); osc.stop(t + dur);
    } catch { /* silent */ }
  };
  audio.deliver = () => { audio.tone(520, 0.12, 'triangle', 0.09); setTimeout(() => audio.tone(880, 0.2, 'triangle', 0.09), 120); };
  audio.wisp = () => audio.tone(1180, 0.18, 'sine', 0.07, 1600);
  audio.boost = () => audio.tone(240, 0.4, 'sawtooth', 0.05, 720);
  audio.warn = () => audio.tone(180, 0.3, 'sawtooth', 0.05, 120);
  audio.win = () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => audio.tone(f, 0.3, 'triangle', 0.09), i * 140)); };
  audio.toggleMute = () => { audio.muted = !audio.muted; return audio.muted; };
  window.addEventListener('pointerdown', audio.unlock, { once: false });
  window.addEventListener('keydown', audio.unlock, { once: false });
  return audio;
}
