// Stripe art (reference Vid01): shapes drawn only from vertical stripes. Outer columns carry the
// spectrum, inner columns stay white, and horizontal slices drift slightly out of register.
//
// Markup: <canvas data-stripes="sphere|crescent|wave|pulse|shred" data-cols="34" data-tone="full|cool|hot"></canvas>

import { fitCanvas, visibleLoop, reducedMotion, spectrum, mixHex, clamp } from './motion';

type Seg = [number, number];
type ShapeFn = (u: number, t: number) => Seg[];

// u and returned y values are in a square space from -1 to 1, centered on the canvas.
const SHAPES: Record<string, ShapeFn> = {
  sphere(u) {
    const R = 0.78;
    if (Math.abs(u) >= R) return [];
    const h = Math.sqrt(R * R - u * u);
    return [[-h, h]];
  },
  crescent(u, t) {
    const R = 0.78;
    if (Math.abs(u) >= R) return [];
    const h = Math.sqrt(R * R - u * u);
    const cx = 0.42 + Math.sin(t * 0.6) * 0.08;
    const du = u - cx;
    const R2 = 0.7;
    if (Math.abs(du) >= R2) return [[-h, h]];
    const h2 = Math.sqrt(R2 * R2 - du * du);
    const out: Seg[] = [];
    if (-h < -h2) out.push([-h, Math.min(h, -h2)]);
    if (h > h2) out.push([Math.max(-h, h2), h]);
    return out;
  },
  wave(u, t) {
    const center = Math.sin(u * 2.6 + t * 0.9) * 0.34;
    const half = 0.05 + ((u + 1) / 2) * 0.32;
    return [[center - half, center + half]];
  },
  pulse(u, t) {
    const env = Math.pow(Math.cos((u * Math.PI) / 2.1), 1.6);
    const n = Math.abs(Math.sin(u * 9.3 + t * 2.1) * 0.6 + Math.sin(u * 23.7 - t * 3.3) * 0.4);
    const h = 0.06 + env * (0.2 + n * 0.62);
    return [[-h, h]];
  },
  // Controlled overdriven waveform for Side B (Bands / Rock & Metal)
  shred(u, t) {
    const env = Math.pow(Math.max(0, Math.cos((u * Math.PI) / 2.25)), 0.75);
    const wave =
      Math.sin(u * 11.2 - t * 2.2) * 0.52 +
      Math.sin(u * 23.4 + t * 3.1) * 0.28 +
      Math.cos(u * 6.5 - t * 1.4) * 0.2;
    // Soft-edged amp clip: angular silhouette without erratic dropouts
    const clipped = clamp(Math.abs(wave) * 1.05, 0.12, 0.76);
    const h = 0.08 + env * clipped;
    const shift = Math.sin(u * 7.2 + t * 1.5) * 0.08 * env;
    return [[-h + shift, h + shift * 0.5]];
  },
  // Modular architectural blocks for Portfolio (distinct from DJ's organic wave)
  grid(u, t) {
    const col = Math.floor((u + 1) * 4.5);
    const phase = (col * 1.37) % 3;
    const pulse = Math.sin(t * 0.9 + col * 0.85) * 0.14;
    const hTop = clamp(0.42 + ((col * 19) % 5) * 0.08 + pulse, 0.24, 0.78);
    const hBot = clamp(0.36 + ((col * 13) % 4) * 0.09 - pulse * 0.7, 0.22, 0.74);
    const split = -0.06 + (phase - 1.5) * 0.14;
    return [
      [-hTop, split - 0.08],
      [split + 0.08, hBot],
    ];
  },
};

function extent(shape: string) {
  return shape === 'wave' || shape === 'pulse' || shape === 'shred' || shape === 'grid' ? 1 : 0.78;
}

