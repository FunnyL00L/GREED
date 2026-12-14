import {
  AspectMode,
  DivisionSlot,
  GridOrderMode,
  MemberItem,
  PhotoPlacement,
  POSTER_FONTS,
  StudioProject,
  TagBadgeConfig,
  TypographyStyle,
} from '../types/studio';

export const GRID_COLS = 3;
export const GRID_ROWS = 4;
export const TOTAL_SLOTS = GRID_COLS * GRID_ROWS; // 12

export const SEED_ASSETS = {
  bgFeed: '/src/assets/images/feed_bg_editorial_1797253528345.jpg',
  koor: '/src/assets/images/portrait_koor_1797253524005.jpg',
  wakil: '/src/assets/images/portrait_wakil_1797253528334.jpg',
  anggota: '/src/assets/images/portrait_anggota_1797253526389.jpg',
};

export interface CanvasDimensions {
  width: number;
  height: number;
}

export function getCanvasDimensions(aspectMode: AspectMode): CanvasDimensions {
  return aspectMode === '4:5'
    ? { width: 1080, height: 1350 }
    : { width: 1080, height: 1080 };
}

/**
 * Converts a visual grid index (0 = top-left ... 11 = bottom-right)
 * into the user-facing Grid Number (#1 from bottom up to #12 at top).
 */
export function getGridNumberFromVisualIndex(
  visualIndex: number,
  orderMode: GridOrderMode
): number {
  const clamped = Math.max(0, Math.min(TOTAL_SLOTS - 1, visualIndex));
  if (orderMode === 'ig-bottom-right') {
    return TOTAL_SLOTS - clamped;
  }
  const row = Math.floor(clamped / GRID_COLS);
  const col = clamped % GRID_COLS;
  const rowFromBottom = GRID_ROWS - 1 - row;
  return rowFromBottom * GRID_COLS + col + 1;
}

export function getVisualIndexFromGridNumber(
  gridNumber: number,
  orderMode: GridOrderMode
): number {
  const clamped = Math.max(1, Math.min(TOTAL_SLOTS, gridNumber));
  if (orderMode === 'ig-bottom-right') {
    return TOTAL_SLOTS - clamped;
  }
  const zeroBased = clamped - 1;
  const rowFromBottom = Math.floor(zeroBased / GRID_COLS);
  const col = zeroBased % GRID_COLS;
  const row = GRID_ROWS - 1 - rowFromBottom;
  return row * GRID_COLS + col;
}

export function getGridRowCol(visualIndex: number): { row: number; col: number } {
  const clamped = Math.max(0, Math.min(TOTAL_SLOTS - 1, visualIndex));
  return {
    row: Math.floor(clamped / GRID_COLS),
    col: clamped % GRID_COLS,
  };
}

export function getSlotsInUploadOrder(
  slots: DivisionSlot[],
  orderMode: GridOrderMode
): Array<{ slot: DivisionSlot; gridNumber: number }> {
  return slots
    .map((slot) => ({
      slot,
      gridNumber: getGridNumberFromVisualIndex(slot.slotIndex, orderMode),
    }))
    .sort((a, b) => a.gridNumber - b.gridNumber);
}

/**
 * Computes normalized source crop rectangle for seamless 3x4 puzzle background slicing.
 */
export function computeSeamlessBgSlice(
  imgWidth: number,
  imgHeight: number,
  visualIndex: number,
  aspectMode: AspectMode
): { sx: number; sy: number; sw: number; sh: number } {
  const { width: tileW, height: tileH } = getCanvasDimensions(aspectMode);
  const fullGridW = tileW * GRID_COLS;
  const fullGridH = tileH * GRID_ROWS;
  const targetRatio = fullGridW / fullGridH;
  const imgRatio = imgWidth / imgHeight;

  let coverW = imgWidth;
  let coverH = imgHeight;
  let coverX = 0;
  let coverY = 0;

  if (imgRatio > targetRatio) {
    coverW = imgHeight * targetRatio;
    coverX = (imgWidth - coverW) / 2;
  } else {
    coverH = imgWidth / targetRatio;
    coverY = (imgHeight - coverH) / 2;
  }

  const { row, col } = getGridRowCol(visualIndex);
  const cellW = coverW / GRID_COLS;
  const cellH = coverH / GRID_ROWS;

  return {
    sx: coverX + col * cellW,
    sy: coverY + row * cellH,
    sw: cellW,
    sh: cellH,
  };
}

export function resolveTypography(
  base: TypographyStyle,
  override?: Partial<TypographyStyle>
): TypographyStyle {
  if (!override) return base;
  return { ...base, ...override };
}

export function resolveTagBadge(
  base: TagBadgeConfig,
  override?: Partial<TagBadgeConfig>
): TagBadgeConfig {
  if (!override) return base;
  return { ...base, ...override };
}

