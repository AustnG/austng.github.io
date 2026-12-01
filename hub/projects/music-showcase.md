# Music & Bands Showcase

- **ID:** `music-showcase`
- **Status:** `in-progress`
- **Visibility:** `internal` *(tracks the build; public showcase lives at `/music` and `/bands`)*
- **Platform:** Astro
- **Primary files:** `src/pages/music.astro`, `src/pages/bands.astro`, `content/bands.yaml`, `content/music-rig.yaml`, `public/audio/`

## Goal

Showcase Austin's music across two clean sides: a minimal `/music` landing page with two doors (`Side A / Digital & DJ` and `Side B / Bands & Rock`), and `/bands` as the rock, punk, and metal archive (Muddy Buddy, Labor Day, Shit Show, Rat Jaw, playable demos, band timeline, and rig rundown).

## Current state

- Simplified two-door `/music` landing page and dedicated `/bands` page are built on the `music-showcase` branch.
- `content/bands.yaml` is populated from Google Drive `[04] Hobbies & Projects / [03] Music & Bands / [02] Bands` (`Muddy Buddy`, `Labor Day`, `Shit Show`, `Rat Jaw`, plus `Solo Rock & Metal Demos`).
- 4 playable rock/metal MP3 demos (`head-banger.mp3`, `the-ranger.mp3`, `driving.mp3`, `doomer.mp3`) are wired into the Web Audio spectrum-stripe `AudioDeck`.
- Band timeline (`2014 – present`) and `content/music-rig.yaml` guitar, bass, amp, and drum rig rundown (without serial numbers) live on `/bands`.

## Next steps

- [ ] Review band blurbs, roles, and track notes in `content/bands.yaml`.
- [ ] Add Bandcamp, Spotify, or YouTube links to any band releases that are hosted online.
- [ ] Decide if any additional demo cuts (e.g., *Austin's Song* or *Mud Beach*) should be compressed and added to `public/audio/`.

## Knowledge capture & decisions

- **Option A chosen (2026-11-29), simplified (2026-11-30):** `/music` stays a clean two-door selector so visitors aren't overwhelmed on arrival; all playlists, recordings, shows, videos, timelines, and rigs live under `/dj` and `/bands`.
- **Audio hosting:** Short demos live in `public/audio/` for zero-CORS Web Audio visualization; full-length releases and videos stay on Bandcamp/Spotify/YouTube via click-to-load `EmbedFacade`.
