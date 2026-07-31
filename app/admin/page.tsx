'use client';

import { CSSProperties, useEffect, useState } from 'react';
import { useAdminGame } from '@/lib/useAdminGame';

const COLORS = ['#14A39A', '#FF6922'] as const;
const TABS = [
  ['live', 'LIVE CONTROL'],
  ['teams', 'TEAMS'],
  ['questions', 'QUESTIONS'],
] as const;
type Tab = (typeof TABS)[number][0];

const btn = (bg: string, fg = '#fff'): CSSProperties => ({
  cursor: 'pointer',
  border: 'none',
  background: bg,
  color: fg,
  fontWeight: 700,
  padding: '10px 18px',
  borderRadius: 10,
  fontSize: 14,
});
const field: CSSProperties = {
  minWidth: 0,
  width: '100%',
  padding: '10px 12px',
  borderRadius: 10,
  border: '1px solid #2A5580',
  background: '#0C2A46',
  color: '#fff',
  fontSize: 15,
};
const label: CSSProperties = {
  fontSize: 12,
  fontWeight: 700,
  color: '#9FB8CE',
  letterSpacing: 1,
};

export default function Admin() {
  const { gs, update, error, authFailed, promptPasscode } = useAdminGame();
  const [tab, setTab] = useState<Tab>('live');
  const [now, setNow] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 300);
    return () => clearInterval(t);
  }, []);

  if (!gs) {
    return (
      <div style={{ padding: 40, color: '#9FB8CE', fontSize: 16 }}>
        {error ?? 'Loading game state…'}
      </div>
    );
  }

  const cur = gs.current != null ? gs.questions[gs.current] : null;
  const inRound = gs.phase === 'round' && cur != null;
  const remaining = gs.timerEnd ? Math.max(0, Math.ceil((gs.timerEnd - now) / 1000)) : null;

  const shuffleTeams = () => {
    const names = gs.pool.map((s) => s.trim()).filter(Boolean);
    if (names.length < 2) {
      window.alert('Enter at least 2 names in the pool first.');
      return;
    }
    const shuffled = names.slice();
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    const half = Math.ceil(shuffled.length / 2);
    update((g) => {
      g.teams[0].members = Array.from({ length: 5 }, (_, k) => shuffled.slice(0, half)[k] || '');
      g.teams[1].members = Array.from({ length: 5 }, (_, k) => shuffled.slice(half)[k] || '');
      // Put the draw straight on the projector so the room sees it happen.
      g.phase = 'teams';
      g.timerEnd = null;
    });
  };

  const resetGame = () => {
    if (!window.confirm('Reset scores, envelopes and game state? Questions & teams are kept.')) return;
    update((g) => {
      g.phase = 'idle';
      g.current = null;
      g.used = [];
      g.revealed = [];
      g.strikes = 0;
      g.pot = 0;
      g.timerEnd = null;
      g.teams.forEach((t) => {
        t.score = 0;
      });
    });
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#0C2A46',
        color: '#FFFFFF',
        paddingBottom: 60,
      }}
    >
      {(authFailed || error) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 24px',
            background: '#E7282D',
            fontWeight: 700,
            fontSize: 14,
          }}
        >
          <div style={{ flex: 1 }}>
            {authFailed ? 'Passcode rejected — changes are NOT being saved.' : error}
          </div>
          {authFailed && (
            <button onClick={promptPasscode} style={btn('#fff', '#E7282D')}>
              Enter passcode
            </button>
          )}
        </div>
      )}

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          padding: '14px 24px',
          background: '#11375B',
          borderBottom: '3px solid #14A39A',
        }}
      >
        <div className="display" style={{ fontSize: 26, letterSpacing: 1, color: '#FFC51A' }}>
          FriYAY <span style={{ color: '#FF6922' }}>100</span>
        </div>
        <div style={{ fontSize: 14, color: '#9FB8CE', fontStyle: 'italic' }}>survey says…</div>
        <div style={{ flex: 1 }} />
        <div style={{ fontSize: 13, color: '#9FB8CE' }}>Public screen phase:</div>
        <div
          style={{
            fontWeight: 700,
            fontSize: 14,
            background: '#14A39A',
            color: '#FFFFFF',
            padding: '4px 12px',
            borderRadius: 99,
            textTransform: 'uppercase',
            letterSpacing: 1,
          }}
        >
          {gs.phase}
        </div>
        <a
          href="/"
          target="_blank"
          style={{
            fontWeight: 600,
            fontSize: 14,
            textDecoration: 'none',
            border: '2px solid #14A39A',
            padding: '6px 14px',
            borderRadius: 8,
          }}
        >
          Open Public Page ↗
        </a>
      </div>

      <div style={{ display: 'flex', gap: 8, padding: '16px 24px 0 24px' }}>
        {TABS.map(([id, text]) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{
              cursor: 'pointer',
              border: 'none',
              padding: '10px 22px',
              borderRadius: '10px 10px 0 0',
              fontSize: 15,
              fontWeight: 700,
              letterSpacing: 0.5,
              background: tab === id ? '#14A39A' : '#11375B',
              color: tab === id ? '#fff' : '#9FB8CE',
            }}
          >
            {text}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        <button
          onClick={resetGame}
          style={{
            cursor: 'pointer',
            border: '2px solid #E7282D',
            background: 'transparent',
            color: '#E7282D',
            fontWeight: 700,
            padding: '8px 16px',
            borderRadius: 10,
            fontSize: 13,
          }}
        >
          RESET GAME
        </button>
      </div>

      {tab === 'live' && (
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          <div
            style={{
              display: 'flex',
              gap: 12,
              alignItems: 'center',
              background: '#11375B',
              padding: '14px 18px',
              borderRadius: 14,
            }}
          >
            <div style={{ ...label, fontSize: 13 }}>PUBLIC SCREEN</div>
            <button
              onClick={() =>
                update((g) => {
                  g.phase = 'idle';
                  g.timerEnd = null;
                })
              }
              style={btn('#14A39A')}
            >
              Title Screen
            </button>
            <button
              onClick={() =>
                update((g) => {
                  g.phase = 'teams';
                  g.timerEnd = null;
                })
              }
              style={{
                cursor: 'pointer',
                border: '2px solid #14A39A',
                background: 'transparent',
                color: '#14A39A',
                fontWeight: 700,
                padding: '8px 16px',
                borderRadius: 10,
                fontSize: 14,
              }}
            >
              👥 Show Teams
            </button>
            <button
              onClick={() =>
                update((g) => {
                  g.phase = 'envelopes';
                  g.current = null;
                  g.timerEnd = null;
                })
              }
              style={btn('#FFC51A', '#11375B')}
            >
              Envelopes
            </button>
            <button
              onClick={() =>
                update((g) => {
                  g.phase = 'winner';
                  g.timerEnd = null;
                })
              }
              style={btn('#FF6922')}
            >
              🏆 Winner Screen
            </button>
            <div style={{ flex: 1 }} />
            <div style={{ fontSize: 13, color: '#9FB8CE' }}>Timer</div>
            {/* ponytail: prototype clamped to >=5 on every keystroke, so typing "45" became "5".
                Clamp on blur instead; startTimer re-clamps in case blur never fires. */}
            <input
              type="number"
              value={gs.timerDur || ''}
              onChange={(e) =>
                update((g) => {
                  g.timerDur = parseInt(e.target.value) || 0;
                }, { debounce: true })
              }
              onBlur={() =>
                update((g) => {
                  g.timerDur = Math.max(5, g.timerDur || 60);
                })
              }
              style={{ ...field, width: 64, padding: 8, textAlign: 'center' }}
            />
            <button
              onClick={() =>
                update((g) => {
                  g.timerDur = Math.max(5, g.timerDur || 60);
                  g.timerEnd = Date.now() + g.timerDur * 1000;
                })
              }
              style={{ ...btn('#14A39A'), padding: '10px 16px' }}
            >
              ▶ Start
            </button>
            <button
              onClick={() =>
                update((g) => {
                  g.timerEnd = null;
                })
              }
              style={{ ...btn('#E7282D'), padding: '10px 16px' }}
            >
              ■ Stop
            </button>
            <div
              className="display"
              style={{ fontSize: 22, color: '#FFC51A', minWidth: 52, textAlign: 'center' }}
            >
              {remaining != null ? `${remaining}s` : '—'}
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {gs.teams.map((t, i) => (
              <div
                key={i}
                style={{
                  background: '#11375B',
                  borderRadius: 14,
                  padding: '16px 18px',
                  borderTop: `4px solid ${COLORS[i]}`,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div className="display" style={{ fontSize: 20, color: COLORS[i] }}>
                    {t.name || `Team ${'AB'[i]}`}
                  </div>
                  <div style={{ flex: 1 }} />
                  <button
                    onClick={() =>
                      update((g) => {
                        g.teams[i].score = Math.max(0, g.teams[i].score - 5);
                      })
                    }
                    style={{
                      cursor: 'pointer',
                      border: '1px solid #2A5580',
                      background: '#0C2A46',
                      color: '#fff',
                      width: 34,
                      height: 34,
                      borderRadius: 8,
                      fontSize: 16,
                    }}
                  >
                    −
                  </button>
                  <div
                    className="display"
                    style={{ fontSize: 30, minWidth: 70, textAlign: 'center' }}
                  >
                    {t.score}
                  </div>
                  <button
                    onClick={() =>
                      update((g) => {
                        g.teams[i].score += 5;
                      })
                    }
                    style={{
                      cursor: 'pointer',
                      border: '1px solid #2A5580',
                      background: '#0C2A46',
                      color: '#fff',
                      width: 34,
                      height: 34,
                      borderRadius: 8,
                      fontSize: 16,
                    }}
                  >
                    +
                  </button>
                  <button
                    onClick={() =>
                      update((g) => {
                        g.teams[i].score += g.pot;
                        g.pot = 0;
                      })
                    }
                    style={{ ...btn(COLORS[i]), padding: '10px 14px', fontSize: 13 }}
                  >
                    AWARD POT ({gs.pot})
                  </button>
                </div>
                <div style={{ fontSize: 13, color: '#9FB8CE', marginTop: 6 }}>
                  {t.members.filter(Boolean).join(' · ') || 'No members set'}
                </div>
              </div>
            ))}
          </div>

          {!inRound && (
            <div>
              <div style={{ ...label, fontSize: 13, marginBottom: 10 }}>
                ENVELOPES — click the number the participant picked
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))',
                  gap: 12,
                }}
              >
                {gs.questions.map((q, i) => {
                  const used = gs.used.includes(i);
                  const has = !!q.q.trim();
                  return (
                    <button
                      key={i}
                      disabled={used || !has}
                      onClick={() =>
                        update((g) => {
                          g.current = i;
                          g.phase = 'round';
                          g.revealed = [];
                          g.strikes = 0;
                          g.pot = 0;
                          if (!g.used.includes(i)) g.used.push(i);
                          g.timerEnd = null;
                        })
                      }
                      style={{
                        cursor: 'pointer',
                        border: 'none',
                        borderRadius: 12,
                        padding: '18px 8px',
                        background: !used && has ? '#FFC51A' : '#11375B',
                        color: !used && has ? '#11375B' : '#5A7A99',
                        opacity: used ? 0.5 : 1,
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 6,
                        alignItems: 'center',
                      }}
                    >
                      <div className="display" style={{ fontSize: 30 }}>
                        {i + 1}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          fontWeight: 600,
                          maxWidth: '100%',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {has ? q.q : '(empty)'}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {inRound && cur && (
            <div
              style={{
                background: '#11375B',
                borderRadius: 14,
                padding: 18,
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <div
                  className="display"
                  style={{
                    background: '#FF6922',
                    color: '#fff',
                    fontSize: 18,
                    padding: '6px 14px',
                    borderRadius: 10,
                  }}
                >
                  Q{gs.current! + 1}
                </div>
                <div style={{ fontSize: 20, fontWeight: 700, flex: 1 }}>{cur.q}</div>
                <div
                  style={{
                    textAlign: 'center',
                    background: '#0C2A46',
                    borderRadius: 10,
                    padding: '6px 18px',
                  }}
                >
                  <div style={{ fontSize: 11, color: '#9FB8CE', letterSpacing: 1 }}>POT</div>
                  <div className="display" style={{ fontSize: 26, color: '#FFC51A' }}>
                    {gs.pot}
                  </div>
                </div>
                <button
                  className="display"
                  onClick={() =>
                    update((g) => {
                      if (g.strikes < 3) {
                        g.strikes++;
                        g.strikeSeq++;
                      }
                    })
                  }
                  style={{
                    cursor: 'pointer',
                    border: 'none',
                    background: '#E7282D',
                    color: '#fff',
                    fontSize: 22,
                    padding: '8px 20px',
                    borderRadius: 10,
                  }}
                >
                  ✕ STRIKE ({gs.strikes}/3)
                </button>
                <button
                  className="display"
                  onClick={() => update((g) => { g.strikeSeq++; })}
                  style={{
                    cursor: 'pointer',
                    border: '2px solid #E7282D',
                    background: 'transparent',
                    color: '#E7282D',
                    fontSize: 18,
                    padding: '8px 16px',
                    borderRadius: 10,
                  }}
                >
                  ✕ WRONG BUZZ
                </button>
                <button
                  onClick={() =>
                    update((g) => {
                      g.phase = 'envelopes';
                      g.current = null;
                      g.timerEnd = null;
                    })
                  }
                  style={{
                    cursor: 'pointer',
                    border: '2px solid #14A39A',
                    background: 'transparent',
                    color: '#14A39A',
                    fontWeight: 700,
                    padding: '8px 14px',
                    borderRadius: 10,
                    fontSize: 13,
                  }}
                >
                  ← Envelopes
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {cur.answers.map((a, j) => {
                  if (!a.t.trim()) return null;
                  const rev = gs.revealed.includes(j);
                  return (
                    <button
                      key={j}
                      onClick={() =>
                        update((g) => {
                          if (g.revealed.includes(j)) {
                            g.revealed = g.revealed.filter((x) => x !== j);
                            g.pot = Math.max(0, g.pot - a.p);
                          } else {
                            g.revealed.push(j);
                            g.pot += a.p;
                            g.revealSeq++;
                          }
                        })
                      }
                      style={{
                        cursor: 'pointer',
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 12,
                        border: 'none',
                        borderRadius: 10,
                        padding: '12px 16px',
                        background: rev ? '#14A39A' : '#0C2A46',
                        color: rev ? '#fff' : '#C8D8E8',
                      }}
                    >
                      <div className="display" style={{ fontSize: 18, width: 24 }}>
                        {j + 1}
                      </div>
                      <div style={{ fontSize: 17, fontWeight: 600, flex: 1 }}>{a.t}</div>
                      <div className="display" style={{ fontSize: 18 }}>
                        {a.p}
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1 }}>
                        {rev ? 'SHOWN' : 'REVEAL'}
                      </div>
                    </button>
                  );
                })}
              </div>
              <div style={{ fontSize: 13, color: '#9FB8CE' }}>
                Reveal answers → points go to the POT. Award the pot to the winning team above. Wrong
                answer → STRIKE.
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'teams' && (
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div
            style={{
              background: '#11375B',
              borderRadius: 14,
              padding: 18,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              borderTop: '4px solid #FFC51A',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ ...label, fontSize: 13 }}>PARTICIPANT POOL (10 NAMES)</div>
              <div style={{ flex: 1 }} />
              <button onClick={shuffleTeams} style={btn('#FFC51A', '#11375B')}>
                🎲 Generate Random Teams
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 8 }}>
              {gs.pool.map((name, i) => (
                <input
                  key={i}
                  value={name}
                  placeholder={`Person ${i + 1}`}
                  onChange={(e) =>
                    update((g) => {
                      g.pool[i] = e.target.value;
                    }, { debounce: true })
                  }
                  style={field}
                />
              ))}
            </div>
            <div style={{ fontSize: 13, color: '#9FB8CE' }}>
              Enter all 10 participant names, then generate — 5 will be randomly assigned to each
              team. You can still edit members below afterwards.
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
            {gs.teams.map((t, i) => (
              <div
                key={i}
                style={{
                  background: '#11375B',
                  borderRadius: 14,
                  padding: 18,
                  borderTop: `4px solid ${COLORS[i]}`,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={label}>TEAM {'AB'[i]} NAME</div>
                <input
                  value={t.name}
                  placeholder="Team name"
                  onChange={(e) =>
                    update((g) => {
                      g.teams[i].name = e.target.value;
                    }, { debounce: true })
                  }
                  style={{ ...field, padding: 12, fontSize: 18, fontWeight: 700 }}
                />
                <div style={{ ...label, marginTop: 6 }}>MEMBERS (5)</div>
                {t.members.map((m, j) => (
                  <input
                    key={j}
                    value={m}
                    placeholder={`Member ${j + 1}`}
                    onChange={(e) =>
                      update((g) => {
                        g.teams[i].members[j] = e.target.value;
                      }, { debounce: true })
                    }
                    style={field}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'questions' && (
        <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ fontSize: 13, color: '#9FB8CE', flex: 1 }}>
              Enter questions &amp; answers in Bahasa Indonesia, points = jumlah responden survei.
              Leave unused answer rows empty.
            </div>
            <button
              onClick={() =>
                update((g) => {
                  g.questions.push({
                    q: '',
                    answers: Array.from({ length: 7 }, () => ({ t: '', p: 0 })),
                  });
                })
              }
              style={btn('#14A39A')}
            >
              + Add Question
            </button>
          </div>
          {gs.questions.map((q, i) => (
            <div
              key={i}
              style={{
                background: '#11375B',
                borderRadius: 14,
                padding: '16px 18px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                <div
                  className="display"
                  style={{
                    background: '#14A39A',
                    color: '#fff',
                    fontSize: 16,
                    padding: '6px 12px',
                    borderRadius: 10,
                  }}
                >
                  Q{i + 1}
                </div>
                <input
                  value={q.q}
                  placeholder="Pertanyaan survei…"
                  onChange={(e) =>
                    update((g) => {
                      g.questions[i].q = e.target.value;
                    }, { debounce: true })
                  }
                  style={{ ...field, flex: 1, padding: 12, fontSize: 16, fontWeight: 600 }}
                />
                <div style={{ fontSize: 12, color: '#9FB8CE', minWidth: 70, textAlign: 'right' }}>
                  {gs.used.includes(i) ? 'USED' : q.q.trim() ? 'ready' : ''}
                </div>
                <button
                  title="Remove question"
                  onClick={() => {
                    if (!window.confirm(`Remove Q${i + 1}?`)) return;
                    update((g) => {
                      g.questions.splice(i, 1);
                      g.used = g.used.filter((u) => u !== i).map((u) => (u > i ? u - 1 : u));
                      if (g.current === i) {
                        g.current = null;
                        if (g.phase === 'round') g.phase = 'envelopes';
                        g.revealed = [];
                        g.strikes = 0;
                        g.pot = 0;
                      } else if (g.current != null && g.current > i) g.current--;
                    });
                  }}
                  style={{
                    cursor: 'pointer',
                    border: '1px solid #E7282D',
                    background: 'transparent',
                    color: '#E7282D',
                    fontWeight: 700,
                    width: 34,
                    height: 34,
                    borderRadius: 8,
                    fontSize: 16,
                    flexShrink: 0,
                  }}
                >
                  ✕
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                {q.answers.map((a, j) => (
                  <div key={j} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <div style={{ fontSize: 13, color: '#9FB8CE', width: 16, textAlign: 'right' }}>
                      {j + 1}
                    </div>
                    <input
                      value={a.t}
                      placeholder="Jawaban"
                      onChange={(e) =>
                        update((g) => {
                          g.questions[i].answers[j].t = e.target.value;
                        }, { debounce: true })
                      }
                      style={{ ...field, flex: 1, padding: '9px 12px', borderRadius: 8, fontSize: 14 }}
                    />
                    <input
                      type="number"
                      value={a.p || ''}
                      placeholder="0"
                      onChange={(e) =>
                        update((g) => {
                          g.questions[i].answers[j].p = parseInt(e.target.value) || 0;
                        }, { debounce: true })
                      }
                      style={{
                        ...field,
                        width: 60,
                        padding: '9px 8px',
                        borderRadius: 8,
                        color: '#FFC51A',
                        fontSize: 14,
                        textAlign: 'center',
                        fontWeight: 700,
                      }}
                    />
                    <button
                      title="Remove answer"
                      onClick={() =>
                        update((g) => {
                          g.questions[i].answers.splice(j, 1);
                          if (g.current === i) {
                            g.revealed = [];
                            g.pot = 0;
                          }
                        })
                      }
                      style={{
                        cursor: 'pointer',
                        border: 'none',
                        background: 'transparent',
                        color: '#5A7A99',
                        fontSize: 14,
                        width: 24,
                        height: 24,
                        padding: 0,
                        flexShrink: 0,
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
              <button
                onClick={() =>
                  update((g) => {
                    g.questions[i].answers.push({ t: '', p: 0 });
                  })
                }
                style={{
                  cursor: 'pointer',
                  alignSelf: 'flex-start',
                  border: '1px dashed #2A5580',
                  background: 'transparent',
                  color: '#9FB8CE',
                  fontWeight: 600,
                  padding: '7px 14px',
                  borderRadius: 8,
                  fontSize: 13,
                }}
              >
                + Add Answer
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
