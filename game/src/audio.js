// All sound is synthesized with WebAudio: no audio files, no network, nothing
// to download. Effects are short oscillator blips; the music is a small
// autumn loop (triangle melody over a soft bass) scheduled a bar ahead.

const MELODY = [
  // [midi note, beats] — a jaunty harvest tune in C major.
  [72, 1], [76, 1], [79, 1], [76, 1], [74, 1], [72, 2],
  [67, 1], [69, 1], [71, 1], [72, 1], [74, 1], [71, 2],
  [72, 1], [76, 1], [79, 1], [81, 1], [79, 1], [76, 2],
  [74, 1], [76, 1], [74, 1], [71, 1], [69, 1], [67, 2],
];
const BASS = [48, 48, 55, 55, 53, 53, 55, 55, 48, 48, 55, 55, 50, 50, 55, 55];
const BEAT_SECONDS = 0.22;

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function createAudio() {
  let context = null;
  let musicGain = null;
  let effectsGain = null;
  let muted = false;
  let musicTimer = null;
  let melodyIndex = 0;
  let bassIndex = 0;
  let nextNoteTime = 0;

  function ensure() {
    if (context) return context;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      context = new AudioContextClass();
      musicGain = context.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(context.destination);
      effectsGain = context.createGain();
      effectsGain.gain.value = 0.5;
      effectsGain.connect(context.destination);
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!context || muted) return;
    const start = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(vol, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(effectsGain);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  function scheduleBar() {
    if (!context || muted) return;
    while (nextNoteTime < context.currentTime + 0.6) {
      const [midi, beats] = MELODY[melodyIndex % MELODY.length];
      const bassMidi = BASS[bassIndex % BASS.length];
      const dur = beats * BEAT_SECONDS;
      const at = nextNoteTime - context.currentTime;
      const melOsc = context.createOscillator();
      const melGain = context.createGain();
      melOsc.type = 'triangle';
      melOsc.frequency.value = midiToFreq(midi);
      melGain.gain.setValueAtTime(0, nextNoteTime);
      melGain.gain.linearRampToValueAtTime(0.5, nextNoteTime + 0.02);
      melGain.gain.exponentialRampToValueAtTime(0.001, nextNoteTime + dur * 0.95);
      melOsc.connect(melGain);
      melGain.connect(musicGain);
      melOsc.start(nextNoteTime);
      melOsc.stop(nextNoteTime + dur);
      const bassOsc = context.createOscillator();
      const bassGain = context.createGain();
      bassOsc.type = 'sine';
      bassOsc.frequency.value = midiToFreq(bassMidi);
      bassGain.gain.setValueAtTime(0, nextNoteTime);
      bassGain.gain.linearRampToValueAtTime(0.55, nextNoteTime + 0.02);
      bassGain.gain.exponentialRampToValueAtTime(0.001, nextNoteTime + dur * 0.95);
      bassOsc.connect(bassGain);
      bassGain.connect(musicGain);
      bassOsc.start(nextNoteTime);
      bassOsc.stop(nextNoteTime + dur);
      nextNoteTime += dur;
      melodyIndex += 1;
      bassIndex += 1;
    }
  }

  return {
    /** Call from a user gesture: browsers only allow audio after one. */
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    startMusic() {
      if (!ensure() || musicTimer) return;
      nextNoteTime = context.currentTime + 0.1;
      melodyIndex = 0;
      bassIndex = 0;
      musicTimer = window.setInterval(scheduleBar, 120);
    },
    stopMusic() {
      if (musicTimer) {
        window.clearInterval(musicTimer);
        musicTimer = null;
      }
    },
    toggleMute() {
      muted = !muted;
      if (musicGain) musicGain.gain.value = muted ? 0 : 0.16;
      if (effectsGain) effectsGain.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(320, 0.16, 'square', 0.16, 0, 640);
    },
    doubleJump() {
      tone(420, 0.16, 'square', 0.16, 0, 840);
    },
    dash() {
      tone(900, 0.22, 'sawtooth', 0.1, 0, 220);
    },
    pickup(combo) {
      const base = 660 + Math.min(combo, 5) * 60;
      tone(base, 0.1, 'sine', 0.22);
      tone(base * 1.5, 0.14, 'sine', 0.18, 0.07);
    },
    feather() {
      tone(880, 0.12, 'sine', 0.22);
      tone(1174, 0.12, 'sine', 0.2, 0.09);
      tone(1568, 0.2, 'sine', 0.2, 0.18);
    },
    hit() {
      tone(180, 0.28, 'sawtooth', 0.28, 0, 60);
      tone(90, 0.3, 'square', 0.2, 0.02, 45);
    },
    gobble() {
      // Three quick descending clucks: Tom's signature sound.
      tone(300, 0.09, 'square', 0.2, 0, 210);
      tone(280, 0.09, 'square', 0.2, 0.1, 190);
      tone(340, 0.16, 'square', 0.22, 0.2, 160);
    },
    hide() {
      tone(500, 0.2, 'sine', 0.12, 0, 300);
    },
    milestone() {
      tone(523, 0.12, 'triangle', 0.2);
      tone(659, 0.12, 'triangle', 0.2, 0.1);
      tone(784, 0.22, 'triangle', 0.22, 0.2);
    },
    escape() {
      [72, 76, 79, 84, 79, 84].forEach((midi, index) => {
        tone(midiToFreq(midi), 0.24, 'triangle', 0.24, index * 0.13);
      });
    },
    caught() {
      [62, 60, 58, 55].forEach((midi, index) => {
        tone(midiToFreq(midi), 0.34, 'sawtooth', 0.14, index * 0.22);
      });
    },
  };
}
