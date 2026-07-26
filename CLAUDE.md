@AGENTS.md

# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repository is

This is a **design handoff bundle** exported from Claude Design (claude.ai/design), not a working application yet. It contains HTML/CSS/JS prototypes of "FriYAY 100" — a Family Feud–style ("survey says…") office game show app for an Accenture FriYAY event (July 31, 2026). The job is to recreate the prototypes pixel-perfectly in the target stack, not to copy their internal structure.

**Target stack (per README.md):** Next.js, Supabase (realtime database), Vercel (deployment).

The Next.js app is scaffolded at the repo root (Phase 1 complete — see Implementation Result below). Commands: `npm run dev`, `rtk npm run build`, `npm run lint`. Requires Node ≥ 20.9 — this machine uses nvm-windows (`nvm use 24.14.0`).

## Bundle contents

- [project/Admin.dc.html](friyay-100-game-web-app/project/Admin.dc.html) — the **host/admin control panel** (primary design; the user had this open at handoff)
- [project/Public.dc.html](friyay-100-game-web-app/project/Public.dc.html) — the **public/projector screen** shown to the audience
- [project/support.js](friyay-100-game-web-app/project/support.js) — generated prototype runtime (dc-runtime). **Do not edit** and do not carry it into the real implementation.

Per the README: read the `.dc.html` files directly for dimensions, colors, and layout — don't render them in a browser or screenshot them unless asked.

## Prototype format (.dc.html)

Each prototype is a `<x-dc>` template with `{{ binding }}` placeholders, `<sc-if value="{{ cond }}">` conditionals, and `<sc-for list="{{ items }}" as="x">` loops, driven by a `class Component extends DCLogic` in a `<script type="text/x-dc" data-dc-script>` block. `renderVals()` returns the object whose keys fill the template bindings (values and event handlers). All styling is inline `style=""` attributes plus a small `<helmet>` style block.

## Game architecture (what the prototypes implement)

Two screens share one game state object (localStorage key `friyay100:v1`, cross-tab sync via `BroadcastChannel('friyay100')` and `storage` events). **Admin is the single writer; Public is a read-only renderer.** In the real app, Supabase realtime replaces this localStorage/BroadcastChannel mechanism — but the state shape and one-way data flow should carry over.

Game state shape (see `freshState()` in Admin.dc.html):
- `phase`: `idle` (title screen) → `teams` (team draw reveal) → `envelopes` (pick a question) → `round` (answer board) → `winner`. Admin sets the phase; Public renders it. **`teams` is an addition to the prototype** — see the post-Phase-4 entry in Implementation Result.
- `questions`: 10 questions ("envelopes"), each with up to 7 answers `{ t, p }` (text, points = survey respondent count). Content is in **Bahasa Indonesia**; two sample questions are seeded.
- `teams`: exactly 2 teams (Team A teal, Team B orange), 5 members each, filled by shuffling a 10-name participant `pool`.
- Round mechanics: revealing an answer adds its points to the `pot`; wrong answers add `strikes` (max 3, big red ✕ overlay); admin awards the whole pot to a team. `used` tracks consumed envelopes, `revealed` the shown answers.
- `strikeSeq` / `revealSeq` are monotonic counters — the Public screen diffs them against its previous state to trigger one-shot effects (strike overlay + SFX, reveal sound). Preserve this pattern for event-like effects over state sync.
- `timerEnd` / `timerDur`: countdown timer, admin-controlled, shown on Public (turns red at ≤10s, buzzer at 0).

Public.dc.html also contains the presentation-layer details to reproduce: keyframe animations (flipIn, popIn, strikeShake, confettiFall, pulseGlow, floaty), confetti on the winner screen, and placeholder WebAudio synth SFX (marked in-code as swappable for real audio files). Sound starts muted and is toggled on the Public screen.

## Design system

- Fonts (Google Fonts): **Lilita One** for display/numbers, **Barlow Semi Condensed** for body/UI.
- Palette: navy background `#0C2A46`, panel `#11375B` / dark `#0B2540`, teal `#14A39A` (Team A / accents), yellow `#FFC51A`, orange `#FF6922` (Team B), red `#E7282D` (strikes/reset), muted text `#9FB8CE`, borders `#2A5580`.
- The Public screen scales with `vw` units for projector display; the Admin screen uses fixed px.

