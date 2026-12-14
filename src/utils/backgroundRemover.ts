export type RemoveBgMode = 'edge-flood' | 'global-color';

export interface RemoveBgOptions {
  tolerance: number; // 10 - 95 (perceptual RGB distance threshold)
  feather: number; // 0 - 30 (soft edge alpha transition width)
  mode: RemoveBgMode;
}

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

/**
 * Computes weighted perceptual RGB distance (fast approximation of human color perception).
 */
export function colorDistance(a: RgbColor, b: RgbColor): number {
  const dr = a.r - b.r;
  const dg = a.g - b.g;
  const db = a.b - b.b;
  const rMean = (a.r + b.r) / 2;
  const rWeight = 2 + rMean / 256;
  const gWeight = 4;
  const bWeight = 2 + (255 - rMean) / 256;
  return Math.sqrt(rWeight * dr * dr + gWeight * dg * dg + bWeight * db * db) / 3;
}

/**
 * Samples perimeter pixels (top, left, right borders & corners) and returns
 * up to maxPrototypes distinct dominant background colors.
 */
export function extractBorderBackgroundColors(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  maxPrototypes = 5
): RgbColor[] {
  const buckets = new Map<string, { r: number; g: number; b: number; count: number }>();

  const addPixel = (x: number, y: number) => {
    const idx = (y * width + x) * 4;
    if (data[idx + 3] < 20) return;
    const r = data[idx];
    const g = data[idx + 1];
    const b = data[idx + 2];
    // Quantize to 16-level grid to group similar background shades
    const key = `${r >> 4}_${g >> 4}_${b >> 4}`;
    const existing = buckets.get(key);
    if (existing) {
      existing.r += r;
      existing.g += g;
      existing.b += b;
      existing.count += 1;
    } else {
      buckets.set(key, { r, g, b, count: 1 });
    }
  };

  const stepX = Math.max(1, Math.floor(width / 60));
  const stepY = Math.max(1, Math.floor(height / 60));
  let totalSampled = 0;

  const sampleBorder = (x: number, y: number) => {
    totalSampled += 1;
    addPixel(x, y);
  };

  // Sample exact top border & upper left/right perimeter edges
  for (let x = 0; x < width; x += stepX) {
    sampleBorder(x, 0);
  }
  const sideLimitY = Math.floor(height * 0.85);
  for (let y = 1; y < sideLimitY; y += stepY) {
    sampleBorder(0, y);
    if (width > 1) sampleBorder(width - 1, y);
  }

  const minClusterCount = Math.max(1, Math.floor(totalSampled * 0.06));
  const sorted = Array.from(buckets.values())
    .sort((a, b) => b.count - a.count)
    .filter((b, idx) => idx === 0 || b.count >= minClusterCount)
    .map((b) => ({
      r: Math.round(b.r / b.count),
      g: Math.round(b.g / b.count),
      b: Math.round(b.b / b.count),
    }));

  const prototypes: RgbColor[] = [];
  for (const candidate of sorted) {
    if (prototypes.length >= maxPrototypes) break;
    const isClose = prototypes.some((p) => colorDistance(p, candidate) < 22);
    if (!isClose) {
      prototypes.push(candidate);
    }
  }

  return prototypes.length > 0 ? prototypes : [{ r: 255, g: 255, b: 255 }];
}

function minDistanceToPrototypes(
  r: number,
  g: number,
  b: number,
  prototypes: RgbColor[]
): number {
  let minDist = Infinity;
  const pixel = { r, g, b };
  for (let i = 0; i < prototypes.length; i++) {
    const d = colorDistance(pixel, prototypes[i]);
    if (d < minDist) minDist = d;
  }
  return minDist;
}

/**
 * Pure pixel buffer background removal algorithm (testable in Node without DOM).
 * Mutates a copy of the RGBA pixel buffer and returns the cutout RGBA buffer.
 *
 * - 'edge-flood': BFS flood-fill starting from outer image borders so inner clothing
 *   (e.g., white shirts on a light backdrop) stays intact!
 * - 'global-color': Removes matching background colors anywhere (useful for holes
 *   between arms and torso).
 */
