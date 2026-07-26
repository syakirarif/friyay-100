import { createClient } from '@supabase/supabase-js';

// Tolerate a pasted REST endpoint (…/rest/v1/) — supabase-js needs the bare project URL.
export const projectUrl = (url: string) => url.replace(/\/rest\/v1\/?$/, '');

// Anon client: read-only under RLS. All writes go through /api/state.
export const supabase = createClient(
  projectUrl(process.env.NEXT_PUBLIC_SUPABASE_URL!),
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);