/**
 * Resolves the 3 photo slots for Polaroid Collage mode (Left Polaroid, Center Cutout, Right Polaroid).
 * Supports uploading 1, 2, or 3 photos effortlessly:
 * - Center always uses mainImageId (which may be a Remove BG transparent cutout).
 * - Left Polaroid uses leftPolaroidImageId, or falls back to originalImageId (pre-Remove-BG) or mainImageId.
 * - Right Polaroid uses rightPolaroidImageId, or falls back to leftPolaroidImageId, originalImageId, or mainImageId.
 */
export function resolveCollagePhotoIds(
  mainImageId: string | null,
  photo: PhotoPlacement
): {
  centerId: string | null;
  leftId: string | null;
  rightId: string | null;
} {
  const intactBase = photo.originalImageId || mainImageId;
  const leftId =
    photo.showLeftPolaroid === false
      ? null
      : photo.leftPolaroidImageId || intactBase;
  const rightId =
    photo.showRightPolaroid === false
      ? null
      : photo.rightPolaroidImageId || photo.leftPolaroidImageId || intactBase;
  return {
    centerId: mainImageId,
    leftId,
    rightId,
  };
}

export function getFontOption(fontId: string) {
  return POSTER_FONTS.find((f) => f.id === fontId) ?? POSTER_FONTS[0];
}

export function getRolePriority(role: string): number {
  const lower = role.trim().toLowerCase();
  if (lower === 'ketua' || lower === 'koordinator' || lower === 'koor') return 1;
  if (lower.includes('wakil')) return 2;
  if (lower === 'sekretaris' || lower === 'bendahara') return 3;
  if (lower === 'anggota' || lower === 'staff' || lower === 'staf') return 4;
  return 5;
}

