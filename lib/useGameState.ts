'use client';

import { useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import type { GameState } from './game';

// Read-only game state: initial fetch + realtime subscription on row 1.
// onChange fires on every remote update with (next, prev) so screens can diff
// strikeSeq/revealSeq/phase for one-shot effects (prev is null before the
// first fetch resolves).
export function useGameState(onChange?: (next: GameState, prev: GameState | null) => void) {
  const [gs, setGs] = useState<GameState | null>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });
  const prevRef = useRef<GameState | null>(null);

  useEffect(() => {
    let alive = true;
    supabase
      .from('game')
      .select('state')
      .eq('id', 1)
      .single()
      .then(({ data }) => {
        if (alive && data && !prevRef.current) {
          prevRef.current = data.state as GameState;
          setGs(data.state as GameState);
        }
      });

    // ponytail: postgres_changes activates ~1s after SUBSCRIBED; a write landing in
    // that gap is dropped, but the next write self-heals it (full state every time).
    const channel = supabase
      .channel('game-state')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'game', filter: 'id=eq.1' },
        (payload) => {
          if (!alive) return;
          const next = (payload.new as { state: GameState }).state;
          onChangeRef.current?.(next, prevRef.current);
          prevRef.current = next;
          setGs(next);
        },
      )
      .subscribe();

    return () => {
      alive = false;
      supabase.removeChannel(channel);
    };
  }, []);

  return gs;
}
