# Sound files

Drop MP3s here with these exact names. Any file you leave out falls back to the
built-in synthesized tone, so partial sets are fine — you can add them one at a time.

**Effects** (short one-shot stings):

| File | Plays when |
|---|---|
| `reveal.mp3` | an answer is revealed on the board |
| `strike.mp3` | the host presses STRIKE |
| `time-up.mp3` | the countdown hits zero |
| `round-start.mp3` | a round opens, and on the team draw reveal |
| `whoosh.mp3` | the envelope screen appears |

**Music** (looping beds, one at a time — the phase picks the track, and switching stops the other):

| File | Loops during |
|---|---|
| `music.mp3` | title / team draw / envelope screens |
| `game.mp3` | a question is in play (the answer board) |
| `fanfare.mp3` | the winner screen |

Notes:

- **`music.mp3` and `game.mp3` have no fallback** — leave one out and that phase
  simply has no background music. They play at 20% volume so the effects cut
  through; loop points should be seamless or the room will hear the seam.
- **`fanfare.mp3`** loops on the winner screen at 30% volume; if it's missing, a
  short synthesized fanfare plays once instead.
- Keep effects short (under a second for the stings) and pre-mix their levels —
  they play at full volume.
- MP3 is the safest format across browsers. A few MB total is fine; Vercel serves
  this folder from its CDN.
- **The host must click the 🔇 button on the projector screen once** before any
  audio plays — browsers block sound until someone interacts with the page.
  That click is also what loads these files, so do it during setup, not mid-show.