## Implementation Plan (Next.js + Supabase + Vercel)

Approved plan for turning the handoff bundle into the real app. Keep the state shape and one-way data flow from the prototypes; only the transport changes (localStorage/BroadcastChannel → Supabase Realtime).

### Architecture decisions

- **App location:** Next.js (App Router, TypeScript) at repo root. `create-next-app` refuses non-empty dirs, so scaffold elsewhere and move files in. Keep `friyay-100-game-web-app/` untouched as the design reference.
- **Routes:** `/` = public projector screen, `/admin` = host control panel. Both are client components.
- **Database:** one table, one row — `game (id int primary key check (id = 1), state jsonb, updated_at timestamptz)`. The `state` JSONB is exactly the `freshState()` shape from Admin.dc.html (`v, phase, current, teams, pool, questions, used, revealed, strikes, pot, strikeSeq, revealSeq, timerEnd, timerDur`). No normalized tables — one game, one writer; normalize only if this ever becomes multi-game.
- **Realtime:** Public does an initial `select` then subscribes to `postgres_changes` UPDATE on the row. The `strikeSeq`/`revealSeq` monotonic-counter diff pattern carries over unchanged for one-shot effects.
- **Writes & auth (simple passcode):** Admin never writes with the anon key. All writes go through `POST /api/state` (route handler) that checks an `x-passcode` header against `ADMIN_PASSCODE` env var, then updates the row with the service-role client. Admin page prompts for the passcode once and keeps it in `sessionStorage`. RLS: anon gets SELECT only, no write policies.
- **Write cadence:** button-driven mutations (reveal, strike, award, phase, timer) write immediately. Text inputs (questions, answers, names, pool) update local state instantly and debounce the DB write ~500ms.
- **Timer:** keep `timerEnd` as epoch ms. Assumes admin/projector clocks are NTP-synced; add `updated_at`-based offset correction only if drift shows in rehearsal.
- **Styling:** pixel-perfect port of the prototypes' inline styles — inline `style` objects in JSX + one `globals.css` for body background, the keyframes, and input/button font resets. Public keeps `vw` units, Admin keeps fixed px. No Tailwind, no component library.
- **Fonts:** `next/font/google` — Lilita One (display) + Barlow Semi Condensed (body).
- **SFX:** port the prototype's WebAudio synth as-is (starts muted, toggled on Public); swappable for real audio files later.

### Implementation phases

