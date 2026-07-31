'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useGameState } from '@/lib/useGameState';
import { setMusic, setSoundEnabled, sfx } from '@/lib/sfx';

const COLORS = ['#14A39A', '#FF6922'] as const;
const ENVELOPE_COLORS = ['#FFC51A', '#FF6922', '#14A39A', '#E7282D'];
const CONFETTI_COLORS = ['#FFC51A', '#FF6922', '#14A39A', '#E7282D', '#FFFFFF'];

export default function Public() {
  const [now, setNow] = useState(0);
  const [showStrike, setShowStrike] = useState(false);
  const [strikeCount, setStrikeCount] = useState(1);
  const [showWrongBuzz, setShowWrongBuzz] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const strikeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wrongBuzzTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const buzzedRef = useRef<number | null>(null);

  // One-shot effects ride on monotonic counters, not on state equality:
  // Admin bumps strikeSeq/revealSeq, we diff them against the previous snapshot.
  const gs = useGameState((next, prev) => {
    if (!prev) return;
    if (next.strikeSeq > prev.strikeSeq) {
      sfx('strike');
      if (next.strikes > prev.strikes) {
        // Real STRIKE — show accumulated X count overlay
        setShowStrike(true);
        setStrikeCount(next.strikes);
        if (strikeTimer.current) clearTimeout(strikeTimer.current);
        strikeTimer.current = setTimeout(() => setShowStrike(false), 1600);
      } else {
        // Wrong Buzz — single centered X, no strike balance change
        setShowWrongBuzz(true);
        if (wrongBuzzTimer.current) clearTimeout(wrongBuzzTimer.current);
        wrongBuzzTimer.current = setTimeout(() => setShowWrongBuzz(false), 1600);
      }
    }
    if (next.revealSeq > prev.revealSeq) sfx('reveal');
    if (next.phase === 'round' && prev.phase !== 'round') sfx('roundStart');
    if (next.phase === 'teams' && prev.phase !== 'teams') sfx('roundStart');
    if (next.phase === 'envelopes' && prev.phase !== 'envelopes') sfx('whoosh');
  });

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => {
      clearInterval(t);
      if (strikeTimer.current) clearTimeout(strikeTimer.current);
      if (wrongBuzzTimer.current) clearTimeout(wrongBuzzTimer.current);
    };
  }, []);

  // Buzzer at 0 — once per timer run, keyed on timerEnd.
  useEffect(() => {
    if (gs?.timerEnd && Date.now() >= gs.timerEnd && buzzedRef.current !== gs.timerEnd) {
      buzzedRef.current = gs.timerEnd;
      sfx('timeUp');
    }
  }, [now, gs]);

  const confetti = useMemo(
    () => (
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}>
        {Array.from({ length: 90 }, (_, i) => (
          <div
            key={i}
            style={{
              position: 'absolute',
              top: '-6vh',
              left: `${((i * 7.3) % 100)}%`,
              width: 8 + (i % 4) * 4,
              height: 12 + (i % 3) * 6,
              background: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
              borderRadius: i % 3 ? 2 : '50%',
              animation: `confettiFall ${3 + (i % 5) * 0.7}s linear ${(i % 10) * 0.35}s infinite`,
              zIndex: 40,
              pointerEvents: 'none',
            }}
          />
        ))}
      </div>
    ),
    [],
  );

  // Before the first fetch resolves the projector shows the title screen.
  const phase = gs?.phase ?? 'idle';

  // Background music follows the phase: the round (a question in play) uses the
  // game track, the winner screen the celebration track, and every other phase
  // the default bed. setMusic no-ops while sound is muted, so the right track is
  // ready the moment the host enables sound.
  useEffect(() => {
    setMusic(phase === 'winner' ? 'fanfare' : phase === 'round' ? 'game' : 'music');
  }, [phase]);

  const cur = gs && gs.current != null ? gs.questions[gs.current] : null;
  const remaining = gs?.timerEnd ? Math.max(0, Math.ceil((gs.timerEnd - now) / 1000)) : null;
  const isRound = phase === 'round' && !!cur;

  const filled = cur ? cur.answers.map((a, j) => ({ a, j })).filter((x) => x.a.t.trim()) : [];
  const slotCount = Math.max(filled.length, 8);
  const boardRows = Math.ceil(slotCount / 2);

  let winnerName = "IT'S A TIE!";
  let winnerScoreLine = '';
  let winnerMembers: string[] = [];
  if (gs) {
    const [a, b] = gs.teams;
    if (a.score !== b.score) {
      const w = a.score > b.score ? a : b;
      winnerName = (w.name || 'Team ' + (a.score > b.score ? 'A' : 'B')).toUpperCase();
      winnerMembers = w.members.filter(Boolean);
    }
    winnerScoreLine = `${a.name || 'Team A'} ${a.score}  —  ${b.score} ${b.name || 'Team B'}`;
  }

  const toggleSound = () => {
    const on = !soundOn;
    setSoundOn(on);
    setSoundEnabled(on);
    if (on) sfx('reveal');
  };

  return (
    <div
      className="public-screen"
      style={{
        height: '100vh',
        background:
          'radial-gradient(ellipse at 50% 30%, #1A4A75 0%, #11375B 55%, #0B2540 100%)',
        color: '#FFFFFF',
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {gs && (phase === 'round' || phase === 'envelopes') && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '.4vw',
            padding: '1.6vw 3vw 0 3vw',
          }}
        >
          {gs.teams.map((t, i) => (
            <div
              key={i}
              style={{
                background: '#0B2540',
                borderRadius: '1vw',
                borderBottom: `.4vw solid ${COLORS[i]}`,
                padding: '.8vw 1.6vw',
                display: 'flex',
                alignItems: 'center',
                gap: '1.4vw',
              }}
            >
              <div style={{ minWidth: 0, flex: 1 }}>
                <div
                  className="display"
                  style={{
                    fontSize: '1.8vw',
                    color: COLORS[i],
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {t.name || `Team ${'AB'[i]}`}
                </div>
                <div
                  style={{
                    fontSize: '1vw',
                    fontWeight: 600,
                    color: '#8FA9C4',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {t.members.filter(Boolean).join(' · ') || ' '}
                </div>
              </div>
              <div className="display" style={{ fontSize: '3vw', color: '#fff' }}>
                {t.score}
              </div>
            </div>
          ))}
        </div>
      )}

      {phase === 'idle' && (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 28,
            textAlign: 'center',
          }}
        >
          <div style={{ animation: 'floaty 4s ease-in-out infinite' }}>
            <div
              className="display"
              style={{
                fontSize: '9vw',
                lineHeight: 1,
                letterSpacing: 2,
                color: '#FFC51A',
                textShadow: '0 8px 0 #B8860B, 0 16px 40px rgba(0,0,0,.5)',
              }}
            >
              FriYAY{' '}
              <span
                style={{
                  color: '#FF6922',
                  textShadow: '0 8px 0 #A63E0E, 0 16px 40px rgba(0,0,0,.5)',
                }}
              >
                100
              </span>
            </div>
          </div>
          <div
            className="display"
            style={{
              fontSize: '3vw',
              color: '#14A39A',
              letterSpacing: 4,
              textTransform: 'lowercase',
            }}
          >
            — survey says… —
          </div>
          <div
            style={{
              display: 'flex',
              gap: 40,
              fontSize: '1.6vw',
              fontWeight: 600,
              color: '#C8D8E8',
              marginTop: 20,
            }}
          >
            <div>📅 July 31, 2026 · 4–5 PM</div>
            <div>📍 Butterfly Pea 1 &amp; 2, 10th Floor</div>
          </div>
        </div>
      )}

      {phase === 'teams' && gs && (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '2.5vw',
            padding: '3vw',
          }}
        >
          <div
            className="display"
            style={{
              fontSize: '4vw',
              color: '#FFC51A',
              letterSpacing: 2,
              animation: 'popIn .5s ease',
            }}
          >
            MEET THE TEAMS!
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '2.5vw',
              width: '85%',
            }}
          >
            {gs.teams.map((t, i) => (
              <div
                key={i}
                style={{
                  background: '#0B2540',
                  borderRadius: '1.4vw',
                  borderTop: `.5vw solid ${COLORS[i]}`,
                  padding: '2vw',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '1.4vw',
                  boxShadow: '0 10px 30px rgba(0,0,0,.4)',
                  animation: 'popIn .5s ease backwards',
                  animationDelay: `${0.2 + i * 0.15}s`,
                }}
              >
                <div
                  className="display"
                  style={{
                    fontSize: '3vw',
                    color: COLORS[i],
                    lineHeight: 1,
                    textAlign: 'center',
                  }}
                >
                  {t.name || `Team ${'AB'[i]}`}
                </div>
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '1vw',
                    width: '100%',
                  }}
                >
                  {t.members.filter(Boolean).map((m, j) => (
                    <div
                      key={j}
                      style={{
                        background: COLORS[i],
                        color: '#fff',
                        fontWeight: 700,
                        fontSize: '1.6vw',
                        padding: '.6vw 1.6vw',
                        borderRadius: 99,
                        boxShadow: '0 6px 16px rgba(0,0,0,.35)',
                        maxWidth: '100%',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                        // Names land one after another so the draw reads as a reveal.
                        animation: 'popIn .5s ease backwards',
                        animationDelay: `${0.5 + i * 0.15 + j * 0.12}s`,
                      }}
                    >
                      {m}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {phase === 'envelopes' && gs && (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 40,
            padding: 40,
          }}
        >
          <div
            className="display"
            style={{
              fontSize: '4vw',
              color: '#FFC51A',
              letterSpacing: 2,
              animation: 'popIn .5s ease',
            }}
          >
            PICK AN ENVELOPE!
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(5,1fr)',
              gap: '2.2vw',
              width: '80%',
            }}
          >
            {gs.questions.map((q, i) => {
              const used = gs.used.includes(i);
              return (
                <div
                  key={i}
                  style={{
                    aspectRatio: '4/3',
                    borderRadius: '1vw',
                    background: used ? '#0B2540' : ENVELOPE_COLORS[i % 4],
                    opacity: used ? 0.45 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    position: 'relative',
                    boxShadow: '0 10px 30px rgba(0,0,0,.4)',
                    animation: 'popIn .5s ease backwards',
                    animationDelay: `${i * 0.06}s`,
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      left: 0,
                      right: 0,
                      height: 0,
                      borderLeft: 'solid transparent',
                      borderRight: 'solid transparent',
                      borderLeftWidth: '5.5vw',
                      borderRightWidth: '5.5vw',
                      borderTop: '4vw solid rgba(0,0,0,.18)',
                    }}
                  />
                  <div
                    className="display"
                    style={{
                      fontSize: '3.4vw',
                      color: used ? '#3D5A78' : '#fff',
                      zIndex: 1,
                      textShadow: '0 3px 8px rgba(0,0,0,.3)',
                    }}
                  >
                    {i + 1}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {isRound && gs && cur && (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            padding: '2.4vw 3vw 1vw 3vw',
            gap: '1.6vw',
            minHeight: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {/* Left: Q badge */}
            <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
              <div
                className="display"
                style={{
                  background: '#FF6922',
                  color: '#fff',
                  fontSize: '2.4vw',
                  padding: '.7vw 1.6vw',
                  borderRadius: '1vw',
                  boxShadow: '0 6px 16px rgba(0,0,0,.35)',
                }}
              >
                Q{gs.current! + 1}
              </div>
            </div>
            {/* Center: timer + POT */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '1.2vw' }}>
              {remaining != null && (
                <div
                  style={{
                    background: remaining <= 10 ? '#E7282D' : '#14A39A',
                    borderRadius: '1vw',
                    padding: '.7vw 1.8vw',
                    textAlign: 'center',
                    animation: 'popIn .3s ease',
                  }}
                >
                  <div
                    style={{
                      fontSize: '1.1vw',
                      fontWeight: 700,
                      letterSpacing: 2,
                      color: 'rgba(255,255,255,.7)',
                    }}
                  >
                    TIME
                  </div>
                  <div className="display" style={{ fontSize: '3.2vw', lineHeight: 1 }}>
                    {remaining}
                  </div>
                </div>
              )}
              <div
                style={{
                  background: '#0B2540',
                  border: '3px solid #FFC51A',
                  borderRadius: '1vw',
                  padding: '.7vw 2vw',
                  textAlign: 'center',
                  animation: 'pulseGlow 2.5s ease-in-out infinite',
                }}
              >
                <div
                  style={{ fontSize: '1.1vw', fontWeight: 700, letterSpacing: 2, color: '#FFC51A' }}
                >
                  POT
                </div>
                <div
                  className="display"
                  style={{ fontSize: '3.2vw', lineHeight: 1, color: '#FFC51A' }}
                >
                  {gs.pot}
                </div>
              </div>
            </div>
            {/* Right: strike squares */}
            <div style={{ flex: 1, display: 'flex', justifyContent: 'flex-end' }}>
              <div style={{ display: 'flex', gap: '.8vw' }}>
                {[0, 1, 2].map((i) => (
                  <div
                    key={i}
                    className="display"
                    style={{
                      width: '3.8vw',
                      height: '3.8vw',
                      borderRadius: '.8vw',
                      background: i < gs.strikes ? '#E7282D' : '#0B2540',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '2.6vw',
                      color: i < gs.strikes ? '#fff' : '#1E4A73',
                    }}
                  >
                    ✕
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div
            style={{
              flex: 1,
              display: 'grid',
              gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)',
              gridAutoFlow: 'row',
              gridTemplateRows: `repeat(${boardRows},1fr)`,
              gap: '1vw',
              minHeight: 0,
            }}
          >
            {Array.from({ length: slotCount }, (_, s) => {
              const f = filled[s];
              const rev = !!f && gs.revealed.includes(f.j);
              return (
                <div
                  key={s}
                  style={{
                    borderRadius: '.9vw',
                    background: rev
                      ? 'linear-gradient(180deg,#17B8AE,#0F8A82)'
                      : f
                        ? '#0B2540'
                        : 'transparent',
                    border: `.2vw solid ${rev ? '#FFC51A' : f ? '#1E4A73' : 'transparent'}`,
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 1.4vw',
                    gap: '1.2vw',
                    animation: rev ? 'flipIn .5s ease' : 'none',
                    boxShadow: '0 6px 18px rgba(0,0,0,.3)',
                    visibility: f ? 'visible' : 'hidden',
                  }}
                >
                  <div
                    className="display"
                    style={{
                      width: '3vw',
                      height: '3vw',
                      borderRadius: '50%',
                      background: rev ? '#FFC51A' : '#5A7A99',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1.8vw',
                      color: '#11375B',
                      flexShrink: 0,
                    }}
                  >
                    {f ? s + 1 : ''}
                  </div>
                  <div
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: '2vw',
                      fontWeight: 700,
                      textTransform: 'uppercase',
                      letterSpacing: 1,
                      lineHeight: 1.15,
                      overflowWrap: 'break-word',
                      wordBreak: 'break-word',
                    }}
                  >
                    {rev ? f.a.t : ''}
                  </div>
                  <div
                    className="display"
                    style={{ fontSize: '2.4vw', color: '#FFC51A', flexShrink: 0 }}
                  >
                    {rev ? f.a.p : ''}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {phase === 'winner' && gs && (
        <div
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '2.5vw',
            textAlign: 'center',
          }}
        >
          <div
            className="display"
            style={{
              fontSize: '3vw',
              color: '#14A39A',
              letterSpacing: 3,
              animation: 'popIn .5s ease',
            }}
          >
            🏆 AND THE WINNER IS…
          </div>
          <div
            className="display"
            style={{
              fontSize: '8vw',
              lineHeight: 1,
              color: '#FFC51A',
              textShadow: '0 8px 0 #B8860B,0 16px 40px rgba(0,0,0,.5)',
              animation: 'popIn .7s ease backwards',
              animationDelay: '.3s',
            }}
          >
            {winnerName}
          </div>
          <div
            style={{
              fontSize: '2vw',
              fontWeight: 600,
              color: '#C8D8E8',
              animation: 'popIn .7s ease backwards',
              animationDelay: '.5s',
            }}
          >
            {winnerScoreLine}
          </div>
          <div
            style={{
              display: 'flex',
              gap: '1.2vw',
              flexWrap: 'wrap',
              justifyContent: 'center',
              maxWidth: '60vw',
              animation: 'popIn .7s ease backwards',
              animationDelay: '.7s',
            }}
          >
            {winnerMembers.map((name, i) => (
              <div
                key={i}
                style={{
                  background: '#FF6922',
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: '1.4vw',
                  padding: '.6vw 1.6vw',
                  borderRadius: 99,
                  boxShadow: '0 6px 16px rgba(0,0,0,.35)',
                }}
              >
                {name}
              </div>
            ))}
          </div>
        </div>
      )}

      {showStrike && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(11,20,35,.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '3vw',
            zIndex: 50,
            animation: 'strikeShake .5s ease',
          }}
        >
          {Array.from({ length: strikeCount }, (_, i) => (
            <div
              key={i}
              className="display"
              style={{
                fontSize: '16vw',
                color: '#E7282D',
                textShadow: '0 0 60px rgba(231,40,45,.8)',
                animation: 'popIn .3s ease backwards',
                animationDelay: `${i * 0.1}s`,
              }}
            >
              ✕
            </div>
          ))}
        </div>
      )}

      {showWrongBuzz && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(11,20,35,.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            animation: 'strikeShake .5s ease',
          }}
        >
          <div
            className="display"
            style={{
              fontSize: '16vw',
              color: '#E7282D',
              textShadow: '0 0 60px rgba(231,40,45,.8)',
              animation: 'popIn .3s ease',
            }}
          >
            ✕
          </div>
        </div>
      )}

      {phase === 'winner' && confetti}

      <button
        onClick={toggleSound}
        style={{
          position: 'absolute',
          bottom: '1vw',
          right: '1vw',
          zIndex: 60,
          cursor: 'pointer',
          border: 'none',
          background: 'rgba(255,255,255,.12)',
          color: '#fff',
          fontSize: 14,
          padding: '8px 14px',
          borderRadius: 99,
          fontWeight: 600,
        }}
      >
        {soundOn ? '🔊 Sound on' : '🔇 Sound off'}
      </button>
    </div>
  );
}
