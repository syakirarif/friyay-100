// Audio for the projector screen, with graceful degradation:
// drop MP3s into public/sfx/ and they get used; anything missing falls back to
// the synthesized tones below, so the show always has sound.
//
// Mutually-exclusive background music tracks, driven by the game phase:
//   music.mp3   — the default bed (title / teams / envelopes)
//   game.mp3    — the answer-board bed while a question is in play (round)
//   fanfare.mp3 — the winner celebration; replaces the bed on the winner screen
// Switching tracks stops the other. music.mp3 and game.mp3 have no synth
// fallback (silence if absent); fanfare falls back to a one-shot synth sting so
// the winner screen still lands even without the file.
//
// Files are probed once, when the host enables sound — that click is also the
// user gesture browsers require before any audio may play.

export type SfxName = 'reveal' | 'strike' | 'timeUp' | 'roundStart' | 'whoosh';
export type MusicName = 'music' | 'game' | 'fanfare';

const FILES: Record<SfxName, string> = {
  reveal: '/sfx/reveal.mp3',
  strike: '/sfx/strike.mp3',
  timeUp: '/sfx/time-up.mp3',
  roundStart: '/sfx/round-start.mp3',
  whoosh: '/sfx/whoosh.mp3',
};
const MUSIC_FILES: Record<MusicName, string> = {
  music: '/sfx/music.mp3',
  game: '/sfx/game.mp3',
  fanfare: '/sfx/fanfare.mp3',
};
const MUSIC_VOLUME: Record<MusicName, number> = {
  music: 0.3, // sits under the effects
  game: 0.3, // the in-round bed, under the reveal/strike/timer effects
  fanfare: 0.3, // the winner celebration bed
};

let enabled = false;
let probed = false;
const clips = new Map<SfxName, HTMLAudioElement>(); // only files that actually loaded
const musicClips = new Map<MusicName, HTMLAudioElement>();
let currentTrack: MusicName | null = 'music'; // the track the current phase wants

function probeFiles() {
  if (probed) return;
  probed = true;

  for (const [name, src] of Object.entries(FILES) as [SfxName, string][]) {
    const a = new Audio(src);
    a.preload = 'auto';
    a.addEventListener('canplaythrough', () => clips.set(name, a), { once: true });
    a.addEventListener('error', () => {
      clips.delete(name);
      console.info(`[sfx] ${src} not available — using synth fallback`);
    });
  }

  for (const [name, src] of Object.entries(MUSIC_FILES) as [MusicName, string][]) {
    const m = new Audio(src);
    m.preload = 'auto';
    m.loop = true;
    m.volume = MUSIC_VOLUME[name];
    m.addEventListener(
      'canplaythrough',
      () => {
        musicClips.set(name, m);
        if (enabled && currentTrack === name) void m.play().catch(() => {});
      },
      { once: true },
    );
    m.addEventListener('error', () => {
      musicClips.delete(name);
      console.info(`[sfx] ${src} not available — no ${name} music`);
    });
  }
}

// Play the desired track, pause the others. Called on enable and on switch.
function applyMusic() {
  for (const [name, el] of musicClips) {
    if (name !== currentTrack && !el.paused) el.pause();
  }
  if (!enabled || !currentTrack) return;
  const el = musicClips.get(currentTrack);
  if (el) {
    void el.play().catch(() => {});
  } else if (currentTrack === 'fanfare') {
    // No file — a one-shot synth sting so the winner screen still lands.
    synth('fanfare');
  }
}

// Switch the background track (driven by phase). No-op if already on it, so
// moving between the non-winner phases doesn't restart music.mp3.
export function setMusic(track: MusicName | null) {
  if (track === currentTrack) return;
  currentTrack = track;
  const el = track ? musicClips.get(track) : undefined;
  if (el) el.currentTime = 0; // a switch restarts the incoming track
  applyMusic();
}

// Sound starts muted; browsers only allow audio after a user gesture, which is
// why enabling also resumes the synth context and kicks off file loading.
export function setSoundEnabled(on: boolean) {
  enabled = on;
  if (on) {
    probeFiles();
    void ctx().resume();
    applyMusic();
  } else {
    for (const el of musicClips.values()) el.pause();
  }
}

export function sfx(name: SfxName) {
  if (!enabled) return;
  const base = clips.get(name);
  if (base) {
    // Clone so rapid repeats overlap instead of cutting each other off.
    const a = base.cloneNode() as HTMLAudioElement;
    a.volume = base.volume;
    void a.play().catch(() => synth(name));
    return;
  }
  synth(name);
}

// --- Synthesized fallback -------------------------------------------------

type SynthName = SfxName | 'fanfare';

let ac: AudioContext | null = null;

function ctx(): AudioContext {
  if (!ac) {
    const Ctor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ac = new Ctor();
  }
  return ac;
}

function tone(freq: number, dur: number, type: OscillatorType, when: number, vol: number) {
  const c = ctx();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, c.currentTime + when);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + when + dur);
  o.connect(g);
  g.connect(c.destination);
  o.start(c.currentTime + when);
  o.stop(c.currentTime + when + dur + 0.05);
}

function synth(name: SynthName) {
  try {
    if (name === 'reveal') {
      tone(660, 0.15, 'triangle', 0, 0.3);
      tone(990, 0.3, 'triangle', 0.12, 0.3);
    }
    if (name === 'strike') {
      tone(140, 0.5, 'sawtooth', 0, 0.35);
      tone(110, 0.5, 'sawtooth', 0, 0.35);
    }
    if (name === 'timeUp') {
      tone(200, 0.3, 'square', 0, 0.25);
      tone(200, 0.3, 'square', 0.35, 0.25);
      tone(150, 0.6, 'square', 0.7, 0.3);
    }
    if (name === 'roundStart') {
      [330, 415, 495, 660].forEach((f, i) => tone(f, 0.25, 'triangle', i * 0.09, 0.25));
    }
    if (name === 'whoosh') {
      tone(880, 0.35, 'sine', 0, 0.15);
      tone(440, 0.35, 'sine', 0.1, 0.15);
    }
    if (name === 'fanfare') {
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.3, 'triangle', i * 0.16, 0.3));
      tone(261, 1.4, 'triangle', 0, 0.15);
    }
  } catch {
    // Audio is decorative — never let it break the show.
  }
}
