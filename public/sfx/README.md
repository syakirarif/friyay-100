# Sound files

Drop MP3s here with these exact names. Any file you leave out falls back to the
built-in synthesized tone, so partial sets are fine — you can add them one at a time.

| File | Plays when |
|---|---|
| `reveal.mp3` | an answer is revealed on the board |
| `strike.mp3` | the host presses STRIKE |
| `time-up.mp3` | the countdown hits zero |
| `round-start.mp3` | a round opens, and on the team draw reveal |
| `whoosh.mp3` | the envelope screen appears |
| `fanfare.mp3` | the winner screen appears |
| `music.mp3` | loops in the background the whole time sound is on |

Notes:

- **`music.mp3` has no fallback** — leave it out and there's simply no background
  music. It plays at 25% volume so the effects cut through; loop point should be
  seamless or the room will hear the seam.
- Keep effects short (under a second for the stings) and pre-mix their levels —
  they play at full volume.
- MP3 is the safest format across browsers. A few MB total is fine; Vercel serves
  this folder from its CDN.
- **The host must click the 🔇 button on the projector screen once** before any
  audio plays — browsers block sound until someone interacts with the page.
  That click is also what loads these files, so do it during setup, not mid-show.
