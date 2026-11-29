// Audio-reactive vertical stripe deck (Vid01 language):
// Draws vertical stripes with spectrum-colored outer edges that react to Web Audio frequency data
// when playing, breathe gently when idle, and stay still under prefers-reduced-motion.

import { fitCanvas, visibleLoop, reducedMotion, spectrum, token, mixHex, clamp, lerp } from './motion';

interface DeckTrack {
  title: string;
  subtitle: string;
  src: string;
  duration: string;
  tag: string;
}

function fmtTime(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function mountAudioDeck(root: HTMLElement) {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-deck-viz]');
  const audio = root.querySelector<HTMLAudioElement>('[data-deck-audio]');
  const playBtn = root.querySelector<HTMLButtonElement>('[data-deck-play]');
  const prevBtn = root.querySelector<HTMLButtonElement>('[data-deck-prev]');
  const nextBtn = root.querySelector<HTMLButtonElement>('[data-deck-next]');
  const titleEl = root.querySelector<HTMLElement>('[data-deck-title]');
  const subEl = root.querySelector<HTMLElement>('[data-deck-sub]');
  const timeEl = root.querySelector<HTMLElement>('[data-deck-time]');
  const barEl = root.querySelector<HTMLElement>('[data-deck-bar]');
  const fillEl = root.querySelector<HTMLElement>('[data-deck-fill]');
  const rows = [...root.querySelectorAll<HTMLButtonElement>('[data-deck-row]')];

  if (!canvas || !audio || !playBtn || !rows.length) return;

  const tracks: DeckTrack[] = rows.map((row) => ({
    title: row.dataset.title || 'Untitled',
    subtitle: row.dataset.subtitle || '',
    src: row.dataset.src || '',
    duration: row.dataset.duration || '0:00',
    tag: row.dataset.tag || '',
  }));

  const cols = Number(canvas.dataset.cols || 44);
  const still = reducedMotion();
  const spec = spectrum();
  const white = token('--ink', '#ececea');
  const t0 = performance.now();

  let index = 0;
  let playing = false;
  let audioCtx: AudioContext | null = null;
  let analyser: AnalyserNode | null = null;
  let freqData: Uint8Array<ArrayBuffer> | null = null;
  const levels = new Float32Array(cols);

  function colorAt(f: number) {
    if (f < 0.12) return mixHex(spec[0], spec[1], f / 0.12);
    if (f < 0.24) return mixHex(spec[1], white, (f - 0.12) / 0.12);
    if (f > 0.88) return mixHex(spec[3], spec[4], (f - 0.88) / 0.12);
    if (f > 0.76) return mixHex(white, spec[2], (f - 0.76) / 0.12);
    return white;
  }

  function ensureAudioGraph() {
    if (audioCtx || still) return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    try {
      audioCtx = new Ctx();
      const source = audioCtx.createMediaElementSource(audio!);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 128;
      analyser.smoothingTimeConstant = 0.78;
      source.connect(analyser);
      analyser.connect(audioCtx.destination);
      freqData = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
    } catch {
      analyser = null;
    }
  }

  function updateUI() {
    const t = tracks[index];
    if (titleEl) titleEl.textContent = t.title;
    if (subEl) subEl.textContent = t.subtitle;
    if (playBtn) {
      playBtn.textContent = playing ? 'Pause' : 'Play';
      playBtn.setAttribute('aria-pressed', String(playing));
    }
    rows.forEach((r, i) => {
      const active = i === index;
      r.classList.toggle('is-active', active);
      r.setAttribute('aria-current', active ? 'true' : 'false');
    });
    updateProgress();
  }

  function updateProgress() {
    const dur = Number.isFinite(audio!.duration) && audio!.duration > 0 ? audio!.duration : 0;
    const cur = audio!.currentTime || 0;
    const pct = dur > 0 ? clamp(cur / dur) * 100 : 0;
    if (fillEl) fillEl.style.width = `${pct}%`;
    if (timeEl) {
      const total = dur > 0 ? fmtTime(dur) : tracks[index].duration;
      timeEl.textContent = `${fmtTime(cur)} / ${total}`;
    }
  }

  function loadTrack(nextIdx: number, autoplay = false) {
    index = (nextIdx + tracks.length) % tracks.length;
    const nextSrc = tracks[index].src;
    if (audio!.getAttribute('src') !== nextSrc) {
      audio!.setAttribute('src', nextSrc);
      audio!.load();
    }
    if (autoplay) {
      void togglePlay(true);
    } else {
      playing = false;
      updateUI();
    }
  }

  async function togglePlay(forcePlay?: boolean) {
    const wantPlay = forcePlay ?? audio!.paused;
    if (wantPlay) {
      ensureAudioGraph();
      if (audioCtx && audioCtx.state === 'suspended') {
        await audioCtx.resume().catch(() => {});
      }
      if (!audio!.getAttribute('src')) {
        audio!.setAttribute('src', tracks[index].src);
      }
      try {
        await audio!.play();
        playing = true;
      } catch {
        playing = false;
      }
    } else {
      audio!.pause();
      playing = false;
    }
    updateUI();
  }

  playBtn.addEventListener('click', () => void togglePlay());
  prevBtn?.addEventListener('click', () => loadTrack(index - 1, playing));
  nextBtn?.addEventListener('click', () => loadTrack(index + 1, playing));

  rows.forEach((row, i) => {
    row.addEventListener('click', () => {
      if (i === index) {
        void togglePlay();
      } else {
        loadTrack(i, true);
      }
    });
  });

  barEl?.addEventListener('click', (e) => {
    const dur = audio.duration;
    if (!Number.isFinite(dur) || dur <= 0) return;
    const rect = barEl.getBoundingClientRect();
    const frac = clamp((e.clientX - rect.left) / rect.width);
    audio.currentTime = frac * dur;
    updateProgress();
  });

  audio.addEventListener('timeupdate', updateProgress);
  audio.addEventListener('loadedmetadata', updateProgress);
  audio.addEventListener('ended', () => loadTrack(index + 1, true));
  audio.addEventListener('pause', () => { playing = false; updateUI(); });
  audio.addEventListener('play', () => { playing = true; updateUI(); });

  // Allow buttons elsewhere on the page to trigger a specific track by src.
  document.addEventListener('austng:play-track', ((e: CustomEvent<{ src: string }>) => {
    const found = tracks.findIndex((t) => t.src === e.detail?.src);
    if (found >= 0) {
      loadTrack(found, true);
      root.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'nearest' });
    }
  }) as EventListener);

  function draw(now: number) {
    const { ctx, w, h } = fitCanvas(canvas!);
    ctx.clearRect(0, 0, w, h);

    const t = still ? 0.8 : (now - t0) / 1000;
    const cy = h / 2;
    const maxHalf = h * 0.44;
    const baseW = (w / cols) * 0.38;

    if (analyser && freqData && playing) {
      analyser.getByteFrequencyData(freqData);
    }

    for (let i = 0; i < cols; i++) {
      const f = (i + 0.5) / cols;
      const u = f * 2 - 1;
      const env = Math.pow(Math.cos((u * Math.PI) / 2.15), 1.25);

      let target = 0.08 + env * (0.14 + Math.abs(Math.sin(u * 5.2 + t * 1.4) * 0.22));
      if (playing && analyser && freqData) {
        // Mirror low frequencies toward center so bass hits feel balanced and symmetrical.
        const distFromCenter = Math.abs(u);
        const bin = clamp(Math.floor(distFromCenter * (freqData.length * 0.65)), 0, freqData.length - 1);
        const energy = freqData[bin] / 255;
        target = 0.07 + env * (0.14 + Math.pow(energy, 1.15) * 0.82);
      } else if (playing && !still) {
        target = 0.1 + env * (0.28 + Math.abs(Math.sin(u * 8.4 + t * 5.2)) * 0.52);
      }

      levels[i] = still ? target : lerp(levels[i] || target, target, playing ? 0.28 : 0.12);
      const half = Math.max(2, levels[i] * maxHalf);
      const x = f * w;
      const lw = Math.max(1.5, baseW * (0.65 + 0.55 * env));

      ctx.fillStyle = colorAt(f);
      ctx.fillRect(x - lw / 2, cy - half, lw, half * 2);
    }
  }

  loadTrack(0, false);

  if (still) {
    draw(t0);
    new ResizeObserver(() => draw(t0)).observe(canvas);
    return;
  }
  visibleLoop(canvas, (now) => { draw(now); return true; });
}

export function mountAllAudioDecks() {
  document.querySelectorAll<HTMLElement>('[data-audio-deck]').forEach((el) => {
    if (el.dataset.mounted) return;
    el.dataset.mounted = '1';
    mountAudioDeck(el);
  });
}
