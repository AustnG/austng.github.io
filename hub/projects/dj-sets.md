# DJ Sets & Live Recordings

- **ID:** `dj-sets`
- **Status:** `in-progress`
- **Visibility:** `internal` *(tracks the build; public showcase lives at `/dj`)*
- **Platform:** Astro, YouTube, SoundCloud
- **Primary files:** `src/pages/dj.astro`, `content/dj.yaml`, `content/music-rig.yaml`, `src/components/EmbedFacade.astro`

## Goal

Give Side A (Digital & DJ) its own fast, shareable page at `/dj` featuring YouTube Music set playlists with playlist cover artwork, SoundCloud mixes (`soundcloud.com/austng`), live sets and shows, original digital cuts, DJ timeline, and booth rig.

## Current state

- `/dj` page is built on the `music-showcase` branch with:
  - Clean artwork-led YouTube Music playlist grid (playlist cover art, date, set name, optional description, and click-to-load player — no category or genre filter pills).
  - Real playlist cover artwork pulled from `music.youtube.com` `og:image` (including custom Donna's flyers and 4-tile playlist covers) saved locally in `public/images/dj/` so signed URLs never expire.
  - Click-to-load `EmbedFacade` (`youtube-nocookie.com` for playlists & filmed sets, SoundCloud widget for `soundcloud.com/austng`).
  - Clickable cue sheets (seeded with *The Alcove — Funk & Disco Set* tracklist and *SoundCloud / DJ Auzey* highlights).
  - Live `AudioDeck` for `site-theme.mp3`, DJ timeline (`2010 – 2026`), and booth/production rig from `Gear List`.

## Next steps

- [ ] Paste the rest of Austin's YouTube Music set-archive playlist URLs into `content/dj.yaml` (and download each playlist's cover art into `public/images/dj/`).
- [ ] Add `youtubeId` values for any filmed live sets so clicking cue-sheet timestamps jumps straight to each drop.
- [ ] Review live event dates and titles (`Enter the Taytrix II`, `Lost Packets`, `Pride`, `The Alcove`, `Enter the Taytrix`).

## Knowledge capture & decisions

- **No filter pills (2026-11-30):** Keep `/dj` uncluttered — each playlist card shows artwork, date, set name, optional description, and a link/player.
- **Local playlist covers:** Downloading `og:image` from `music.youtube.com/playlist?list=...` to `public/images/dj/*.jpg` captures custom playlist flyers rather than first-track thumbnails and avoids expiring Google CDN URLs.
- Using `youtube-nocookie.com` inside click-to-load facades honors `AGENTS.md` rule 9 (no third-party cookies on initial load) and keeps `/dj` fast on mobile.
