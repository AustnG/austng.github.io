# DJ Sets & Live Recordings

- **ID:** `dj-sets`
- **Status:** `in-progress`
- **Visibility:** `internal` *(tracks the build; public showcase lives at `/dj`)*
- **Platform:** Astro, YouTube, SoundCloud
- **Primary files:** `src/pages/dj.astro`, `content/dj.yaml`, `content/music-rig.yaml`, `src/components/EmbedFacade.astro`

## Goal

Give Side A (Digital & DJ) its own fast, shareable page at `/dj` featuring live/filmed DJ sets with clickable timestamp cue sheets, SoundCloud mixes (`soundcloud.com/austng`), YouTube Music crate playlists, original digital cuts, and the booth rig.

## Current state

- `/dj` page is built on the `music-showcase` branch with:
  - Record-crate filter bar (format + genre pills with live counts).
  - Click-to-load `EmbedFacade` (`youtube-nocookie.com` for playlists & filmed sets, SoundCloud widget for `soundcloud.com/austng`).
  - Clickable cue sheets (seeded with *The Alcove — Funk & Disco Set* tracklist and *SoundCloud / DJ Auzey* highlights).
  - Live `AudioDeck` for `site-theme.mp3` and booth/production rig from `Gear List`.

## Next steps

- [ ] Paste the rest of Austin's YouTube Music set-archive playlist URLs into `content/dj.yaml` (using the `ytm-crate` template at the bottom of the file).
- [ ] Add `youtubeId` values for any filmed live sets so clicking cue-sheet timestamps jumps straight to each drop.
- [ ] Review live event dates and titles (`Enter the Taytrix II`, `Lost Packets`, `Pride`, `The Alcove`, `Enter the Taytrix`).

## Knowledge capture & decisions

- Using `youtube-nocookie.com` inside click-to-load facades honors `AGENTS.md` rule 9 (no third-party cookies on initial load) and keeps `/dj` fast on mobile.
- Adding new YouTube Music crates or filmed sets requires editing only `content/dj.yaml`.
