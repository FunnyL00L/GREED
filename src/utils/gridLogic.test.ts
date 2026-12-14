import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildExportFilename,
  computeAutoFitFontSize,
  computeSeamlessBgSlice,
  createSeedProject,
  DEFAULT_PHOTO_PLACEMENT,
  DEFAULT_TAG_BADGE,
  DEFAULT_TYPOGRAPHY,
  formatBytes,
  getCanvasDimensions,
  getGridNumberFromVisualIndex,
  getRolePriority,
  getSlotsInUploadOrder,
  getVisualIndexFromGridNumber,
  resolveCollagePhotoIds,
  resolveTagBadge,
  resolveTypography,
} from './gridLogic';

test('Instagram bottom-right upload order maps #1 to bottom-right (index 11) and #12 to top-left (index 0)', () => {
  assert.equal(getGridNumberFromVisualIndex(11, 'ig-bottom-right'), 1);
  assert.equal(getGridNumberFromVisualIndex(10, 'ig-bottom-right'), 2);
  assert.equal(getGridNumberFromVisualIndex(9, 'ig-bottom-right'), 3);
  assert.equal(getGridNumberFromVisualIndex(0, 'ig-bottom-right'), 12);

  for (let gridNum = 1; gridNum <= 12; gridNum++) {
    const idx = getVisualIndexFromGridNumber(gridNum, 'ig-bottom-right');
    assert.equal(getGridNumberFromVisualIndex(idx, 'ig-bottom-right'), gridNum);
  }
});

test('Bottom-left row order maps #1 to bottom-left (index 9) and #12 to top-right (index 2)', () => {
  assert.equal(getGridNumberFromVisualIndex(9, 'bottom-left'), 1);
  assert.equal(getGridNumberFromVisualIndex(10, 'bottom-left'), 2);
  assert.equal(getGridNumberFromVisualIndex(11, 'bottom-left'), 3);
  assert.equal(getGridNumberFromVisualIndex(0, 'bottom-left'), 10);
  assert.equal(getGridNumberFromVisualIndex(2, 'bottom-left'), 12);
});

test('createSeedProject starts with empty members and customizable #2026 tag', () => {
  const project = createSeedProject();
  assert.equal(project.defaultTag.text, '#2026');
  assert.equal(project.slots.length, 12);
  for (const slot of project.slots) {
    assert.equal(slot.members.length, 0);
  }
  const ordered = getSlotsInUploadOrder(project.slots, 'ig-bottom-right');
  assert.equal(ordered[0].gridNumber, 1);
  assert.equal(ordered[11].gridNumber, 12);
});

test('resolveCollagePhotoIds handles 1-photo, 2-photo, 3-photo, and Remove BG intact Polaroid fallback', () => {
  // 1 photo uploaded + Remove BG applied: center uses cutout, both Polaroids keep intact original photo!
  const onePhoto = resolveCollagePhotoIds('cutout_center', {
    ...DEFAULT_PHOTO_PLACEMENT,
    mode: 'collage3',
    originalImageId: 'orig_center',
    bgRemoved: true,
  });
  assert.deepEqual(onePhoto, {
    centerId: 'cutout_center',
    leftId: 'orig_center',
    rightId: 'orig_center',
  });

  // 2 photos uploaded (center + left Polaroid): right Polaroid mirrors left Polaroid
  const twoPhotos = resolveCollagePhotoIds('cutout_center', {
    ...DEFAULT_PHOTO_PLACEMENT,
    mode: 'collage3',
    leftPolaroidImageId: 'photo_2',
  });
  assert.deepEqual(twoPhotos, {
    centerId: 'cutout_center',
    leftId: 'photo_2',
    rightId: 'photo_2',
  });

  // 3 distinct photos uploaded
  const threePhotos = resolveCollagePhotoIds('cutout_center', {
    ...DEFAULT_PHOTO_PLACEMENT,
    mode: 'collage3',
    leftPolaroidImageId: 'photo_left',
    rightPolaroidImageId: 'photo_right',
  });
  assert.deepEqual(threePhotos, {
    centerId: 'cutout_center',
    leftId: 'photo_left',
    rightId: 'photo_right',
  });
});

test('resolveTagBadge merges custom text and position without mutating defaults', () => {
  const custom = resolveTagBadge(DEFAULT_TAG_BADGE, {
    text: '#PANITIA26',
    posX: 85,
    posY: 92,
  });
  assert.equal(custom.text, '#PANITIA26');
  assert.equal(custom.posX, 85);
  assert.equal(custom.posY, 92);
  assert.equal(DEFAULT_TAG_BADGE.text, '#2026');
});

test('computeSeamlessBgSlice partitions a matching 3x4 image into 12 exact non-overlapping cells', () => {
  const topLeft = computeSeamlessBgSlice(900, 1200, 0, '1:1');
  assert.deepEqual(topLeft, { sx: 0, sy: 0, sw: 300, sh: 300 });
  const bottomRight = computeSeamlessBgSlice(900, 1200, 11, '1:1');
  assert.deepEqual(bottomRight, { sx: 600, sy: 900, sw: 300, sh: 300 });
});

test('getCanvasDimensions, resolveTypography, role priority, and computeAutoFitFontSize work reliably', () => {
  assert.deepEqual(getCanvasDimensions('4:5'), { width: 1080, height: 1350 });
  assert.deepEqual(getCanvasDimensions('1:1'), { width: 1080, height: 1080 });
  assert.equal(resolveTypography(DEFAULT_TYPOGRAPHY, { sieColor: '#FFFFFF' }).sieColor, '#FFFFFF');
  assert.ok(getRolePriority('Koordinator') < getRolePriority('Wakil Koordinator'));
  assert.equal(formatBytes(0), '0 KB');
  assert.equal(buildExportFilename('01', 'SIE ACARA / 2026!'), '01_SIE_ACARA_2026.png');
  assert.equal(computeAutoFitFontSize('INTI', 156, 980, 5), 156);
  assert.ok(computeAutoFitFontSize('SIE DOKUMENTASI', 156, 980, 5) < 156);
});
