import { createClient } from '@supabase/supabase-js';
import { projectUrl } from '@/lib/supabase';
import type { GameState } from '@/lib/game';

// Single write path for the whole app: admin posts the full game state,
// we overwrite row 1 with the service-role key (anon has no write policy).
export async function POST(request: Request) {
  const passcode = process.env.ADMIN_PASSCODE;
  if (!passcode || request.headers.get('x-passcode') !== passcode) {
    return Response.json({ error: 'invalid passcode' }, { status: 401 });
  }

  let state: GameState;
  try {
    state = await request.json();
  } catch {
    return Response.json({ error: 'invalid JSON' }, { status: 400 });
  }
  if (state?.v !== 1) {
    return Response.json({ error: 'invalid state' }, { status: 400 });
  }

  const admin = createClient(
    projectUrl(process.env.NEXT_PUBLIC_SUPABASE_URL!),
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
  const { error } = await admin
    .from('game')
    .update({ state, updated_at: new Date().toISOString() })
    .eq('id', 1);
  if (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
  return Response.json({ ok: true });
}
