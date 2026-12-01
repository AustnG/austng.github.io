// Stripe art (reference Vid01): shapes drawn only from vertical stripes. Outer columns carry the
// spectrum, inner columns stay white, and horizontal slices drift slightly out of register.
//
// Markup: <canvas data-stripes="sphere|crescent|wave|pulse|shred" data-cols="34" data-tone="full|cool|hot"></canvas>

import { fitCanvas, visibleLoop, reducedMotion, spectrum, mixHex, clamp } from './motion';

type Seg = [number, number];
type ShapeFn = (u: number, t: number) => Seg[];

// u and returned y values are in a square space from -1 to 1, centered on the canvas.
const PHI = (1 + Math.sqrt(5)) / 2;
const ICO_INV = 1 / Math.hypot(1, PHI);
const BALL_PATCHES: [number, number, number][] = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map(([x, y, z]) => [x * ICO_INV, y * ICO_INV, z * ICO_INV]);

const SHAPES: Record<string, ShapeFn> = {
  sphere(u) {
    const R = 0.78;
    if (Math.abs(u) >= R) return [];
    const h = Math.sqrt(R * R - u * u);
    return [[-h, h]];
  },
  // Striped 3D soccer ball: vertical stripes with 12 rotating pentagon patches knocked out
  ball(u, t) {
    const R = 0.84;
    if (Math.abs(u) >= R) return [];
    const h = Math.sqrt(R * R - u * u);
    const nx = u / R;
    const rotY = t * 0.42;
    const rotX = 0.26;
    const cy = Math.cos(rotY), sy = Math.sin(rotY);
    const cx = Math.cos(rotX), sx = Math.sin(rotX);

    const steps = 48;
    const out: Seg[] = [];
    let segStart: number | null = null;

    for (let k = 0; k <= steps; k++) {
      const y = -h + (2 * h * k) / steps;
      const ny = y / R;
      const r2 = nx * nx + ny * ny;
      const nz = Math.sqrt(Math.max(0, 1 - r2));

      // Rotate surface normal into ball-local space
      const y1 = ny * cx - nz * sx;
      const z1 = ny * sx + nz * cx;
      const lx = nx * cy + z1 * sy;
      const lz = -nx * sy + z1 * cy;
      const ly = y1;

      let d1 = -2;
      let d2 = -2;
      for (let p = 0; p < 12; p++) {
        const v = BALL_PATCHES[p];
        const dot = lx * v[0] + ly * v[1] + lz * v[2];
        if (dot > d1) {
          d2 = d1;
          d1 = dot;
        } else if (dot > d2) {
          d2 = dot;
        }
      }

      // True 5-sided pentagon patch knockout, keeping a crisp unbroken outer rim
      const isPatch = r2 < 0.88 && d1 - d2 > 0.23;
      const solid = !isPatch;

      if (solid && segStart === null) {
        segStart = y;
      } else if (!solid && segStart !== null) {
        if (y - segStart > 0.025) out.push([segStart, y]);
        segStart = null;
      }
    }
    if (segStart !== null && h - segStart > 0.025) out.push([segStart, h]);
    return out;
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
  // Studio audio waveform / sound wave for Music (clean mirrored vertical bars, zero wobble)
  pulse(u, t) {
    const norm = clamp(u / 1.48, -1, 1);
    const env = Math.pow(Math.max(0, Math.cos((norm * Math.PI) / 2)), 0.55);
    const carrier =
      Math.abs(Math.sin(u * 4.6 - t * 2.4)) * 0.5 +
      Math.abs(Math.sin(u * 10.2 + t * 3.1)) * 0.3 +
      Math.abs(Math.cos(u * 2.2 - t * 1.1)) * 0.2;
    const h = 0.08 + env * (0.16 + carrier * 0.68);
    return [[-h, h]];
  },
  // Controlled overdriven waveform for Side B (Bands / Rock & Metal)
  shred(u, t) {
    const env = Math.pow(Math.max(0, Math.cos((u * Math.PI) / 2.25)), 0.75);
    const wave =
      Math.sin(u * 11.2 - t * 2.2) * 0.52 +
      Math.sin(u * 23.4 + t * 3.1) * 0.28 +
      Math.cos(u * 6.5 - t * 1.4) * 0.2;
    const clipped = clamp(Math.abs(wave) * 1.05, 0.12, 0.76);
    const h = 0.08 + env * clipped;
    const shift = Math.sin(u * 7.2 + t * 1.5) * 0.08 * env;
    return [[-h + shift, h + shift * 0.5]];
  },
  // Animated striped portfolio folder: tabbed back cover, waving/lifting inner sheets, and front pocket
  grid(u, t) {
    const X = 0.88;
    if (Math.abs(u) > X) return [];
    const corner = Math.max(0, (Math.abs(u) - 0.76) / 0.12) * 0.07;

    // Back folder rim with classic top-left folder tab and beveled step-down
    let backTop = -0.5;
    if (u <= -0.18) {
      backTop = -0.7 + corner;
    } else if (u < 0.0) {
      const k = (u + 0.18) / 0.18;
      backTop = -0.7 + k * 0.2;
    } else {
      backTop = -0.5 + corner;
    }
    const out: Seg[] = [[backTop, -0.4]];

    // Animated portfolio pages gliding smoothly in a wave inside the folder pocket
    if (u > -0.7 && u < 0.7) {
      const sheetLift = Math.sin(t * 1.7 - u * 1.65) * 0.085;
      const sheetTop = -0.29 - sheetLift;
      out.push([sheetTop, -0.14]);
    }

    // Front folder cover with subtle breathing motion and minimal label cutout
    const breath = Math.sin(t * 1.7) * 0.025;
    const frontTop = -0.05 + breath + corner * 0.6;
    const frontBot = 0.68 - corner;
    if (u > -0.54 && u < 0.18) {
      out.push([frontTop, 0.2 + breath * 0.6], [0.31 + breath * 0.6, frontBot]);
    } else {
      out.push([frontTop, frontBot]);
    }
    return out;
  },
};

function extent(shape: string) {
  if (shape === 'ball') return 0.84;
  if (shape === 'grid') return 0.88;
  return shape === 'wave' || shape === 'pulse' || shape === 'shred' ? 1 : 0.78;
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
    if (f < 0.16) return mixHex(spec[0], spec[1], f / 0.16);
    if (f < 0.3) return mixHex(spec[1], white, (f - 0.16) / 0.14);
    if (f > 0.9) return mixHex(spec[3], spec[4], (f - 0.9) / 0.1);
    if (f > 0.8) return mixHex(spec[2], spec[3], (f - 0.8) / 0.1);
    if (f > 0.7) return mixHex(white, spec[2], (f - 0.7) / 0.1);
    return white;
  }

  function draw(now: number) {
    const { ctx, w, h } = fitCanvas(canvas);
    ctx.clearRect(0, 0, w, h);
    const t = still ? 0.6 : (now - t0) / 1000;
    const S = Math.min(w, h) * 0.5;
    const cx = w / 2;
    const cy = h / 2;
    const wide = shapeName === 'wave' || shapeName === 'pulse' || shapeName === 'shred';
    const round = shapeName === 'sphere' || shapeName === 'crescent' || shapeName === 'ball' || shapeName === 'grid';
    const span = wide ? w / 2 / S : 1;
    const edgy = shapeName === 'shred';
    const crisp = shapeName === 'ball' || shapeName === 'grid' || shapeName === 'pulse';
    const isBall = shapeName === 'ball';
    const isGrid = shapeName === 'grid';
    const slices = crisp ? 1 : 9;
    const glitch = still ? 0 : Math.pow(Math.max(0, Math.sin(t * (edgy ? 0.85 : 0.7))), edgy ? 10 : 12);

    for (let i = 0; i < cols; i++) {
      const f = (i + 0.5) / cols;
      const u = (f * 2 - 1) * span;
      const segs = shape(u, t);
      if (!segs.length) continue;
      const x = cx + u * S;
      const edgeF = clamp((u / (E * (wide ? span : 1)) + 1) / 2);
      ctx.fillStyle = colorAt(round ? edgeF : f);
      const base = isBall
        ? ((2 * E * S) / cols) * 0.52
        : isGrid
          ? ((2 * E * S) / cols) * 0.54
          : (w / cols) * (edgy ? 0.35 : shapeName === 'pulse' ? 0.42 : 0.32);
      const lw = isGrid
        ? Math.max(1.5, base)
        : shapeName === 'pulse'
          ? Math.max(1.5, base)
          : edgy
            ? Math.max(1.5, base * (0.72 + 0.45 * Math.sqrt(Math.max(0, 1 - Math.pow(u / (E * span), 2)))))
            : Math.max(1.2, base * (0.55 + 0.75 * Math.sqrt(Math.max(0, 1 - Math.pow(u / (E * span), 2)))));
      for (const [y0, y1] of segs) {
        const top = cy + y0 * S;
        const bot = cy + y1 * S;
        const len = bot - top;
        const sh = len / slices;
        for (let s = 0; s < slices; s++) {
          const jitter = crisp
            ? 0
            : edgy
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
