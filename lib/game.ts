// Game state shape shared by Admin (writer) and Public (renderer).
// Ported verbatim from freshState() in the design prototype (Admin.dc.html).

export type Answer = { t: string; p: number };
export type Question = { q: string; answers: Answer[] };
export type Team = { name: string; members: string[]; score: number };
export type Phase = 'idle' | 'teams' | 'envelopes' | 'round' | 'winner';

export type GameState = {
  v: 1;
  phase: Phase;
  current: number | null;
  teams: [Team, Team];
  pool: string[];
  questions: Question[];
  used: number[];
  revealed: number[];
  strikes: number;
  pot: number;
  // Monotonic counters: Public diffs them against its previous state to
  // trigger one-shot effects (strike overlay + SFX, reveal sound).
  strikeSeq: number;
  revealSeq: number;
  timerEnd: number | null; // epoch ms
  timerDur: number; // seconds
};

const emptyAns = (): Answer[] => Array.from({ length: 7 }, () => ({ t: '', p: 0 }));

export function freshState(): GameState {
  const questions: Question[] = Array.from({ length: 10 }, () => ({ q: '', answers: emptyAns() }));
  questions[0] = {
    q: 'Sebutkan alasan karyawan datang terlambat ke kantor',
    answers: [
      { t: 'Macet', p: 35 }, { t: 'Bangun kesiangan', p: 25 }, { t: 'Hujan deras', p: 15 },
      { t: 'Ban bocor', p: 10 }, { t: 'Antre ojek online', p: 8 }, { t: 'Lupa bawa kartu akses', p: 5 },
      { t: 'Ketiduran di bus', p: 2 },
    ],
  };
  questions[1] = {
    q: 'Sebutkan makanan yang paling sering dipesan saat lembur',
    answers: [
      { t: 'Nasi goreng', p: 30 }, { t: 'Mie instan', p: 25 }, { t: 'Ayam geprek', p: 18 },
      { t: 'Bakso', p: 12 }, { t: 'Martabak', p: 8 }, { t: 'Kopi & roti', p: 5 },
      { t: 'Seblak', p: 2 },
    ],
  };
  return {
    v: 1,
    phase: 'idle',
    current: null,
    teams: [
      { name: 'Team A', members: ['', '', '', '', ''], score: 0 },
      { name: 'Team B', members: ['', '', '', '', ''], score: 0 },
    ],
    pool: ['', '', '', '', '', '', '', '', '', ''],
    questions,
    used: [],
    revealed: [],
    strikes: 0,
    pot: 0,
    strikeSeq: 0,
    revealSeq: 0,
    timerEnd: null,
    timerDur: 60,
  };
}