export function formatBytes(bytes: number): string {
  if (bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function buildExportFilename(prefix: string, label: string): string {
  const clean =
    label
      .trim()
      .replace(/[^a-zA-Z0-9\s_-]/g, '')
      .replace(/\s+/g, '_')
      .slice(0, 40) || 'Slide';
  return `${prefix}_${clean}.png`;
}

export function computeAutoFitFontSize(
  text: string,
  desiredPx: number,
  maxWidthPx: number,
  letterSpacingPx = 0,
  charWidthRatio = 0.66
): number {
  const clean = text.trim();
  if (!clean) return desiredPx;
  const count = Array.from(clean).length;
  const totalTracking = Math.max(0, count - 1) * letterSpacingPx;
  const availableForGlyphs = Math.max(120, maxWidthPx - totalTracking);
  const estimatedWidth = count * desiredPx * charWidthRatio;
  if (estimatedWidth <= availableForGlyphs) {
    return desiredPx;
  }
  const fitted = Math.floor(availableForGlyphs / (count * charWidthRatio));
  return Math.max(24, Math.min(desiredPx, fitted));
}

export const CURRENT_PROJECT_VERSION = 3;

export const DEFAULT_TAG_BADGE: TagBadgeConfig = {
  enabled: true,
  text: '#2026',
  posX: 14,
  posY: 7,
  size: 36,
  color: '#F2B705',
};

export const DEFAULT_TYPOGRAPHY: TypographyStyle = {
  sieFontId: 'archivo-black',
  sieColor: '#F2B705',
  sieSize: 156,
  sieOpacity: 0.92,
  siePosY: 17,
  sieLetterSpacing: 5,
  sieUppercase: true,
  sieRepeatRows: 1,

  nameFontId: 'outfit',
  nameColor: '#F4F5F7',
  nameSize: 48,
  nameSide: 'left',
  nameDirection: 'bottom-to-top',
  nameOffsetX: 7,
  namePosY: 57,
  nameLetterSpacing: 7,
  nameUppercase: true,

  roleColor: '#F2B705',
  roleSize: 22,
  showRole: true,
};

export const DEFAULT_PHOTO_PLACEMENT: PhotoPlacement = {
  mode: 'framed',
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  borderRadius: 18,
  frameWidthPercent: 64,
  leftPolaroidImageId: null,
  rightPolaroidImageId: null,
  showLeftPolaroid: true,
  showRightPolaroid: true,
  polaroidTilt: 9,
  originalImageId: null,
  bgRemoved: false,
};

export function createMember(
  name: string,
  role: string,
  imageId: string | null = null
): MemberItem {
  return {
    id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name,
    role,
    imageId,
    photo: {
      ...DEFAULT_PHOTO_PLACEMENT,
      mode: 'collage3', // New members default to the 3-photo Polaroid + Center Cutout layout!
    },
  };
}

/**
 * Migrates older persisted projects (v1 / v2) safely to v3 schema with #2026 tag & showPhoto flag.
 */
export function migrateProject(project: StudioProject): StudioProject {
  const version = project.version ?? 1;
  const defaultTag: TagBadgeConfig = project.defaultTag
    ? { ...DEFAULT_TAG_BADGE, ...project.defaultTag }
    : { ...DEFAULT_TAG_BADGE };

  const slots: DivisionSlot[] = project.slots.map((slot) => ({
    ...slot,
    showPhoto: typeof slot.showPhoto === 'boolean' ? slot.showPhoto : true,
    coverPhoto: {
      ...DEFAULT_PHOTO_PLACEMENT,
      ...slot.coverPhoto,
    },
    members: (slot.members || []).map((m) => ({
      ...m,
      photo: {
        ...DEFAULT_PHOTO_PLACEMENT,
        ...m.photo,
      },
    })),
  }));

  return {
    ...project,
    version: Math.max(version, CURRENT_PROJECT_VERSION),
    defaultTag,
    defaultTypography: {
      ...DEFAULT_TYPOGRAPHY,
      ...project.defaultTypography,
      siePosY:
        version < 2 && project.defaultTypography.siePosY === 46
          ? 17
          : project.defaultTypography.siePosY,
      namePosY:
        version < 2 && project.defaultTypography.namePosY === 50
          ? 57
          : project.defaultTypography.namePosY,
    },
    slots,
  };
}

const DEFAULT_CUSTOM_SLOTS: Array<{
  gridNumber: number;
  sieName: string;
  coverVerticalText: string;
  showPhoto: boolean;
  coverImageId: string | null;
}> = [
  { gridNumber: 1, sieName: 'SIE 01', coverVerticalText: 'DIVISI 01', showPhoto: true, coverImageId: SEED_ASSETS.koor },
  { gridNumber: 2, sieName: 'SIE 02', coverVerticalText: 'DIVISI 02', showPhoto: true, coverImageId: SEED_ASSETS.wakil },
  { gridNumber: 3, sieName: 'SIE 03', coverVerticalText: 'DIVISI 03', showPhoto: true, coverImageId: SEED_ASSETS.anggota },
  { gridNumber: 4, sieName: 'SIE 04', coverVerticalText: 'DIVISI 04', showPhoto: false, coverImageId: null },
  { gridNumber: 5, sieName: 'SIE 05', coverVerticalText: 'DIVISI 05', showPhoto: false, coverImageId: null },
  { gridNumber: 6, sieName: 'SIE 06', coverVerticalText: 'DIVISI 06', showPhoto: false, coverImageId: null },
  { gridNumber: 7, sieName: 'SIE 07', coverVerticalText: 'DIVISI 07', showPhoto: false, coverImageId: null },
  { gridNumber: 8, sieName: 'SIE 08', coverVerticalText: 'DIVISI 08', showPhoto: false, coverImageId: null },
  { gridNumber: 9, sieName: 'SIE 09', coverVerticalText: 'DIVISI 09', showPhoto: false, coverImageId: null },
  { gridNumber: 10, sieName: 'SIE 10', coverVerticalText: 'DIVISI 10', showPhoto: false, coverImageId: null },
  { gridNumber: 11, sieName: 'SIE 11', coverVerticalText: 'DIVISI 11', showPhoto: false, coverImageId: null },
  { gridNumber: 12, sieName: 'COVER FEED', coverVerticalText: 'FEED UTAMA', showPhoto: true, coverImageId: SEED_ASSETS.koor },
];

/**
 * Creates a clean initial project:
 * - 12 customizable SIE slots (#1 from bottom-right up to #12 top-left)
 * - Customizable #2026 tag badge
 * - Empty initial members list so user fills only what they need
 * - Toggleable `showPhoto` per grid tile (no empty boxes on text-only grid slots)
 */
export function createSeedProject(): StudioProject {
  const slots: DivisionSlot[] = Array.from({ length: TOTAL_SLOTS }, (_, visualIndex) => {
    const gridNum = getGridNumberFromVisualIndex(visualIndex, 'ig-bottom-right');
    const template =
      DEFAULT_CUSTOM_SLOTS.find((d) => d.gridNumber === gridNum) ?? DEFAULT_CUSTOM_SLOTS[0];

    return {
      id: `slot_${visualIndex}`,
      slotIndex: visualIndex,
      sieName: template.sieName,
      showPhoto: template.showPhoto,
      coverVerticalText: template.coverVerticalText,
      coverRoleLabel: '',
      coverImageId: template.coverImageId,
      coverPhoto: { ...DEFAULT_PHOTO_PLACEMENT },
      members: [],
    };
  });

  return {
    version: CURRENT_PROJECT_VERSION,
    projectName: 'Feed Instagram 2026',
    aspectMode: '4:5',
    gridOrderMode: 'ig-bottom-right',
    showGridOverlay: false,
    background: {
      imageId: SEED_ASSETS.bgFeed,
      mode: 'seamless-3x4',
      baseColor: '#121417',
      scrimColor: '#090A0C',
      scrimOpacity: 0.32,
      blurPx: 0,
    },
    defaultTag: { ...DEFAULT_TAG_BADGE },
    defaultTypography: { ...DEFAULT_TYPOGRAPHY },
    slots,
    updatedAt: Date.now(),
  };
}
