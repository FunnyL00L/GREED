export type AspectMode = '4:5' | '1:1';

export type GridOrderMode = 'ig-bottom-right' | 'bottom-left';

export type PhotoDisplayMode = 'collage3' | 'framed' | 'cutout' | 'full';

export type VerticalSide = 'left' | 'right';

export type VerticalDirection = 'bottom-to-top' | 'top-to-bottom';

export type MemberRole = 'Koordinator' | 'Wakil Koordinator' | 'Anggota' | string;

export interface PosterFontOption {
  id: string;
  label: string;
  family: string;
  weight: number;
  category: 'Display' | 'Condensed' | 'Editorial';
}

export const POSTER_FONTS: PosterFontOption[] = [
  { id: 'archivo-black', label: 'Archivo Black', family: '"Archivo Black", sans-serif', weight: 400, category: 'Display' },
  { id: 'anton', label: 'Anton Impact', family: '"Anton", sans-serif', weight: 400, category: 'Condensed' },
  { id: 'oswald', label: 'Oswald Bold', family: '"Oswald", sans-serif', weight: 700, category: 'Condensed' },
  { id: 'syne', label: 'Syne Extra', family: '"Syne", sans-serif', weight: 800, category: 'Display' },
  { id: 'outfit', label: 'Outfit Bold', family: '"Outfit", sans-serif', weight: 800, category: 'Display' },
  { id: 'playfair', label: 'Playfair Editorial', family: '"Playfair Display", serif', weight: 700, category: 'Editorial' },
  { id: 'cormorant', label: 'Cormorant Classic', family: '"Cormorant Garamond", serif', weight: 700, category: 'Editorial' },
  { id: 'jakarta', label: 'Plus Jakarta Sans', family: '"Plus Jakarta Sans", sans-serif', weight: 700, category: 'Display' },
];

export const ROLE_PRESETS: string[] = [
  'Koordinator',
  'Wakil Koordinator',
  'Anggota',
  'Ketua',
  'Wakil Ketua',
  'Sekretaris',
  'Bendahara',
];

export interface TagBadgeConfig {
  enabled: boolean;
  text: string; // Default "#2026" — fully editable & customizable
  posX: number; // 8 - 92 (% from left)
  posY: number; // 6 - 94 (% from top)
  size: number; // 20 - 80 (logical px in 1080-wide canvas)
  color: string;
}

export interface TypographyStyle {
  // Teks SIE / Divisi (Horisontal di Belakang)
  sieFontId: string;
  sieColor: string;
  sieSize: number; // Logical px in 1080-wide canvas (60 - 280)
  sieOpacity: number; // 0.1 - 1
  siePosY: number; // 10 - 90 (% from top)
  sieLetterSpacing: number; // -4 to 30 px
  sieUppercase: boolean;
  sieRepeatRows: 1 | 2 | 3;

  // Teks Nama (Vertikal di Samping)
  nameFontId: string;
  nameColor: string;
  nameSize: number; // Logical px in 1080-wide canvas (28 - 110)
  nameSide: VerticalSide;
  nameDirection: VerticalDirection;
  nameOffsetX: number; // 2 - 22 (% from side edge)
  namePosY: number; // 10 - 90 (% vertical anchor)
  nameLetterSpacing: number; // 0 - 24 px
  nameUppercase: boolean;

  // Teks Jabatan (Koor / Wakil / Anggota)
  roleColor: string;
  roleSize: number; // Logical px (18 - 48)
  showRole: boolean;
}

export interface PhotoPlacement {
  mode: PhotoDisplayMode;
  scale: number; // 0.5 - 2.0
  offsetX: number; // -50 to 50 (%)
  offsetY: number; // -50 to 50 (%)
  borderRadius: number; // 0 - 48 (logical px in framed mode)
  frameWidthPercent: number; // 50 - 84 (% of canvas width in framed mode)
  // 3-Photo Polaroid Collage options
  leftPolaroidImageId?: string | null; // Optional separate image (falls back to main image if null & showLeftPolaroid)
  rightPolaroidImageId?: string | null; // Optional separate image (falls back to left or main image)
  showLeftPolaroid?: boolean;
  showRightPolaroid?: boolean;
  polaroidTilt?: number; // 4 - 16 degrees
  // Remove BG tracking for center image
  originalImageId?: string | null; // Stores pre-remove-bg imageId so user can restore original anytime
  bgRemoved?: boolean;
}

export interface MemberItem {
  id: string;
  name: string;
  role: MemberRole;
  imageId: string | null; // Center / Main image (can be Remove BG PNG)
  photo: PhotoPlacement;
  typographyOverride?: Partial<TypographyStyle>;
  tagOverride?: Partial<TagBadgeConfig>;
}

export interface DivisionSlot {
  id: string;
  slotIndex: number; // 0..11 in visual reading order (row 0..3, col 0..2)
  sieName: string; // 100% custom editable
  showPhoto: boolean; // Checkbox toggle: false = grid tanpa gambar (hanya BG & teks)
  coverVerticalText: string;
  coverRoleLabel: string;
  coverImageId: string | null;
  coverPhoto: PhotoPlacement;
  coverTypographyOverride?: Partial<TypographyStyle>;
  tagOverride?: Partial<TagBadgeConfig>;
  members: MemberItem[];
}

export interface BackgroundFeedConfig {
  imageId: string | null;
  mode: 'seamless-3x4' | 'per-tile';
  baseColor: string;
  scrimColor: string;
  scrimOpacity: number; // 0 - 0.85
  blurPx: number; // 0 - 20
}

export interface StudioProject {
  version: number;
  projectName: string;
  aspectMode: AspectMode;
  gridOrderMode: GridOrderMode;
  showGridOverlay: boolean;
  background: BackgroundFeedConfig;
  defaultTag: TagBadgeConfig;
  defaultTypography: TypographyStyle;
  slots: DivisionSlot[]; // Always 12 slots (3 cols x 4 rows)
  updatedAt: number;
}

export type ActiveNavTab = 'grid' | 'division' | 'background' | 'export';