**Phase 1 — Scaffold & Supabase setup**
- Scaffold Next.js (TS, App Router, no Tailwind, ESLint), move into repo root, `git init`. Install `@supabase/supabase-js`.
- Create Supabase project (user provides URL/keys). Write `supabase/schema.sql`: `game` table, RLS enable + anon-SELECT policy, add table to `supabase_realtime` publication, seed row 1 with the `freshState()` JSON (including the two seeded Bahasa Indonesia sample questions).
- `.env.local`: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSCODE`.
- Checkpoint: `rtk next build` passes; row visible in Supabase table editor.

**Phase 2 — Shared state layer**
- `lib/game.ts` — `GameState` type + `freshState()` ported verbatim from Admin.dc.html:186-204.
- `lib/supabase.ts` — anon browser client.
- `lib/useGameState.ts` — hook: initial fetch + realtime subscription (used by both screens).
- `app/api/state/route.ts` — POST handler: passcode check → service-role update of row 1; 401 on bad passcode.
- `lib/useAdminGame.ts` — admin hook: local `gs` copy, `update(fn)` mutator applying changes optimistically and POSTing (immediate or debounced), passcode prompt/storage.
- Checkpoint: update via API in one tab → other tab receives it via realtime.

**Phase 3 — Admin screen (`app/admin/page.tsx`)** — port Admin.dc.html one-to-one:
- Header (logo, phase pill, Open Public Page link), tab bar (LIVE CONTROL / TEAMS / QUESTIONS), RESET GAME with confirm.
- Live tab: phase buttons (Title/Envelopes/Winner), timer controls, two team panels (score ±5, AWARD POT, member line), envelope grid, live answer board (reveal/un-reveal toggling pot), strike button (max 3), back-to-envelopes.
- Teams tab: 10-name pool inputs, 🎲 Generate Random Teams (Fisher–Yates, half/half split), two team editors (name + 5 members).
- Questions tab: add/remove questions, answer rows (text + points, add/remove), USED/ready status.
- All mutation logic ports from `renderVals()` in Admin.dc.html:217-349 (opening an envelope resets revealed/strikes/pot, removing a question reindexes `used`/`current`, etc.).

**Phase 4 — Public screen (`app/page.tsx`)** — port Public.dc.html one-to-one:
- Four phases: idle (floaty title, event date/location), envelopes (5×2 colored grid, popIn stagger), round (Q header, timer chip red ≤10s, pulsing POT, strike dots, 2-column board with flipIn reveals, hidden-slot padding to 8), winner (name, score line, member chips, confetti, tie handling).
- Scorebar (round + envelopes), strike overlay (1.6s shake + popIn ✕s), 90-piece confetti.
- Effects diffing in the realtime handler: strikeSeq → overlay + strike SFX, revealSeq → reveal SFX, phase transitions → fanfare/roundStart/whoosh, timer hitting 0 → buzzer once per `timerEnd`.
- WebAudio synth SFX ported verbatim; sound toggle starts muted.

**Phase 5 — Deploy & rehearsal**
- Push to GitHub, import to Vercel, set the four env vars (service key + passcode server-side only).
- End-to-end rehearsal on two real devices using the verification checklist.
- Update this file: mark repo as a working app, add dev commands.

### Verification

1. `npm run dev`, open `/admin` and `/` in separate browsers (proves Supabase sync, not shared storage).
2. Game-flow checklist: 10 pool names → generate teams → edit a question → Envelopes → open envelope → reveal/un-reveal (pot math) → 3 strikes (overlay + SFX) → award pot → timer start/expire (red ≤10s, buzzer) → winner (confetti, correct team, tie case) → RESET GAME (keeps questions/teams, clears scores).
3. Wrong passcode → writes rejected (401), public screen unaffected.
4. `rtk next build` clean; Vercel preview repeats check 2 across two devices.

### File map

| File | Purpose |
|---|---|
| `supabase/schema.sql` | table, RLS, realtime publication, seed |
| `lib/game.ts` | GameState type + freshState() |
| `lib/supabase.ts` | anon browser client |
| `lib/useGameState.ts` | fetch + realtime subscribe hook |
| `lib/useAdminGame.ts` | admin mutator + debounce + passcode |
| `app/api/state/route.ts` | passcode-guarded write endpoint |
| `app/admin/page.tsx` | admin control panel |
| `app/page.tsx` | public projector screen |
| `app/layout.tsx`, `app/globals.css` | fonts, keyframes, base styles |

Skipped: multi-game support, auth accounts, undo history, audio asset pipeline — add only if the event format changes.

## Implementation Result

### Phase 1 — Scaffold & Supabase setup (done 2026-07-26)

- **Scaffolded** `next@16.2.12` (App Router, TypeScript, ESLint, Turbopack, no Tailwind, no src dir) at repo root via create-next-app in a temp dir, then moved in. `react@19.2.4`, `@supabase/supabase-js@2.110.8` installed (351 packages).
- **Node:** system default was v16.20.2 — too old for Next 16 (needs ≥ 20.9). Switched the nvm-windows global to **24.14.0** (`nvm use 24.14.0`). This is machine-global; switch back with `nvm use 16.20.2` if another project needs it.
- **git:** repository initialized at root; no commits yet.
- **[supabase/schema.sql](supabase/schema.sql):** idempotent script — `game` table (single row, `id = 1`, `state jsonb`, `updated_at`), RLS enabled with anon SELECT-only policy (no write policies; writes go through the service-role API route in Phase 2), table added to the `supabase_realtime` publication, row 1 seeded with the exact `freshState()` JSON including the two Bahasa Indonesia sample questions.
- **`.env.local`** created with the four empty vars (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_PASSCODE`); covered by the scaffold's `.env*` gitignore rule.
- **Checkpoint:** `rtk npm run build` passes clean (Turbopack, routes `/` and `/_not-found` — still the scaffold placeholder pages; real screens come in Phases 3–4).
- **Notes:**
  - create-next-app generated `AGENTS.md` ("Next 16 differs from training data — read `node_modules/next/dist/docs/`") and a CLAUDE.md stub that briefly overwrote this file; restored, with `@AGENTS.md` imported at the top.
  - `npm audit` reports high-severity findings in `postcss`/`sharp` — transitive deps pinned by `next@16.2.12` itself; the suggested "fix" downgrades Next to 9.x. No action; clears when Next patches upstream.