export function mountStripes(canvas: HTMLCanvasElement) {
  const shapeName = canvas.dataset.stripes || 'sphere';
  const tone = canvas.dataset.tone || 'full';
  const shape = SHAPES[shapeName] || SHAPES.sphere;
  const cols = Number(canvas.dataset.cols || 34);
  const still = reducedMotion();
  const spec = spectrum();
  const white = '#ececea';
  const E = extent(shapeName);
  const t0 = performance.now();

  // Edge color: full runs coral->yellow | white | cyan->blue->violet;
  // cool uses cyan->blue->violet (techy/artistic DJ side);
  // hot uses coral->yellow (warm/edgy band side).
  function colorAt(f: number) {
    if (tone === 'cool') {
      if (f < 0.14) return mixHex(spec[4], spec[3], f / 0.14);
      if (f < 0.28) return mixHex(spec[2], white, (f - 0.14) / 0.14);
      if (f > 0.86) return mixHex(spec[3], spec[4], (f - 0.86) / 0.14);
      if (f > 0.72) return mixHex(white, spec[2], (f - 0.72) / 0.14);
      return white;
    }
    if (tone === 'hot') {
      if (f < 0.12) return mixHex(spec[0], spec[1], f / 0.12);
      if (f < 0.22) return mixHex(spec[1], white, (f - 0.12) / 0.1);
      if (f > 0.88) return mixHex(spec[1], spec[0], (f - 0.88) / 0.12);
      if (f > 0.78) return mixHex(white, spec[1], (f - 0.78) / 0.1);
      return white;
    }
    if (f < 0.1) return mixHex(spec[0], spec[1], f / 0.1);
    if (f < 0.2) return mixHex(spec[1], white, (f - 0.1) / 0.1);
    if (f > 0.9) return mixHex(spec[3], spec[4], (f - 0.9) / 0.1);
    if (f > 0.8) return mixHex(white, spec[2], (f - 0.8) / 0.1);
    return white;
  }

  function draw(now: number) {
    const { ctx, w, h } = fitCanvas(canvas);
    ctx.clearRect(0, 0, w, h);
    const t = still ? 0.6 : (now - t0) / 1000;
    const S = Math.min(w, h) * 0.5;
    const cx = w / 2;
    const cy = h / 2;
    const wide = shapeName === 'wave' || shapeName === 'pulse' || shapeName === 'shred' || shapeName === 'grid';
    const span = wide ? w / 2 / S : 1;
    const edgy = shapeName === 'shred';
    const slices = 9;
    const glitch = still ? 0 : Math.pow(Math.max(0, Math.sin(t * (edgy ? 0.85 : 0.7))), edgy ? 10 : 12);

    for (let i = 0; i < cols; i++) {
      const f = (i + 0.5) / cols;
      const u = (f * 2 - 1) * span;
      const segs = shape(u, t);
      if (!segs.length) continue;
      const x = cx + u * S;
      const edgeF = clamp((u / (E * span) + 1) / 2);
      ctx.fillStyle = colorAt(shapeName === 'sphere' || shapeName === 'crescent' ? edgeF : f);
      // Stripes are thicker toward the middle; shred bars stay slightly crisper.
      const base = (w / cols) * (edgy ? 0.35 : 0.32);
      const lw = edgy
        ? Math.max(1.5, base * (0.72 + 0.45 * Math.sqrt(Math.max(0, 1 - Math.pow(u / (E * span), 2)))))
        : Math.max(1, base * (0.55 + 0.75 * Math.sqrt(Math.max(0, 1 - Math.pow(u / (E * span), 2)))));
      for (const [y0, y1] of segs) {
        const top = cy + y0 * S;
        const bot = cy + y1 * S;
        const len = bot - top;
        const sh = len / slices;
        for (let s = 0; s < slices; s++) {
          const jitter = edgy
            ? Math.sin(t * 2.1 + s * 2.3 + i * 0.55) * 0.95 +
              glitch * Math.sin(s * 9.3 + i * 4.1 + t * 22) * 3.2
            : Math.sin(t * 1.4 + s * 1.9 + i * 0.35) * 1.2 +
              glitch * Math.sin(s * 7.1 + i * 3.3 + t * 30) * 7;
          ctx.fillRect(x - lw / 2 + jitter, top + s * sh, lw, sh + 0.5);
        }
      }
    }
  }

  if (still) {
    draw(t0);
    new ResizeObserver(() => draw(t0)).observe(canvas);
    return;
  }
  visibleLoop(canvas, (now) => { draw(now); return true; });
}

export function mountAllStripes() {
  document.querySelectorAll<HTMLCanvasElement>('canvas[data-stripes]').forEach((c) => {
    if (c.dataset.mounted) return;
    c.dataset.mounted = '1';
    mountStripes(c);
  });
}
