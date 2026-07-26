'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from './supabase';
import type { GameState } from './game';

const PASS_KEY = 'friyay100:passcode';

// Admin is the single writer: the local copy is the source of truth and every
// update() applies optimistically, then writes the whole state through
// /api/state — immediately for buttons, debounced 500ms for typing.
export function useAdminGame() {
  const [gs, setGs] = useState<GameState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [authFailed, setAuthFailed] = useState(false);
  const gsRef = useRef<GameState | null>(null);
  const passRef = useRef('');
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queueRef = useRef<Promise<void>>(Promise.resolve());

  const post = useCallback(() => {
    const body = JSON.stringify(gsRef.current);
    // Serialize posts so a slow earlier request can't overwrite a newer full-state write.
    queueRef.current = queueRef.current.then(async () => {
      try {
        const res = await fetch('/api/state', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-passcode': passRef.current },
          body,
        });
        if (res.status === 401) {
          setAuthFailed(true);
          return;
        }
        if (!res.ok) {
          setError(`Save failed: HTTP ${res.status}`);
          return;
        }
        setAuthFailed(false);
        setError(null);
      } catch (e) {
        setError(`Save failed: ${String(e)}`);
      }
    });
  }, []);

  useEffect(() => {
    passRef.current = sessionStorage.getItem(PASS_KEY) ?? window.prompt('Admin passcode:') ?? '';
    if (passRef.current) sessionStorage.setItem(PASS_KEY, passRef.current);
    setAuthFailed(!passRef.current);

    supabase
      .from('game')
      .select('state')
      .eq('id', 1)
      .single()
      .then(({ data, error }) => {
        if (error || !data) {
          setError('Could not load game state — has supabase/schema.sql been run?');
          return;
        }
        gsRef.current = data.state as GameState;
        setGs(gsRef.current);
      });
  }, []);

  // Flush a pending debounced write on unmount so the last keystrokes aren't lost.
  useEffect(
    () => () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        post();
      }
    },
    [post],
  );

  const update = useCallback(
    (fn: (g: GameState) => void, opts?: { debounce?: boolean }) => {
      if (!gsRef.current) return;
      const next = structuredClone(gsRef.current);
      fn(next);
      gsRef.current = next;
      setGs(next);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      if (opts?.debounce) {
        debounceRef.current = setTimeout(post, 500);
      } else {
        debounceRef.current = null;
        post(); // immediate post carries any still-debounced typing too (whole state)
      }
    },
    [post],
  );

  const promptPasscode = useCallback(() => {
    const pc = window.prompt('Admin passcode:') ?? '';
    passRef.current = pc;
    if (pc) sessionStorage.setItem(PASS_KEY, pc);
    else sessionStorage.removeItem(PASS_KEY);
    setAuthFailed(!pc);
    if (pc && gsRef.current) post();
  }, [post]);

  return { gs, update, error, authFailed, promptPasscode };
}