**User actions needed before the Phase 2 checkpoint:** create the Supabase project, run `supabase/schema.sql` in its SQL editor, and fill in `.env.local` (URL + anon key + service-role key from project API settings, plus a chosen `ADMIN_PASSCODE`). *(Done — Supabase project is live and seeded.)*

### Phase 2 — Shared state layer (done 2026-07-26)

- **[lib/game.ts](lib/game.ts):** `GameState`/`Question`/`Team`/`Phase` types + `freshState()` ported verbatim from the prototype.
- **[lib/supabase.ts](lib/supabase.ts):** anon browser client, plus `projectUrl()` which strips an accidentally pasted `/rest/v1/` suffix off `NEXT_PUBLIC_SUPABASE_URL` (the user-filled `.env.local` had exactly that; the env value is also fixed).
- **[lib/useGameState.ts](lib/useGameState.ts):** read-only hook — initial `select` of row 1 + `postgres_changes` UPDATE subscription. Takes an optional `onChange(next, prev)` callback so the Public screen can diff `strikeSeq`/`revealSeq`/`phase` for one-shot effects. Known ceiling (commented in-code): the postgres_changes binding activates ~1s after `SUBSCRIBED`; a write in that gap is dropped but the next full-state write self-heals.
- **[app/api/state/route.ts](app/api/state/route.ts):** POST-only route handler — 401 unless `x-passcode` matches `ADMIN_PASSCODE` (fails closed if the env var is unset), 400 on non-JSON or `state.v !== 1`, then overwrites row 1 with the service-role client.
- **[lib/useAdminGame.ts](lib/useAdminGame.ts):** admin writer hook — passcode via `window.prompt` cached in `sessionStorage` (`friyay100:passcode`), initial fetch, `update(fn, {debounce})` mutator (optimistic local apply via `structuredClone`, immediate POST for buttons / 500ms debounced for typing, unmount flush), posts serialized through a promise queue so a slow request can't overwrite a newer write, `authFailed` + `promptPasscode()` for 401 recovery, `error` for load/save failures.
- **Checkpoint (live, against the real project + dev server):** all passed — anon read of seeded row; anon direct write blocked by RLS (0 rows); realtime subscribe with postgres_changes confirmation; wrong passcode → 401; valid passcode → 200; API write received as realtime UPDATE by the anon subscriber. `rtk npm run build` clean (`/api/state` shows as dynamic route).
- **Notes:** during checkpoint the first run "missed" the realtime event — root cause was the test writing during the postgres_changes activation gap, not an app bug; the check now waits for the `system` "Subscribed to PostgreSQL" confirmation. Temp check scripts were deleted after passing.

### Phase 3 — Admin screen (done 2026-07-26)

- **[app/layout.tsx](app/layout.tsx) + [app/globals.css](app/globals.css):** fonts via `next/font/google` — Lilita One (weight 400) and Barlow Semi Condensed (400/500/600/700), both non-variable so weights are explicit — exposed as `--font-lilita` / `--font-barlow`. Globals hold the reset, navy body background, Barlow on `input/button/textarea`, admin link colors, and a `.display` class for the Lilita face (used instead of repeating `fontFamily` in ~20 inline styles). Scaffold placeholder CSS removed. Keyframes come in Phase 4 with the Public screen.
- **[app/admin/page.tsx](app/admin/page.tsx):** all three tabs ported from the prototype with its inline styles kept literal (exact hex/px values, so the port can be diffed against `Admin.dc.html` by eye). Local `tab` state, a 300ms `now` ticker for the timer readout, and all mutations going through `update()` from `useAdminGame` — immediate for buttons, `{ debounce: true }` for every text input.
  - Live: phase buttons, timer controls, team panels (±5, AWARD POT), envelope grid, answer reveal board, strike button, back-to-envelopes.
  - Teams: participant pool, Fisher–Yates shuffle with half/half split, team name + member editors.
  - Questions: add/remove questions and answers, USED/ready status, points inputs.
