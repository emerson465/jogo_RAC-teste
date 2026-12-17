/**
 * ============================================================================
 * MOTOR SONORO PROCEDURAL CALMO (Web Audio API — Zero Arquivos Externos)
 * ============================================================================
 * Trilhas originais longas (48–64 passos) com timbres quentes (triangle/sine),
 * filtro passa-baixa (BiquadFilterNode) e envelope ADSR suave, preservando
 * integralmente todos os efeitos sonoros (SFX) e timbres de fala.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  root.OETR = root.OETR || {};
  root.OETR.Audio = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function (root) {
  let ctx = null;
  let muted = false;
  let paused = false;
  let masterGain = null;
  let musicGain = null;
  let musicFilter = null;
  let sfxGain = null;
  let currentTrack = null;
  let seqTimer = null;
  let sfxTimers = [];
  let stepIdx = 0;
  let cachedNoiseBuffer = null;
  let cachedNoiseSampleRate = 0;

  // Frequências musicais (Hz) — oitavas 2 a 6 para harmonia, baixo e melodia suaves
  const NOTE = {
    _: 0,
    D2: 73.42, E2: 82.41, F2: 87.31, Fs2: 92.50, G2: 98.00, A2: 110.00, Bb2: 116.54, B2: 123.47,
    C3: 130.81, Cs3: 138.59, D3: 146.83, Eb3: 155.56, E3: 164.81, F3: 174.61, Fs3: 185.00, G3: 196.00, Ab3: 207.65, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.00, B5: 987.77, C6: 1046.50,
  };

  // 7 trilhas originais calmas (48–64 passos, triangle/sine, lowpass quente, loops de ~11.5s a 17.6s)
  const TRACKS = {
    title: {
      mood: 'serene-lofi',
      tempo: 260,
      lowpassHz: 1250,
      melodyWave: 'triangle',
      harmonyWave: 'sine',
      bassWave: 'sine',
      melodyVol: 0.16,
      harmonyVol: 0.085,
      bassVol: 0.20,
      melody: [
        'E4','_','G4','_','B4','_','A4','G4',
        'E4','_','_','D4','C4','_','E4','_',
        'A4','_','G4','_','F4','_','E4','_',
        'D4','_','E4','G4','_','_','_','_',
        'G4','_','B4','_','D5','_','B4','A4',
        'A4','_','G4','E4','_','_','C4','D4',
        'F4','_','A4','G4','F4','_','E4','D4',
        'E4','_','D4','_','C4','_','_','_',
      ],
      harmony: [
        'G3','_','B3','_','E4','_','B3','_',
        'E3','_','G3','_','C4','_','G3','_',
        'A3','_','C4','_','E4','_','C4','_',
        'B3','_','D4','_','E4','_','D4','_',
        'B3','_','D4','_','G4','_','D4','_',
        'C4','_','E4','_','G4','_','E4','_',
        'A3','_','C4','_','F4','_','C4','_',
        'B3','_','D4','_','G3','_','_','_',
      ],
      bass: [
        'C3','_','_','_','G2','_','_','_',
        'A2','_','_','_','E3','_','_','_',
        'F2','_','_','_','C3','_','_','_',
        'G2','_','_','_','D3','_','_','_',
        'E2','_','_','_','B2','_','_','_',
        'A2','_','_','_','E3','_','_','_',
        'D3','_','_','_','A2','_','_','_',
        'G2','_','_','_','G2','_','_','_',
      ],
    },
    rac: {
      mood: 'warm-acoustic',
      tempo: 275,
      lowpassHz: 1180,
      melodyWave: 'sine',
      harmonyWave: 'triangle',
      bassWave: 'sine',
      melodyVol: 0.17,
      harmonyVol: 0.08,
      bassVol: 0.20,
      melody: [
        'B4','_','A4','G4','_','_','D4','_',
        'G4','_','Fs4','E4','_','_','B3','_',
        'E4','_','G4','B4','_','A4','G4','_',
        'Fs4','_','E4','D4','_','_','_','_',
        'D4','_','Fs4','A4','_','B4','A4','_',
        'G4','_','A4','B4','_','_','E4','_',
        'C5','_','B4','A4','G4','_','E4','_',
        'Fs4','_','A4','_','G4','_','_','_',
      ],
      harmony: [
        'D4','_','Fs4','_','B3','_','D4','_',
        'B3','_','D4','_','G3','_','B3','_',
        'G3','_','B3','_','E4','_','B3','_',
        'A3','_','D4','_','Fs4','_','D4','_',
        'Fs3','_','A3','_','D4','_','A3','_',
        'G3','_','B3','_','E4','_','B3','_',
        'A3','_','C4','_','E4','_','C4','_',
        'A3','_','D4','_','Fs3','_','_','_',
      ],
      bass: [
        'G2','_','_','_','D3','_','_','_',
        'E2','_','_','_','B2','_','_','_',
        'C3','_','_','_','G2','_','_','_',
        'D3','_','_','_','A2','_','_','_',
        'B2','_','_','_','Fs2','_','_','_',
        'E2','_','_','_','B2','_','_','_',
        'A2','_','_','_','E3','_','_','_',
        'D3','_','_','_','D2','_','_','_',
      ],
    },
    moderniza: {
      mood: 'reflective-tension',
      tempo: 240,
      lowpassHz: 1120,
      melodyWave: 'triangle',
      harmonyWave: 'sine',
      bassWave: 'triangle',
      melodyVol: 0.15,
      harmonyVol: 0.08,
      bassVol: 0.19,
      melody: [
        'E4','_','C4','_','B4','_','A4','_',
        'E4','_','A4','_','G4','_','F4','_',
        'D4','_','F4','_','A4','_','G4','F4',
        'E4','_','_','D4','E4','_','B3','_',
        'C4','_','E4','_','A4','_','G4','E4',
        'D4','_','E4','_','B3','_','_','_',
      ],
      harmony: [
        'C4','_','E4','_','B3','_','E4','_',
        'A3','_','C4','_','E4','_','C4','_',
        'A3','_','C4','_','F4','_','C4','_',
        'G3','_','B3','_','D4','_','B3','_',
        'A3','_','C4','_','E4','_','C4','_',
        'A3','_','B3','_','E4','_','B3','_',
      ],
      bass: [
        'A2','_','_','E3','A2','_','_','_',
        'F2','_','_','C3','F2','_','_','_',
        'D3','_','_','A2','D3','_','_','_',
        'E2','_','_','B2','E2','_','_','_',
        'F2','_','_','C3','F2','_','_','_',
        'E2','_','_','B2','E2','_','_','_',
      ],
    },
    overworld: {
      mood: 'coastal-adventure',
      tempo: 250,
      lowpassHz: 1350,
      melodyWave: 'triangle',
      harmonyWave: 'sine',
      bassWave: 'sine',
      melodyVol: 0.16,
      harmonyVol: 0.085,
      bassVol: 0.20,
      melody: [
        'G4','_','C5','B4','A4','_','G4','_',
        'D4','_','G4','A4','B4','_','G4','_',
        'E4','_','A4','G4','E4','_','D4','C4',
        'A4','_','G4','F4','E4','_','_','_',
        'G4','_','E4','G4','C5','_','B4','A4',
        'F4','_','A4','G4','F4','_','D4','_',
        'E4','_','G4','A4','G4','_','D4','_',
        'E4','_','D4','_','C4','_','_','_',
      ],
      harmony: [
        'E3','_','G3','_','C4','_','G3','_',
        'G3','_','B3','_','D4','_','B3','_',
        'A3','_','C4','_','E4','_','C4','_',
        'F3','_','A3','_','C4','_','A3','_',
        'E3','_','G3','_','C4','_','G3','_',
        'A3','_','C4','_','F4','_','C4','_',
        'B3','_','D4','_','E4','_','D4','_',
        'G3','_','C4','_','E4','_','_','_',
      ],
      bass: [
        'C3','_','_','_','G2','_','C3','_',
        'B2','_','_','_','G2','_','B2','_',
        'A2','_','_','_','E3','_','A2','_',
        'F2','_','_','_','C3','_','F2','_',
        'C3','_','_','_','G2','_','C3','_',
        'D3','_','_','_','A2','_','D3','_',
        'G2','_','_','_','D3','_','G2','_',
        'C3','_','_','_','G2','_','_','_',
      ],
    },
    mission: {
      mood: 'focused-groove',
      tempo: 215,
      lowpassHz: 1420,
      melodyWave: 'triangle',
      harmonyWave: 'sine',
      bassWave: 'triangle',
      melodyVol: 0.16,
      harmonyVol: 0.08,
      bassVol: 0.21,
      melody: [
        'D4','_','F4','A4','_','G4','F4','_',
        'E4','_','G4','B4','_','A4','G4','_',
        'E4','_','G4','C5','_','B4','A4','G4',
        'E4','_','D4','C4','_','_','A3','_',
        'D4','_','F4','A4','C5','_','A4','G4',
        'F4','_','G4','A4','B4','_','G4','_',
        'A4','_','G4','F4','D4','_','F4','_',
        'E4','_','G4','_','E4','_','_','_',
      ],
      harmony: [
        'F3','_','A3','C4','_','A3','F3','_',
        'G3','_','B3','D4','_','B3','G3','_',
        'E3','_','G3','B3','_','G3','E3','_',
        'A3','_','C4','E4','_','C4','A3','_',
        'F3','_','A3','C4','_','A3','F3','_',
        'G3','_','B3','D4','_','B3','G3','_',
        'F3','_','A3','D4','_','A3','F3','_',
        'G3','_','A3','D4','_','C4','A3','_',
      ],
      bass: [
        'D3','_','_','A2','D3','_','A2','_',
        'G2','_','_','D3','G2','_','D3','_',
        'C3','_','_','G2','C3','_','G2','_',
        'A2','_','_','E3','A2','_','E3','_',
        'D3','_','_','A2','D3','_','A2','_',
        'G2','_','_','D3','G2','_','D3','_',
        'Bb2','_','_','F2','Bb2','_','F2','_',
        'A2','_','_','E3','A2','_','G2','_',
      ],
    },
    boss: {
      mood: 'controlled-tension',
      tempo: 200,
      lowpassHz: 1300,
      melodyWave: 'triangle',
      harmonyWave: 'sine',
      bassWave: 'triangle',
      melodyVol: 0.16,
      harmonyVol: 0.08,
      bassVol: 0.22,
      melody: [
        'D4','_','F4','A4','_','G4','F4','E4',
        'D4','_','F4','_','Bb4','_','A4','G4',
        'G4','_','Bb4','A4','G4','_','F4','E4',
        'E4','_','G4','_','A4','_','_','_',
        'A4','_','G4','F4','A4','_','C5','A4',
        'G4','_','E4','G4','C5','_','Bb4','A4',
        'F4','_','G4','A4','G4','_','F4','D4',
        'E4','_','F4','E4','Cs4','_','_','_',
      ],
      harmony: [
        'A3','_','D4','_','F4','_','A3','_',
        'Bb3','_','D4','_','F4','_','D4','_',
        'G3','_','Bb3','_','D4','_','Bb3','_',
        'A3','_','Cs4','_','E4','_','Cs4','_',
        'A3','_','D4','_','F4','_','D4','_',
        'G3','_','C4','_','E4','_','C4','_',
        'F3','_','Bb3','_','D4','_','Bb3','_',
        'A3','_','D4','_','Cs4','_','A3','_',
      ],
      bass: [
        'D2','_','A2','_','D3','_','A2','_',
        'Bb2','_','F2','_','Bb2','_','F2','_',
        'G2','_','D3','_','G2','_','D3','_',
        'A2','_','E3','_','A2','_','G2','_',
        'D2','_','A2','_','D3','_','A2','_',
        'C3','_','G2','_','C3','_','G2','_',
        'Bb2','_','F2','_','Bb2','_','F2','_',
        'A2','_','E3','_','A2','_','E2','_',
      ],
    },
    victory: {
      mood: 'warm-celebration',
      tempo: 235,
      lowpassHz: 1500,
      melodyWave: 'triangle',
      harmonyWave: 'sine',
      bassWave: 'sine',
      melodyVol: 0.17,
      harmonyVol: 0.09,
      bassVol: 0.20,
      melody: [
        'C5','_','A4','G4','F4','_','A4','_',
        'G4','_','C5','_','E5','_','D5','C5',
        'A4','_','G4','F4','A4','_','G4','_',
        'F4','_','G4','A4','_','_','_','_',
        'A4','_','C5','D5','C5','_','A4','F4',
        'E4','_','G4','A4','C5','_','A4','_',
        'G4','_','A4','Bb4','A4','_','G4','F4',
        'G4','_','A4','_','F4','_','_','_',
      ],
      harmony: [
        'A3','_','C4','_','E4','_','C4','_',
        'G3','_','C4','_','E4','_','C4','_',
        'A3','_','C4','_','F4','_','C4','_',
        'F3','_','A3','_','D4','_','A3','_',
        'A3','_','C4','_','E4','_','C4','_',
        'A3','_','C4','_','E4','_','C4','_',
        'G3','_','Bb3','_','D4','_','Bb3','_',
        'G3','_','C4','_','E4','_','_','_',
      ],
      bass: [
        'F2','_','_','_','C3','_','_','_',
        'E2','_','_','_','C3','_','_','_',
        'D3','_','_','_','A2','_','_','_',
        'Bb2','_','_','_','F2','_','_','_',
        'F2','_','_','_','C3','_','_','_',
        'A2','_','_','_','E3','_','_','_',
        'G2','_','_','_','D3','_','_','_',
        'C3','_','_','_','G2','_','_','_',
      ],
    },
  };

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = root.AudioContext || root.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.6;
      masterGain.connect(ctx.destination);

      musicGain = ctx.createGain();
      musicGain.gain.value = 0.26;
      musicGain.connect(masterGain);

      musicFilter = ctx.createBiquadFilter();
      musicFilter.type = 'lowpass';
      musicFilter.frequency.value = 1300;
      musicFilter.Q.value = 0.7;
      musicFilter.connect(musicGain);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.55;
      sfxGain.connect(masterGain);
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function applyTrackFilter(track) {
    if (!ctx || !musicFilter || !track) return;
    const cutoff = track.lowpassHz || 1300;
    try {
      musicFilter.frequency.setTargetAtTime(cutoff, ctx.currentTime, 0.08);
    } catch (_) {
      musicFilter.frequency.value = cutoff;
    }
  }

  function playMusicNote(freq, dur, type, vol = 0.16, opts = {}) {
    const c = ensureContext();
    if (!c || !freq || muted) return;
    const now = c.currentTime + (opts.delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    const attack = Math.min(opts.attack || 0.022, dur * 0.35);
    const sustain = Math.max(0.25, Math.min(0.95, opts.sustain || 0.62));
    const release = opts.release !== undefined ? opts.release : 0.12;
    const endTime = now + dur + release;

    osc.type = type === 'sine' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    // Envelope ADSR suave sem cliques
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + attack);
    g.gain.linearRampToValueAtTime(vol * sustain, now + Math.min(dur * 0.72, attack + 0.14));
    g.gain.exponentialRampToValueAtTime(0.0001, endTime);

    osc.connect(g);
    g.connect(musicFilter || musicGain);
    osc.start(now);
    osc.stop(endTime + 0.02);
  }

  function playTone(freq, dur, type, targetGain, vol = 0.25, delay = 0, slideTo = null) {
    const c = ensureContext();
    if (!c || !freq || muted) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(targetGain || sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function getSharedNoiseBuffer(c) {
    if (cachedNoiseBuffer && cachedNoiseSampleRate === c.sampleRate) {
      return cachedNoiseBuffer;
    }
    const len = Math.max(1, Math.floor(c.sampleRate * 1.0));
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    cachedNoiseBuffer = buffer;
    cachedNoiseSampleRate = c.sampleRate;
    return cachedNoiseBuffer;
  }

  function playNoise(dur, vol = 0.2, filterFreq = 1200, delay = 0) {
    const c = ensureContext();
    if (!c || muted) return;
    const now = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = getSharedNoiseBuffer(c);
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(sfxGain);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  function pauseSequencer() {
    if (seqTimer) {
      clearInterval(seqTimer);
      seqTimer = null;
    }
  }

  function startSequencer() {
    if (muted || paused || !currentTrack || seqTimer) return;
    const track = TRACKS[currentTrack];
    if (!track) return;
    const trackName = currentTrack;
    applyTrackFilter(track);
    const tick = () => {
      if (currentTrack !== trackName || muted || paused) {
        pauseSequencer();
        return;
      }
      if (ctx && ctx.state === 'running') {
        const len = track.melody.length;
        const idx = stepIdx % len;
        const mNote = track.melody[idx];
        const hNote = track.harmony ? track.harmony[idx % track.harmony.length] : '_';
        const bNote = track.bass[idx % track.bass.length];
        const stepSec = track.tempo / 1000;
        if (NOTE[mNote]) {
          playMusicNote(NOTE[mNote], stepSec * 1.15, track.melodyWave || 'triangle', track.melodyVol || 0.16, {
            attack: 0.022,
            sustain: 0.60,
            release: 0.13,
          });
        }
        if (NOTE[hNote]) {
          playMusicNote(NOTE[hNote], stepSec * 1.45, track.harmonyWave || 'sine', track.harmonyVol || 0.085, {
            attack: 0.03,
            sustain: 0.65,
            release: 0.18,
          });
        }
        if (NOTE[bNote]) {
          playMusicNote(NOTE[bNote], stepSec * 1.9, track.bassWave || 'sine', track.bassVol || 0.20, {
            attack: 0.025,
            sustain: 0.72,
            release: 0.20,
          });
        }
        stepIdx++;
      }
    };
    seqTimer = setInterval(tick, track.tempo);
  }

  function playMusic(name) {
    if (!TRACKS[name]) {
      stopMusic();
      return;
    }
    if (currentTrack === name) {
      if (!muted && !paused && !seqTimer) startSequencer();
      return;
    }
    pauseSequencer();
    currentTrack = name;
    stepIdx = 0;
    if (!muted && !paused) startSequencer();
  }

  function clearSfxTimers() {
    while (sfxTimers.length > 0) {
      clearTimeout(sfxTimers.pop());
    }
  }

  function stopMusic() {
    pauseSequencer();
    clearSfxTimers();
    currentTrack = null;
  }

  const SPEAKER_PITCH = {
    gerente: 520,
    rafael: 300,
    bolandeira: 330,
    piraja: 360,
    federacao: 380,
    cabula: 410,
    assessor: 280,
    sistema: 220,
    npc: 440,
  };

  const sfx = {
    talk(speaker) {
      const base = SPEAKER_PITCH[speaker] || 440;
      playTone(base + (Math.random() * 45 - 22), 0.045, 'square', sfxGain, 0.09);
    },
    select() {
      playTone(620, 0.06, 'square', sfxGain, 0.16, 0, 820);
    },
    step() {
      playNoise(0.03, 0.05, 500);
    },
    alarm() {
      for (let i = 0; i < 4; i++) {
        playTone(420, 0.14, 'sawtooth', sfxGain, 0.22, i * 0.22, 220);
        playNoise(0.08, 0.14, 1800, i * 0.22 + 0.05);
      }
    },
    clock() {
      playTone(900, 0.04, 'triangle', sfxGain, 0.2, 0);
      playTone(680, 0.04, 'triangle', sfxGain, 0.18, 0.22);
      playTone(900, 0.04, 'triangle', sfxGain, 0.2, 0.44);
      playTone(523.25, 0.25, 'square', sfxGain, 0.18, 0.72);
      playTone(659.25, 0.25, 'square', sfxGain, 0.18, 0.84);
      playTone(783.99, 0.38, 'square', sfxGain, 0.2, 0.96);
    },
    waterJet() {
      playNoise(0.32, 0.28, 2200);
      playTone(340, 0.28, 'sine', sfxGain, 0.22, 0, 880);
    },
    pipeClick() {
      playTone(460, 0.05, 'triangle', sfxGain, 0.22, 0, 620);
    },
    flow() {
      playTone(440, 0.12, 'sine', sfxGain, 0.2, 0, 660);
      playTone(660, 0.16, 'sine', sfxGain, 0.2, 0.08, 880);
    },
    success() {
      playTone(523.25, 0.09, 'square', sfxGain, 0.2, 0);
      playTone(659.25, 0.09, 'square', sfxGain, 0.2, 0.08);
      playTone(783.99, 0.16, 'square', sfxGain, 0.22, 0.16);
    },
    error() {
      playTone(230, 0.12, 'sawtooth', sfxGain, 0.2, 0, 170);
      playTone(170, 0.18, 'sawtooth', sfxGain, 0.2, 0.12, 130);
    },
    siren() {
      playTone(640, 0.14, 'square', sfxGain, 0.16, 0, 880);
      playTone(880, 0.14, 'square', sfxGain, 0.16, 0.14, 640);
    },
    shield() {
      playTone(350, 0.24, 'triangle', sfxGain, 0.28, 0, 1050);
      playTone(520, 0.24, 'sine', sfxGain, 0.22, 0.04, 1320);
    },
    paper() {
      playNoise(0.11, 0.14, 2800);
      playTone(580, 0.08, 'triangle', sfxGain, 0.1, 0, 320);
    },
    hit() {
      playTone(280, 0.15, 'sawtooth', sfxGain, 0.22, 0, 120);
    },
    stamp() {
      playNoise(0.18, 0.35, 320);
      playTone(150, 0.22, 'square', sfxGain, 0.34, 0, 55);
      const tId = setTimeout(() => {
        sfxTimers = sfxTimers.filter(id => id !== tId);
        playTone(523.25, 0.12, 'square', sfxGain, 0.24, 0);
        playTone(659.25, 0.12, 'square', sfxGain, 0.24, 0.11);
        playTone(783.99, 0.12, 'square', sfxGain, 0.24, 0.22);
        playTone(1046.5, 0.45, 'square', sfxGain, 0.28, 0.33);
      }, 180);
      sfxTimers.push(tId);
    },
    badge() {
      const seq = [523.25, 659.25, 783.99, 1046.5];
      seq.forEach((f, i) => playTone(f, i === 3 ? 0.38 : 0.1, 'square', sfxGain, 0.22, i * 0.09));
    },
    coffee() {
      playTone(440, 0.08, 'sine', sfxGain, 0.18, 0);
      playTone(554.37, 0.08, 'sine', sfxGain, 0.18, 0.07);
      playTone(659.25, 0.16, 'sine', sfxGain, 0.22, 0.14);
    },
  };

  function toggleMute() {
    muted = !muted;
    if (masterGain && ctx) {
      masterGain.gain.setValueAtTime(muted ? 0 : 0.6, ctx.currentTime);
    }
    if (muted) {
      pauseSequencer();
    } else {
      ensureContext();
      if (!paused && currentTrack) startSequencer();
    }
    return muted;
  }

  function unlock() {
    ensureContext();
    if (!muted && !paused && currentTrack && !seqTimer) {
      startSequencer();
    }
  }

  function pause() {
    paused = true;
    pauseSequencer();
    if (ctx && ctx.state === 'running') {
      ctx.suspend().catch(() => {});
    }
  }

  function resume() {
    paused = false;
    if (!muted) {
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      if (currentTrack && !seqTimer) {
        startSequencer();
      }
    }
  }

  function freezeTracksSnapshot() {
    const out = {};
    Object.keys(TRACKS).forEach(k => {
      const t = TRACKS[k];
      out[k] = Object.freeze({
        mood: t.mood,
        tempo: t.tempo,
        lowpassHz: t.lowpassHz,
        melodyWave: t.melodyWave,
        harmonyWave: t.harmonyWave,
        bassWave: t.bassWave,
        melody: Object.freeze(t.melody.slice()),
        harmony: Object.freeze((t.harmony || []).slice()),
        bass: Object.freeze(t.bass.slice()),
      });
    });
    return Object.freeze(out);
  }

  const FROZEN_TRACKS = freezeTracksSnapshot();

  function getTrackInfo(name) {
    const build = (k) => {
      const t = TRACKS[k];
      if (!t) return null;
      return Object.freeze({
        name: k,
        mood: t.mood,
        steps: t.melody.length,
        tempo: t.tempo,
        loopDurationMs: t.melody.length * t.tempo,
        melodyWave: t.melodyWave,
        harmonyWave: t.harmonyWave,
        bassWave: t.bassWave,
        lowpassHz: t.lowpassHz,
        filterType: 'lowpass',
      });
    };
    if (name !== undefined) return build(name);
    const all = {};
    Object.keys(TRACKS).forEach(k => { all[k] = build(k); });
    return Object.freeze(all);
  }

  return {
    SPEAKER_PITCH: Object.freeze({ ...SPEAKER_PITCH }),
    NOTE: Object.freeze({ ...NOTE }),
    TRACKS: FROZEN_TRACKS,
    getTrackInfo,
    unlock,
    playMusic,
    stopMusic,
    pause,
    resume,
    sfx,
    toggleMute,
    isMuted: () => muted,
    isPaused: () => paused,
  };
});
