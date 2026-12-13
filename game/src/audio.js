// Synthesizer suara WebAudio murni tanpa berkas audio eksternal.
// Konteks audio hanya diinisialisasi setelah interaksi pengguna pertama.

export function createAudioEngine() {
  let ctx = null;
  let muted = false;
  let noiseBuffer = null;

  function unlock() {
    if (muted) return;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      ctx = new AudioCtx();
      noiseBuffer = buildNoiseBuffer(ctx);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  function buildNoiseBuffer(audioCtx) {
    const length = Math.floor(audioCtx.sampleRate * 0.5);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function playTone(freqStart, freqEnd, duration, type = 'sine', gainPeak = 0.12, delay = 0) {
    if (!ctx || muted) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), now + duration);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function playSplash(intensity = 1) {
    if (!ctx || muted || !noiseBuffer) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(900 + intensity * 400, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 0.28);
    filter.Q.value = 1.4;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.16 * Math.min(1.4, intensity), now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.32);

    playTone(320, 140, 0.14, 'sine', 0.08 * Math.min(1.3, intensity));
  }

  function playCastWhoosh(power = 0.7) {
    if (!ctx || muted) return;
    playTone(220 + power * 180, 560 + power * 240, 0.16, 'triangle', 0.07);
  }

  function playNibble() {
    playTone(540, 680, 0.07, 'sine', 0.06);
  }

  function playStrike() {
    playTone(620, 960, 0.11, 'triangle', 0.14, 0);
    playTone(960, 1280, 0.16, 'sine', 0.13, 0.08);
  }

  function playHookConfirm() {
    playTone(440, 660, 0.09, 'triangle', 0.12, 0);
    playTone(660, 880, 0.12, 'triangle', 0.12, 0.07);
    playSplash(0.8);
  }

  function playReelTick(tension) {
    const pitch = 360 + tension * 520;
    playTone(pitch, pitch * 0.92, 0.035, 'square', 0.028);
  }

  function playCatchFanfare(rarity) {
    const notes =
      rarity === 'legendaris' || rarity === 'epik'
        ? [523.25, 659.25, 783.99, 1046.5]
        : [440, 554.37, 659.25];
    notes.forEach((freq, idx) => {
      playTone(freq, freq * 1.01, 0.24, 'triangle', 0.11, idx * 0.08);
    });
    playSplash(1.1);
  }

  function playLineSnap() {
    playTone(320, 95, 0.26, 'sawtooth', 0.11);
  }

  function playCoinChime() {
    playTone(880, 1174.66, 0.09, 'sine', 0.1, 0);
    playTone(1174.66, 1567.98, 0.18, 'sine', 0.1, 0.07);
  }

  function toggleMute() {
    muted = !muted;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  return {
    unlock,
    playSplash,
    playCastWhoosh,
    playNibble,
    playStrike,
    playHookConfirm,
    playReelTick,
    playCatchFanfare,
    playLineSnap,
    playCoinChime,
    toggleMute,
    isMuted,
  };
}