- **[app/admin/layout.tsx](app/admin/layout.tsx):** sets the tab title to "FriYAY 100 — Admin" (metadata can't be exported from a client component, and the host runs both screens side by side).
- **Save-failure banner:** the prototype had no notion of a failed write. Added a red bar when `authFailed`/`error` is set, with an "Enter passcode" button — a silent failed save during a live show would be invisible otherwise.
- **Deviation from prototype (deliberate, commented in-code):** the timer duration input clamped to `>= 5` on *every keystroke*, so typing "45" became "5". Now clamps on blur, with `startTimer` re-clamping as a backstop.
- **Checkpoint:** `rtk npm run build` and `npm run lint` clean; smoke check confirmed `/admin` 200s, SSR renders without crashing, font variable classes + `--font-*`/`.display` reach the CSS, and all three tabs compile into the client bundle. **Interactive click-through is unverified** — no browser automation in this environment; verify by hand or during the Phase 5 rehearsal.
- **Also fixed:** `friyay-100-game-web-app/**` added to [eslint.config.mjs](eslint.config.mjs) ignores (the generated prototype runtime is not app code and must not be edited), and a ref-assignment-during-render lint error in `useGameState` from Phase 2 moved into an effect.

### Phase 4 — Public screen (done 2026-07-26)

- **[app/page.tsx](app/page.tsx):** all four phases ported from `Public.dc.html` with `vw` units intact — idle (floaty title, event date/location), envelopes (5-wide grid, per-index colors, popIn stagger, flap triangle), round (Q badge, timer chip that turns red at ≤10s, pulsing POT, strike dots, 2-column `grid-auto-flow: column` board padded to 8 slots with hidden placeholders, flipIn on reveal), winner (name, score line, member chips, tie handling). Plus the scorebar (round + envelopes), the 1.6s strike overlay, and 90-piece confetti (memoized so re-renders don't restart the fall).
- **[app/globals.css](app/globals.css):** the six keyframes (flipIn, popIn, strikeShake, confettiFall, pulseGlow, floaty) and a `body:has(.public-screen)` rule giving the projector `overflow: hidden` without stopping the admin page from scrolling.
- **[lib/sfx.ts](lib/sfx.ts):** WebAudio synth SFX in their own module — the prototype flags this as the swap point for real audio files, so the seam is explicit. Module-level `enabled` flag (starts muted; enabling also resumes the AudioContext, which browsers require after a user gesture) and a `try/catch` so audio can never break the show.
- **Effects:** `useGameState`'s `onChange(next, prev)` diffs `strikeSeq` → overlay + strike SFX, `revealSeq` → reveal SFX, and phase transitions → fanfare/roundStart/whoosh. The buzzer fires once per timer run, keyed on `timerEnd`.
- **SSR:** `phase` falls back to `idle` before the first fetch resolves, so the projector server-renders the title screen instead of flashing blank.
- **Cleanup:** deleted the create-next-app placeholder (`app/page.module.css` and the five unused SVGs in `public/`).
- **Checkpoint:** `npm run lint` and `rtk npm run build` clean. Smoke check confirmed `/` 200s with the idle screen server-rendered, all six keyframes and the scoped overflow rule reach the emitted CSS, and every phase + the SFX compile into the client bundle. Separately verified the **one-shot counter contract end-to-end**: subscribed as the public screen does, posted a strike then a reveal through `/api/state`, and confirmed both arrived as realtime UPDATEs that the diffing rules would fire on (pot value included); original game state restored afterwards.
- **Still unverified:** visual fidelity and interaction — no browser automation in this environment. Animations, `vw` scaling on a real projector, and audio need eyes on them during the Phase 5 rehearsal.

### Team draw reveal — added on request (2026-07-26)

Not in the prototype. The team draw previously only surfaced as truncated one-line member lists in the round/envelopes scorebar, so the audience never saw the split happen.

- **New `teams` phase** added to the `Phase` union in [lib/game.ts](lib/game.ts). Existing saved states are unaffected — nothing else reads the phase exhaustively.
- **[app/page.tsx](app/page.tsx):** a "MEET THE TEAMS!" reveal — two panels in the team colours (teal / orange), each with the team name in the display face and member names as chips that pop in one after another so the draw reads as an event rather than a static list. Built from existing design-system idioms (winner-screen chips, envelope stagger, scorebar panel) rather than new styling. Fires the `roundStart` flourish on entry.
- **[app/admin/page.tsx](app/admin/page.tsx):** 🎲 Generate Random Teams now also sets `phase = 'teams'`, so the projector shows the result the moment it's drawn. A 👥 **Show Teams** button in the PUBLIC SCREEN row (teal outline, matching the existing secondary-button style) re-shows it any time — useful if the host draws early during setup, since Title Screen takes the room back.
- **Checkpoint:** lint and build clean; verified live that posting a draw through `/api/state` switches the subscribed projector to the `teams` phase with all 10 member names, and that the reveal-sound rule fires on the transition. Game state restored afterwards. Visual appearance still needs eyes on it — same browser-automation gap as Phases 3–4.

### Custom MP3 audio with synth fallback — added on request (2026-07-26)

The prototype's synthesized tones were always marked as placeholders. [lib/sfx.ts](lib/sfx.ts) now prefers real MP3s and degrades per sound rather than all-or-nothing.

- **Drop-in files:** `public/sfx/{reveal,strike,time-up,round-start,whoosh,fanfare,music}.mp3`, documented in [public/sfx/README.md](public/sfx/README.md). No code change needed to adopt them.
- **Fallback is per file, not global:** each clip is probed on load (`canplaythrough` = use it, `error` = missing/undecodable) and `sfx()` falls back to the original synth tone for any clip that isn't ready. A failed `play()` also falls back. Partial sets work, so files can be added one at a time. Missing files log a `[sfx]` console line during setup.
- **`music.mp3`** loops at 25% volume the whole time sound is on, started/stopped inside the existing toggle. It has **no fallback** — absent means silence, since a synthesized background bed would be worse than none.
- **Overlap:** effects are cloned per trigger so rapid reveals stack instead of cutting each other off.
- **Operational note:** the host must click the 🔇 button on the projector once during setup. That click is both the browser-required user gesture and what loads the files — clicking it mid-show would work but stalls the first sound on a network fetch.
- **Checkpoint:** lint and build clean; verified `public/sfx/` is served, that all seven filenames currently 404 (so the fallback path is what's live today), and that both the MP3 paths and the synth code ship in the client bundle. Actual playback is unverified — no browser here, so audio needs a listen during rehearsal.

**Next: Phase 5 — deploy to Vercel and rehearse** on two devices.

<!-- rtk-instructions v2 -->
# RTK (Rust Token Killer) - Token-Optimized Commands

## Golden Rule

**Always prefix commands with `rtk`**. If RTK has a dedicated filter, it uses it. If not, it passes through unchanged. This means RTK is always safe to use.

**Important**: Even in command chains with `&&`, use `rtk`:
```bash
# ❌ Wrong
git add . && git commit -m "msg" && git push

# ✅ Correct
rtk git add . && rtk git commit -m "msg" && rtk git push
```

## RTK Commands by Workflow

### Build & Compile (80-90% savings)
```bash
rtk cargo build         # Cargo build output
rtk cargo check         # Cargo check output
rtk cargo clippy        # Clippy warnings grouped by file (80%)
rtk tsc                 # TypeScript errors grouped by file/code (83%)
rtk lint                # ESLint/Biome violations grouped (84%)
rtk prettier --check    # Files needing format only (70%)
rtk next build          # Next.js build with route metrics (87%)
```

### Test (60-99% savings)
```bash
rtk cargo test          # Cargo test failures only (90%)
rtk go test             # Go test failures only (90%)
rtk jest                # Jest failures only (99.5%)
rtk vitest              # Vitest failures only (99.5%)
rtk playwright test     # Playwright failures only (94%)
rtk pytest              # Python test failures only (90%)
rtk rake test           # Ruby test failures only (90%)
rtk rspec               # RSpec test failures only (60%)
rtk test <cmd>          # Generic test wrapper - failures only
```

### Git (59-80% savings)
```bash
rtk git status          # Compact status
rtk git log             # Compact log (works with all git flags)
rtk git diff            # Compact diff (80%)
rtk git show            # Compact show (80%)
rtk git add             # Ultra-compact confirmations (59%)
rtk git commit          # Ultra-compact confirmations (59%)
rtk git push            # Ultra-compact confirmations
rtk git pull            # Ultra-compact confirmations
rtk git branch          # Compact branch list
rtk git fetch           # Compact fetch
rtk git stash           # Compact stash
rtk git worktree        # Compact worktree
```

Note: Git passthrough works for ALL subcommands, even those not explicitly listed.

### GitHub (26-87% savings)
```bash
rtk gh pr view <num>    # Compact PR view (87%)
rtk gh pr checks        # Compact PR checks (79%)
rtk gh run list         # Compact workflow runs (82%)
rtk gh issue list       # Compact issue list (80%)
rtk gh api              # Compact API responses (26%)
```

### JavaScript/TypeScript Tooling (70-90% savings)
```bash
rtk pnpm list           # Compact dependency tree (70%)
rtk pnpm outdated       # Compact outdated packages (80%)
rtk pnpm install        # Compact install output (90%)
rtk npm run <script>    # Compact npm script output
rtk npx <cmd>           # Compact npx command output
rtk prisma              # Prisma without ASCII art (88%)
```

### Files & Search (60-75% savings)
```bash
rtk ls <path>           # Tree format, compact (65%)
rtk read <file>         # Code reading with filtering (60%)
rtk grep <pattern>      # Search grouped by file (75%). Format flags (-c, -l, -L, -o, -Z) run raw.
rtk find <pattern>      # Find grouped by directory (70%)
```

### Analysis & Debug (70-90% savings)
```bash
rtk err <cmd>           # Filter errors only from any command
rtk log <file>          # Deduplicated logs with counts
rtk json <file>         # JSON structure without values
rtk deps                # Dependency overview
rtk env                 # Environment variables compact
rtk summary <cmd>       # Smart summary of command output
rtk diff                # Ultra-compact diffs
```

### Infrastructure (85% savings)
```bash
rtk docker ps           # Compact container list
rtk docker images       # Compact image list
rtk docker logs <c>     # Deduplicated logs
rtk kubectl get         # Compact resource list
rtk kubectl logs        # Deduplicated pod logs
```

### Network (65-70% savings)
```bash
rtk curl <url>          # Compact HTTP responses (70%)
rtk wget <url>          # Compact download output (65%)
```

### Meta Commands
```bash
rtk gain                # View token savings statistics
rtk gain --history      # View command history with savings
rtk discover            # Analyze Claude Code sessions for missed RTK usage
rtk proxy <cmd>         # Run command without filtering (for debugging)
rtk init                # Add RTK instructions to CLAUDE.md
rtk init --global       # Add RTK to ~/.claude/CLAUDE.md
```

## Token Savings Overview

| Category | Commands | Typical Savings |
|----------|----------|-----------------|
| Tests | vitest, playwright, cargo test | 90-99% |
| Build | next, tsc, lint, prettier | 70-87% |
| Git | status, log, diff, add, commit | 59-80% |
| GitHub | gh pr, gh run, gh issue | 26-87% |
| Package Managers | pnpm, npm, npx | 70-90% |
| Files | ls, read, grep, find | 60-75% |
| Infrastructure | docker, kubectl | 85% |
| Network | curl, wget | 65-70% |

Overall average: **60-90% token reduction** on common development operations.
<!-- /rtk-instructions -->
