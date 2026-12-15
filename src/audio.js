/**
 * ============================================================================
 * MOTOR SONORO CHIPTUNE 8-BIT / 16-BIT (Web Audio API — Zero Arquivos Externos)
 * ============================================================================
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
  let sfxGain = null;
  let currentTrack = null;
  let seqTimer = null;
  let sfxTimers = [];
  let stepIdx = 0;

  // Frequências musicais (Hz)
  const NOTE = {
    _: 0,
    C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.00, A3: 220.00, Bb3: 233.08, B3: 246.94,
    C4: 261.63, Cs4: 277.18, D4: 293.66, Eb4: 311.13, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.00, Ab4: 415.30, A4: 440.00, Bb4: 466.16, B4: 493.88,
    C5: 523.25, Cs5: 554.37, D5: 587.33, Eb5: 622.25, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.00, B5: 987.77, C6: 1046.50,
  };

  // Trilhas sonoras leves estilo RPG 16-bit
  const TRACKS = {
    title: {
      tempo: 155,
      melody: ['C5','E5','G5','E5','A5','G5','E5','D5','C5','D5','E5','G5','F5','E5','D5','_'],
      bass:   ['C3','_','G3','_','A3','_','E3','_','F3','_','C3','_','G3','_','G3','_'],
    },
    rac: {
      tempo: 195,
      melody: ['E5','_','G5','E5','D5','C5','D5','_','F5','_','A5','G5','E5','D5','C5','_'],
      bass:   ['C3','_','G3','_','F3','_','G3','_','A3','_','F3','_','G3','_','C3','_'],
    },
    moderniza: {
      tempo: 125,
      melody: ['A4','_','Eb5','_','A4','Eb5','D5','C5','A4','_','Eb5','_','F5','Eb5','D5','_'],
      bass:   ['A3','A3','_','A3','E3','E3','_','E3','F3','F3','_','F3','E3','_','E3','_'],
    },
    overworld: {
      tempo: 165,
      melody: ['G4','C5','D5','E5','G5','E5','D5','C5','A4','D5','E5','F5','E5','D5','B4','_'],
      bass:   ['C3','_','E3','_','G3','_','E3','_','F3','_','A3','_','G3','_','G3','_'],
    },
    mission: {
      tempo: 138,
      melody: ['E5','G5','A5','G5','E5','D5','C5','D5','E5','G5','A5','B5','A5','G5','E5','_'],
      bass:   ['A3','E3','A3','E3','F3','C3','G3','D3','A3','E3','F3','C3','G3','D3','E3','_'],
    },
    boss: {
      tempo: 112,
      melody: ['D5','F5','A5','G5','F5','E5','D5','Cs5','D5','F5','A5','Bb4','A5','G5','F5','E5'],
      bass:   ['D3','D3','A3','D3','Bb3','Bb3','F3','Bb3','G3','G3','D3','G3','A3','A3','E3','A3'],
    },
    victory: {
      tempo: 150,
      melody: ['C5','E5','G5','C6','B5','A5','G5','_','A5','G5','F5','E5','D5','E5','C5','_'],
      bass:   ['C3','G3','C3','G3','F3','C3','G3','_','F3','C3','G3','D3','G3','G3','C3','_'],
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
      musicGain.gain.value = 0.22;
      musicGain.connect(masterGain);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.55;
      sfxGain.connect(masterGain);
    }
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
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

  function playNoise(dur, vol = 0.2, filterFreq = 1200, delay = 0) {
    const c = ensureContext();
    if (!c || muted) return;
    const now = c.currentTime + delay;
    const bufferSize = Math.floor(c.sampleRate * dur);
    const buffer = c.createBuffer(1, bufferSize, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource();
    src.buffer = buffer;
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
    const tick = () => {
      if (currentTrack !== trackName || muted || paused) {
        pauseSequencer();
        return;
      }
      if (ctx && ctx.state === 'running') {
        const mNote = track.melody[stepIdx % track.melody.length];
        const bNote = track.bass[stepIdx % track.bass.length];
        const dur = (track.tempo / 1000) * 0.85;
        if (NOTE[mNote]) playTone(NOTE[mNote], dur, 'square', musicGain, 0.14);
        if (NOTE[bNote]) playTone(NOTE[bNote], dur * 1.1, 'triangle', musicGain, 0.24);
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

  return {
    SPEAKER_PITCH: Object.freeze({ ...SPEAKER_PITCH }),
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
