-- FriYAY 100 — Supabase schema. Idempotent; paste into the Supabase SQL editor and run.
-- One game, one row: state jsonb mirrors freshState() from the design prototype.

create table if not exists public.game (
  id int primary key check (id = 1),
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.game enable row level security;

-- Public/projector screen reads with the anon key. All writes go through the
-- passcode-guarded API route using the service-role key (bypasses RLS), so
-- there are deliberately no insert/update/delete policies.
drop policy if exists "anon read" on public.game;
create policy "anon read" on public.game for select using (true);

-- Broadcast row updates to realtime subscribers.
do $$ begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'game'
  ) then
    alter publication supabase_realtime add table public.game;
  end if;
end $$;

-- Seed row 1 with fresh game state (2 sample questions + 8 empty envelopes).
insert into public.game (id, state) values (1, '{
  "v": 1,
  "phase": "idle",
  "current": null,
  "teams": [
    { "name": "Team A", "members": ["", "", "", "", ""], "score": 0 },
    { "name": "Team B", "members": ["", "", "", "", ""], "score": 0 }
  ],
  "pool": ["", "", "", "", "", "", "", "", "", ""],
  "questions": [
    { "q": "Sebutkan alasan karyawan datang terlambat ke kantor", "answers": [
      { "t": "Macet", "p": 35 }, { "t": "Bangun kesiangan", "p": 25 }, { "t": "Hujan deras", "p": 15 },
      { "t": "Ban bocor", "p": 10 }, { "t": "Antre ojek online", "p": 8 }, { "t": "Lupa bawa kartu akses", "p": 5 },
      { "t": "Ketiduran di bus", "p": 2 } ] },
    { "q": "Sebutkan makanan yang paling sering dipesan saat lembur", "answers": [
      { "t": "Nasi goreng", "p": 30 }, { "t": "Mie instan", "p": 25 }, { "t": "Ayam geprek", "p": 18 },
      { "t": "Bakso", "p": 12 }, { "t": "Martabak", "p": 8 }, { "t": "Kopi & roti", "p": 5 },
      { "t": "Seblak", "p": 2 } ] },
    { "q": "", "answers": [ { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 } ] },
    { "q": "", "answers": [ { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 } ] },
    { "q": "", "answers": [ { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 } ] },
    { "q": "", "answers": [ { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 } ] },
    { "q": "", "answers": [ { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 } ] },
    { "q": "", "answers": [ { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 } ] },
    { "q": "", "answers": [ { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 } ] },
    { "q": "", "answers": [ { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 }, { "t": "", "p": 0 } ] }
  ],
  "used": [],
  "revealed": [],
  "strikes": 0,
  "pot": 0,
  "strikeSeq": 0,
  "revealSeq": 0,
  "timerEnd": null,
  "timerDur": 60
}'::jsonb)
on conflict (id) do nothing;