export function removeBackgroundFromRgba(
  sourceData: Uint8ClampedArray,
  width: number,
  height: number,
  options: RemoveBgOptions
): Uint8ClampedArray {
  const out = new Uint8ClampedArray(sourceData);
  const prototypes = extractBorderBackgroundColors(sourceData, width, height, 6);
  const threshold = Math.max(8, options.tolerance);
  const feather = Math.max(1, options.feather);
  const softLimit = threshold + feather;

  const totalPixels = width * height;
  const bgMask = new Uint8Array(totalPixels); // 0 = foreground, 1 = soft edge, 2 = removed bg

  if (options.mode === 'global-color') {
    for (let i = 0; i < totalPixels; i++) {
      const p = i * 4;
      const dist = minDistanceToPrototypes(out[p], out[p + 1], out[p + 2], prototypes);
      if (dist <= threshold) {
        out[p + 3] = 0;
        bgMask[i] = 2;
      } else if (dist < softLimit) {
        const ratio = (dist - threshold) / feather;
        out[p + 3] = Math.round(out[p + 3] * ratio);
        bgMask[i] = 1;
      }
    }
  } else {
    // Border-connected BFS flood fill
    const visited = new Uint8Array(totalPixels);
    const queue = new Int32Array(totalPixels);
    let head = 0;
    let tail = 0;

    const tryEnqueue = (x: number, y: number) => {
      const idx = y * width + x;
      if (visited[idx]) return;
      visited[idx] = 1;
      const p = idx * 4;
      const dist = minDistanceToPrototypes(out[p], out[p + 1], out[p + 2], prototypes);
      if (dist <= softLimit) {
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < width; x++) {
      tryEnqueue(x, 0);
      tryEnqueue(x, height - 1);
    }
    for (let y = 0; y < height; y++) {
      tryEnqueue(0, y);
      tryEnqueue(width - 1, y);
    }

    while (head < tail) {
      const idx = queue[head++];
      const p = idx * 4;
      const dist = minDistanceToPrototypes(out[p], out[p + 1], out[p + 2], prototypes);

      if (dist <= threshold) {
        out[p + 3] = 0;
        bgMask[idx] = 2;
      } else {
        const ratio = Math.min(1, Math.max(0, (dist - threshold) / feather));
        out[p + 3] = Math.round(out[p + 3] * ratio);
        bgMask[idx] = 1;
        // Do not expand past soft boundary into foreground interior
        continue;
      }

      const x = idx % width;
      const y = (idx - x) / width;

      if (x > 0) tryEnqueue(x - 1, y);
      if (x < width - 1) tryEnqueue(x + 1, y);
      if (y > 0) tryEnqueue(x, y - 1);
      if (y < height - 1) tryEnqueue(x, y + 1);
    }
  }

  // Light 3x3 alpha smoothing pass on boundary pixels for clean studio edges
  const smoothedAlpha = new Uint8ClampedArray(totalPixels);
  for (let i = 0; i < totalPixels; i++) {
    smoothedAlpha[i] = out[i * 4 + 3];
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const alpha = smoothedAlpha[idx];
      if (alpha > 0 && alpha < 255) {
        const avg =
          (smoothedAlpha[idx - 1] +
            smoothedAlpha[idx + 1] +
            smoothedAlpha[idx - width] +
            smoothedAlpha[idx + width] +
            alpha * 2) /
          6;
        out[idx * 4 + 3] = Math.round(avg);
      }
    }
  }

  return out;
}

/**
 * Browser helper: loads an image URL/DataURL, removes its background locally on Canvas,
 * and returns a transparent PNG Blob ready to save into IndexedDB.
 */
export async function removeImageBackgroundToBlob(
  imageSrc: string,
  options: RemoveBgOptions
): Promise<Blob> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Gagal memuat gambar untuk Remove BG.'));
    el.src = imageSrc;
  });

  // Cap processing dimension at 960px for instant responsiveness (<250ms) while staying crisp
  const maxDim = 960;
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D tidak tersedia.');

  ctx.drawImage(img, 0, 0, w, h);
  const imageData = ctx.getImageData(0, 0, w, h);
  const processed = removeBackgroundFromRgba(imageData.data, w, h, options);
  const outputImageData = new ImageData(new Uint8ClampedArray(processed), w, h);
  ctx.putImageData(outputImageData, 0, 0);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Gagal membuat PNG transparan.'));
    }, 'image/png');
  });
}
