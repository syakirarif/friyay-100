// Audio for the projector screen, with graceful degradation:
// drop MP3s into public/sfx/ and they get used; anything missing falls back to
// the synthesized tones below, so the show always has sound.
//
// Files are probed once, when the host enables sound — that click is also the
// user gesture browsers require before any audio may play.

export type SfxName = 'reveal' | 'strike' | 'timeUp' | 'roundStart' | 'whoosh' | 'fanfare';

const FILES: Record<SfxName, string> = {
  reveal: '/sfx/reveal.mp3',
  strike: '/sfx/strike.mp3',
  timeUp: '/sfx/time-up.mp3',
  roundStart: '/sfx/round-start.mp3',
  whoosh: '/sfx/whoosh.mp3',
  fanfare: '/sfx/fanfare.mp3',
};
const MUSIC_FILE = '/sfx/music.mp3';
const MUSIC_VOLUME = 0.25; // sits under the effects

let enabled = false;
let probed = false;
const clips = new Map<SfxName, HTMLAudioElement>(); // only files that actually loaded
let music: HTMLAudioElement | null = null;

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

  const m = new Audio(MUSIC_FILE);
  m.preload = 'auto';
  m.loop = true;
  m.volume = MUSIC_VOLUME;
  m.addEventListener(
    'canplaythrough',
    () => {
      music = m;
      if (enabled) void m.play().catch(() => {});
    },
    { once: true },
  );
  m.addEventListener('error', () => {
    music = null;
    console.info(`[sfx] ${MUSIC_FILE} not available — no background music`);
  });
}

// Sound starts muted; browsers only allow audio after a user gesture, which is
// why enabling also resumes the synth context and kicks off file loading.
export function setSoundEnabled(on: boolean) {
  enabled = on;
  if (on) {
    probeFiles();
    void ctx().resume();
    if (music) void music.play().catch(() => {});
  } else {
    music?.pause();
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

function synth(name: SfxName) {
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
