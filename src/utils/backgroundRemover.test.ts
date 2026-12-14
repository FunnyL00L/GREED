import test from 'node:test';
import assert from 'node:assert/strict';
import {
  colorDistance,
  extractBorderBackgroundColors,
  removeBackgroundFromRgba,
} from './backgroundRemover';

test('colorDistance returns 0 for identical colors and higher values for contrasting colors', () => {
  assert.equal(colorDistance({ r: 100, g: 120, b: 140 }, { r: 100, g: 120, b: 140 }), 0);
  const d = colorDistance({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 });
  assert.ok(d > 200);
});

test('removeBackgroundFromRgba removes connected backdrop while preserving interior subject of same color', () => {
  // 10x10 synthetic image:
  // Outer border: white (250,250,250)
  // Ring at x,y in [2..7]: dark jacket (20,20,20)
  // Interior center at x,y in [4..5]: white shirt (250,250,250)
  const w = 10;
  const h = 10;
  const rgba = new Uint8ClampedArray(w * h * 4);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const inJacket = x >= 2 && x <= 7 && y >= 2 && y <= 7;
      const inShirt = x >= 4 && x <= 5 && y >= 4 && y <= 5;
      if (inJacket && !inShirt) {
        rgba[idx] = 20;
        rgba[idx + 1] = 20;
        rgba[idx + 2] = 20;
      } else {
        rgba[idx] = 250;
        rgba[idx + 1] = 250;
        rgba[idx + 2] = 250;
      }
      rgba[idx + 3] = 255;
    }
  }

  const prototypes = extractBorderBackgroundColors(rgba, w, h, 3);
  assert.equal(prototypes[0].r, 250);

  const result = removeBackgroundFromRgba(rgba, w, h, {
    tolerance: 25,
    feather: 8,
    mode: 'edge-flood',
  });

  // Top-left corner (0,0) must be transparent
  assert.equal(result[3], 0);
  // Dark jacket pixel (3,3) must stay opaque
  assert.equal(result[(3 * w + 3) * 4 + 3], 255);
  // Inner white shirt (4,4) protected by flood-fill must stay opaque!
  assert.equal(result[(4 * w + 4) * 4 + 3], 255);
});
