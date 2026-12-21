/* Procedural Web Audio SFX for Wildbound. */
(function (global) {
  let ctx = null;
  let muted = false;

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function envGain(audio, t, a, d, peak) {
    const g = audio.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
    g.connect(audio.destination);
    return g;
  }

  function tone(freq, dur, type, peak, slide) {
    if (muted) return;
    const audio = ac();
    if (!audio) return;
    const t = audio.currentTime;
    const o = audio.createOscillator();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    o.connect(envGain(audio, t, 0.01, dur, peak || 0.08));
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noise(dur, peak, hp) {
    if (muted) return;
    const audio = ac();
    if (!audio) return;
    const t = audio.currentTime;
    const n = audio.createBuffer(1, audio.sampleRate * dur, audio.sampleRate);
    const data = n.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = audio.createBufferSource();
    src.buffer = n;
    const f = audio.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = hp || 400;
    src.connect(f);
    f.connect(envGain(audio, t, 0.005, dur, peak || 0.06));
    src.start(t);
  }

  const SFX = {
    unlock() { ac(); },
    card() { tone(420, 0.08, "triangle", 0.05, 620); },
    hit() { noise(0.12, 0.09, 200); tone(140, 0.1, "square", 0.04, 80); },
    superHit() { tone(660, 0.12, "sine", 0.07, 990); tone(880, 0.16, "triangle", 0.05, 1320); noise(0.08, 0.05, 600); },
    swap() { tone(280, 0.16, "sine", 0.06, 520); noise(0.14, 0.04, 800); },
    captureShake() { tone(180, 0.1, "square", 0.05, 140); noise(0.1, 0.05, 300); },
    captureClick() { tone(520, 0.08, "triangle", 0.07, 780); tone(780, 0.14, "sine", 0.05, 1040); },
    captureFail() { tone(220, 0.18, "sawtooth", 0.04, 110); },
    heal() { tone(480, 0.14, "sine", 0.05, 720); },
    map() { tone(340, 0.1, "triangle", 0.04, 400); },
    combo() { tone(520, 0.1, "triangle", 0.07, 780); tone(780, 0.16, "sine", 0.05, 1170); noise(0.1, 0.04, 700); },
    flank() { tone(300, 0.08, "square", 0.04, 460); tone(460, 0.12, "triangle", 0.05, 620); },
    level() { tone(440, 0.1, "sine", 0.06); setTimeout(() => tone(660, 0.14, "sine", 0.06), 80); },
    win() { tone(392, 0.12, "sine", 0.06); setTimeout(() => tone(523, 0.16, "sine", 0.06), 90); },
    lose() { tone(196, 0.3, "sawtooth", 0.05, 98); },
    setMuted(v) { muted = !!v; },
    isMuted() { return muted; },
    toggle() { muted = !muted; if (!muted) ac(); return muted; }
  };

  global.WBAudio = SFX;
})(window);
