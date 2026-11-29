// Interactive behaviors for /music, /dj, and /bands:
// 1. Click-to-load embed facades (privacy-friendly youtube-nocookie / SoundCloud / generic iframe).
// 2. Clickable cue-sheet timestamps that seek YouTube embeds to exact seconds.
// 3. Record-crate filter bar on /dj (by format and genre tag).
// 4. Side A / Side B interactive preview toggle on /music.
// 5. External "Play in deck" buttons on /bands.

function parseCueSeconds(raw: string): number | null {
  const parts = raw.trim().split(':').map(Number);
  if (parts.length < 2 || parts.some((n) => !Number.isFinite(n))) return null;
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

function buildEmbedUrl(facade: HTMLElement, startSeconds?: number): string {
  const kind = facade.dataset.embedKind;
  if (kind === 'youtube' && facade.dataset.youtubeId) {
    const start = startSeconds && startSeconds > 0 ? `&start=${Math.floor(startSeconds)}` : '';
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(facade.dataset.youtubeId)}?autoplay=1&rel=0${start}`;
  }
  if (kind === 'youtube-playlist' && facade.dataset.playlistId) {
    return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(facade.dataset.playlistId)}&autoplay=1`;
  }
  if (kind === 'soundcloud' && facade.dataset.soundcloudUrl) {
    const target = encodeURIComponent(facade.dataset.soundcloudUrl);
    return `https://w.soundcloud.com/player/?url=${target}&color=%238eeee6&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false`;
  }
  return facade.dataset.embedUrl || '';
}

function activateFacade(facade: HTMLElement, startSeconds?: number) {
  const slot = facade.querySelector<HTMLElement>('[data-embed-slot]');
  const trigger = facade.querySelector<HTMLElement>('[data-embed-trigger]');
  if (!slot) return;
  const src = buildEmbedUrl(facade, startSeconds);
  if (!src) return;

  const title = facade.dataset.embedTitle || 'Embedded player';
  const kind = facade.dataset.embedKind;
  const iframe = document.createElement('iframe');
  iframe.src = src;
  iframe.title = title;
  iframe.loading = 'lazy';
  iframe.allow = 'autoplay; encrypted-media; picture-in-picture; clipboard-write';
  iframe.allowFullscreen = true;
  iframe.className = kind === 'soundcloud' ? 'embed-frame embed-frame--sc' : 'embed-frame';

  slot.innerHTML = '';
  slot.appendChild(iframe);
  slot.hidden = false;
  if (trigger) trigger.hidden = true;
  facade.classList.add('is-loaded');
}

export function mountMusicUi() {
  // 1. Embed facades
  document.querySelectorAll<HTMLElement>('[data-embed-facade]').forEach((facade) => {
    if (facade.dataset.mounted) return;
    facade.dataset.mounted = '1';
    const btn = facade.querySelector<HTMLButtonElement>('[data-embed-btn]');
    btn?.addEventListener('click', () => activateFacade(facade));
  });

  // 2. Clickable cue timestamps
  document.querySelectorAll<HTMLButtonElement>('[data-cue-btn]').forEach((btn) => {
    if (btn.dataset.mounted) return;
    btn.dataset.mounted = '1';
    btn.addEventListener('click', () => {
      const card = btn.closest<HTMLElement>('[data-set-card]');
      if (!card) return;
      card.querySelectorAll('[data-cue-btn]').forEach((b) => b.classList.remove('is-active'));
      btn.classList.add('is-active');

      const facade = card.querySelector<HTMLElement>('[data-embed-facade][data-embed-kind="youtube"]');
      const secs = parseCueSeconds(btn.dataset.cueTime || '');
      if (facade && secs !== null) {
        activateFacade(facade, secs);
      }
    });
  });

  // 3. Record-crate filter bar on /dj
  const filterRoot = document.querySelector<HTMLElement>('[data-crate-filters]');
  if (filterRoot && !filterRoot.dataset.mounted) {
    filterRoot.dataset.mounted = '1';
    const cards = [...document.querySelectorAll<HTMLElement>('[data-crate-item]')];
    const countEl = document.querySelector<HTMLElement>('[data-crate-count]');
    let activeKind = 'all';
    let activeGenre = 'all';

    const apply = () => {
      let shown = 0;
      cards.forEach((c) => {
        const kindOk = activeKind === 'all' || c.dataset.kind === activeKind;
        const genres = (c.dataset.genres || '').toLowerCase().split('|').filter(Boolean);
        const genreOk = activeGenre === 'all' || genres.includes(activeGenre);
        const match = kindOk && genreOk;
        c.hidden = !match;
        if (match) shown++;
      });
      if (countEl) {
        countEl.textContent = `Showing ${String(shown).padStart(2, '0')} / ${String(cards.length).padStart(2, '0')}`;
      }
    };

    filterRoot.querySelectorAll<HTMLButtonElement>('[data-filter-kind]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeKind = btn.dataset.filterKind || 'all';
        filterRoot.querySelectorAll('[data-filter-kind]').forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        apply();
      });
    });

    filterRoot.querySelectorAll<HTMLButtonElement>('[data-filter-genre]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = (btn.dataset.filterGenre || 'all').toLowerCase();
        activeGenre = activeGenre === g && g !== 'all' ? 'all' : g;
        filterRoot.querySelectorAll<HTMLButtonElement>('[data-filter-genre]').forEach((b) => {
          const bg = (b.dataset.filterGenre || 'all').toLowerCase();
          const on = bg === activeGenre;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        apply();
      });
    });

    apply();
  }

  // 4. Side A / Side B switcher on /music
  const sideSwitch = document.querySelector<HTMLElement>('[data-side-switcher]');
  if (sideSwitch && !sideSwitch.dataset.mounted) {
    sideSwitch.dataset.mounted = '1';
    const buttons = [...sideSwitch.querySelectorAll<HTMLButtonElement>('[data-side-btn]')];
    const panels = [...sideSwitch.querySelectorAll<HTMLElement>('[data-side-panel]')];

    buttons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const target = btn.dataset.sideBtn;
        buttons.forEach((b) => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-pressed', String(on));
        });
        panels.forEach((p) => {
          p.hidden = p.dataset.sidePanel !== target;
        });
      });
    });
  }

  // 5. External "Play in deck" links on /bands or /dj
  document.querySelectorAll<HTMLButtonElement>('[data-play-src]').forEach((btn) => {
    if (btn.dataset.mounted) return;
    btn.dataset.mounted = '1';
    btn.addEventListener('click', () => {
      const src = btn.dataset.playSrc;
      if (!src) return;
      document.dispatchEvent(new CustomEvent('austng:play-track', { detail: { src } }));
    });
  });
}
