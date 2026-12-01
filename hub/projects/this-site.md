# austng.github.io

- **ID:** `this-site`
- **Status:** `in-progress`
- **Visibility:** `public`
- **Platform:** Astro, Anti-Gravity, GitHub Pages
- **Primary link / repo:** https://github.com/AustnG/austng.github.io

## Goal

Serve as Austin's public personal site — showcasing his professional career (resume and portfolio), QR contact and lost-item pages, sport, and music.

## Current state

- Astro static rebuild is live on `main` with the monochrome Vid00/01/02 visual system, Canvas 2D motion effects, and YAML content collections.
- `content/projects.yaml` drives `/portfolio` (`visibility: public`) and generates [`../OVERVIEW.md`](../OVERVIEW.md) via `npm run hub`.
- Dual-side music showcase (`/music`, `/dj`, `/bands`) is live.

## Next steps

- [ ] Fill out the full soccer timeline in `content/sport.yaml` for `/sport`.
- [ ] Add remaining DJ playlists/video IDs (`content/dj.yaml`) and band recordings (`content/bands.yaml`).
- [ ] Generate print-ready QR SVGs and a social preview image (`og:image`, Phase 6 in `docs/SPEC.md`).

## Knowledge capture & decisions

- **Focused scope:** Standalone personal apps, play tools, and financing utilities live in their own separate projects outside this repo.
- **Single source of truth:** Project metadata lives in `content/projects.yaml` (validated by Zod in `src/content.config.ts`).
- **Frozen routes:** Never break `/`, `/lost`, `/found`, `/resume`, `/portfolio`, `/card`, or `/austin-greer.vcf`.
