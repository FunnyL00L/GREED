import React from 'react';
import { POSTER_FONTS, TagBadgeConfig, TypographyStyle } from '../types/studio';

interface TypographyPanelProps {
  typography: TypographyStyle;
  onChange: (patch: Partial<TypographyStyle>) => void;
  tagBadge?: TagBadgeConfig;
  onChangeTag?: (patch: Partial<TagBadgeConfig>) => void;
  onApplyTagToAll?: () => void;
  onApplyToAll?: () => void;
  applyLabel?: string;
}

const TAG_POSITION_PRESETS: Array<{ label: string; posX: number; posY: number }> = [
  { label: 'Kiri Atas', posX: 14, posY: 7 },
  { label: 'Kanan Atas', posX: 86, posY: 7 },
  { label: 'Kiri Bawah', posX: 14, posY: 93 },
  { label: 'Kanan Bawah', posX: 86, posY: 93 },
];

const COLOR_SWATCHES = [
  '#F2B705',
  '#F4F5F7',
  '#E11D48',
  '#38BDF8',
  '#A3E635',
  '#F97316',
  '#D4D4D8',
  '#111317',
];

export const TypographyPanel: React.FC<TypographyPanelProps> = ({
  typography,
  onChange,
  tagBadge,
  onChangeTag,
  onApplyTagToAll,
  onApplyToAll,
  applyLabel = 'Terapkan ke Semua Grid & Anggota',
}) => {
  return (
    <div className="space-y-6">
      {/* Section 1: Teks SIE / Divisi (Horisontal di Belakang) */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h3 className="font-display text-sm font-semibold text-[#F4F5F7]">
            Teks SIE / Divisi (Horisontal Belakang)
          </h3>
          <button
            type="button"
            onClick={() => onChange({ sieUppercase: !typography.sieUppercase })}
            className="text-xs font-medium text-[#A1A8B5] transition-colors hover:text-[#F4F5F7]"
          >
            {typography.sieUppercase ? 'Huruf Kapital: Aktif' : 'Huruf Kapital: Nonaktif'}
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="sie-font-select"
              className="mb-1.5 block text-xs font-medium text-[#A1A8B5]"
            >
              Jenis Font SIE
            </label>
            <select
              id="sie-font-select"
              value={typography.sieFontId}
              onChange={(e) => onChange({ sieFontId: e.target.value })}
              className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2 text-sm text-[#F4F5F7] focus:border-[#F2B705] focus:outline-none"
            >
              {POSTER_FONTS.map((font) => (
                <option key={font.id} value={font.id}>
                  {font.label} ({font.category})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="sie-color-input" className="text-xs font-medium text-[#A1A8B5]">
                Warna Teks SIE
              </label>
              <span className="font-mono text-xs text-[#8E95A2] tabular-nums">
                {typography.sieColor.toUpperCase()}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="sie-color-input"
                type="color"
                value={typography.sieColor}
                onChange={(e) => onChange({ sieColor: e.target.value })}
                aria-label="Pilih warna teks SIE"
                className="h-8 w-10 cursor-pointer rounded border border-[#2A2E35] bg-transparent p-0.5"
              />
              {COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => onChange({ sieColor: swatch })}
                  aria-label={`Warna SIE ${swatch}`}
                  className={`h-6 w-6 rounded-md border transition-transform hover:scale-110 ${
                    typography.sieColor.toLowerCase() === swatch.toLowerCase()
                      ? 'border-white ring-1 ring-white'
                      : 'border-white/20'
                  }`}
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="sie-size-slider" className="text-[#A1A8B5]">
                  Ukuran
                </label>
                <span className="font-mono text-[#D5D9E0] tabular-nums">
                  {typography.sieSize}px
                </span>
              </div>
              <input
                id="sie-size-slider"
                type="range"
                min={64}
                max={260}
                step={2}
                value={typography.sieSize}
                onChange={(e) => onChange({ sieSize: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="sie-opacity-slider" className="text-[#A1A8B5]">
                  Opasitas
                </label>
                <span className="font-mono text-[#D5D9E0] tabular-nums">
                  {Math.round(typography.sieOpacity * 100)}%
                </span>
              </div>
              <input
                id="sie-opacity-slider"
                type="range"
                min={15}
                max={100}
                step={1}
                value={Math.round(typography.sieOpacity * 100)}
                onChange={(e) =>
                  onChange({ sieOpacity: Number(e.target.value) / 100 })
                }
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="sie-posy-slider" className="text-[#A1A8B5]">
                  Posisi Vertikal
                </label>
                <span className="font-mono text-[#D5D9E0] tabular-nums">
                  {typography.siePosY}%
                </span>
              </div>
              <input
                id="sie-posy-slider"
                type="range"
                min={12}
                max={88}
                step={1}
                value={typography.siePosY}
                onChange={(e) => onChange({ siePosY: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="sie-spacing-slider" className="text-[#A1A8B5]">
                  Spasi Huruf
                </label>
                <span className="font-mono text-[#D5D9E0] tabular-nums">
                  {typography.sieLetterSpacing}px
                </span>
              </div>
              <input
                id="sie-spacing-slider"
                type="range"
                min={-4}
                max={28}
                step={1}
                value={typography.sieLetterSpacing}
                onChange={(e) =>
                  onChange({ sieLetterSpacing: Number(e.target.value) })
                }
                className="w-full"
              />
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-xs font-medium text-[#A1A8B5]">
              Pengulangan Baris Belakang
            </span>
            <div className="grid grid-cols-3 gap-1.5 rounded-lg bg-[#0F1114] p-1">
              {([1, 2, 3] as const).map((rows) => (
                <button
                  key={rows}
                  type="button"
                  onClick={() => onChange({ sieRepeatRows: rows })}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    typography.sieRepeatRows === rows
                      ? 'bg-[#252931] text-[#F4F5F7]'
                      : 'text-[#8E95A2] hover:text-[#D5D9E0]'
                  }`}
                >
                  {rows} Baris
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <hr className="border-[#22252B]" />

      {/* Section 2: Teks Nama (Vertikal di Samping) */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <h3 className="font-display text-sm font-semibold text-[#F4F5F7]">
            Teks Nama (Vertikal Samping)
          </h3>
          <button
            type="button"
            onClick={() => onChange({ nameUppercase: !typography.nameUppercase })}
            className="text-xs font-medium text-[#A1A8B5] transition-colors hover:text-[#F4F5F7]"
          >
            {typography.nameUppercase ? 'Kapital: Aktif' : 'Kapital: Normal'}
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label
              htmlFor="name-font-select"
              className="mb-1.5 block text-xs font-medium text-[#A1A8B5]"
            >
              Jenis Font Nama
            </label>
            <select
              id="name-font-select"
              value={typography.nameFontId}
              onChange={(e) => onChange({ nameFontId: e.target.value })}
              className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2 text-sm text-[#F4F5F7] focus:border-[#F2B705] focus:outline-none"
            >
              {POSTER_FONTS.map((font) => (
                <option key={font.id} value={font.id}>
                  {font.label} ({font.category})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="name-color-input" className="text-xs font-medium text-[#A1A8B5]">
                Warna Teks Nama
              </label>
              <span className="font-mono text-xs text-[#8E95A2] tabular-nums">
                {typography.nameColor.toUpperCase()}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="name-color-input"
                type="color"
                value={typography.nameColor}
                onChange={(e) => onChange({ nameColor: e.target.value })}
                aria-label="Pilih warna teks nama"
                className="h-8 w-10 cursor-pointer rounded border border-[#2A2E35] bg-transparent p-0.5"
              />
              {COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => onChange({ nameColor: swatch })}
                  aria-label={`Warna Nama ${swatch}`}
                  className={`h-6 w-6 rounded-md border transition-transform hover:scale-110 ${
                    typography.nameColor.toLowerCase() === swatch.toLowerCase()
                      ? 'border-white ring-1 ring-white'
                      : 'border-white/20'
                  }`}
                  style={{ backgroundColor: swatch }}
                />
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="mb-1.5 block text-xs font-medium text-[#A1A8B5]">
                Posisi Sisi
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#0F1114] p-1">
                <button
                  type="button"
                  onClick={() => onChange({ nameSide: 'left' })}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                    typography.nameSide === 'left'
                      ? 'bg-[#252931] text-[#F4F5F7]'
                      : 'text-[#8E95A2] hover:text-[#D5D9E0]'
                  }`}
                >
                  Kiri
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ nameSide: 'right' })}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors ${
                    typography.nameSide === 'right'
                      ? 'bg-[#252931] text-[#F4F5F7]'
                      : 'text-[#8E95A2] hover:text-[#D5D9E0]'
                  }`}
                >
                  Kanan
                </button>
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-[#A1A8B5]">
                Arah Vertikal
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#0F1114] p-1">
                <button
                  type="button"
                  onClick={() => onChange({ nameDirection: 'bottom-to-top' })}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    typography.nameDirection === 'bottom-to-top'
                      ? 'bg-[#252931] text-[#F4F5F7]'
                      : 'text-[#8E95A2] hover:text-[#D5D9E0]'
                  }`}
                >
                  Naik ↑
                </button>
                <button
                  type="button"
                  onClick={() => onChange({ nameDirection: 'top-to-bottom' })}
                  className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    typography.nameDirection === 'top-to-bottom'
                      ? 'bg-[#252931] text-[#F4F5F7]'
                      : 'text-[#8E95A2] hover:text-[#D5D9E0]'
                  }`}
                >
                  Turun ↓
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="name-size-slider" className="text-[#A1A8B5]">
                  Ukuran Nama
                </label>
                <span className="font-mono text-[#D5D9E0] tabular-nums">
                  {typography.nameSize}px
                </span>
              </div>
              <input
                id="name-size-slider"
                type="range"
                min={28}
                max={96}
                step={2}
                value={typography.nameSize}
                onChange={(e) => onChange({ nameSize: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="name-offsetx-slider" className="text-[#A1A8B5]">
                  Jarak Tepi
                </label>
                <span className="font-mono text-[#D5D9E0] tabular-nums">
                  {typography.nameOffsetX}%
                </span>
              </div>
              <input
                id="name-offsetx-slider"
                type="range"
                min={4}
                max={20}
                step={1}
                value={typography.nameOffsetX}
                onChange={(e) => onChange({ nameOffsetX: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="name-posy-slider" className="text-[#A1A8B5]">
                  Posisi Atas/Bawah
                </label>
                <span className="font-mono text-[#D5D9E0] tabular-nums">
                  {typography.namePosY}%
                </span>
              </div>
              <input
                id="name-posy-slider"
                type="range"
                min={18}
                max={82}
                step={1}
                value={typography.namePosY}
                onChange={(e) => onChange({ namePosY: Number(e.target.value) })}
                className="w-full"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label htmlFor="name-spacing-slider" className="text-[#A1A8B5]">
                  Spasi Huruf
                </label>
                <span className="font-mono text-[#D5D9E0] tabular-nums">
                  {typography.nameLetterSpacing}px
                </span>
              </div>
              <input
                id="name-spacing-slider"
                type="range"
                min={0}
                max={20}
                step={1}
                value={typography.nameLetterSpacing}
                onChange={(e) =>
                  onChange({ nameLetterSpacing: Number(e.target.value) })
                }
                className="w-full"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-1">
            <label className="flex items-center gap-2 text-xs text-[#D5D9E0]">
              <input
                type="checkbox"
                checked={typography.showRole}
                onChange={(e) => onChange({ showRole: e.target.checked })}
                className="h-4 w-4 rounded border-[#2A2E35] accent-[#F2B705]"
              />
              <span>Tampilkan Jabatan (Koor / Wakil / Anggota)</span>
            </label>
            <input
              type="color"
              value={typography.roleColor}
              onChange={(e) => onChange({ roleColor: e.target.value })}
              aria-label="Warna teks jabatan"
              className="h-6 w-8 cursor-pointer rounded border border-[#2A2E35] bg-transparent p-0.5"
            />
          </div>
        </div>
      </section>

      {tagBadge && onChangeTag && (
        <>
          <hr className="border-[#22252B]" />

          <section className="space-y-3.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-[#F4F5F7]">
                Tanda # / Tag Kustom (#2026)
              </h3>
              <label className="flex items-center gap-1.5 text-xs text-[#D5D9E0]">
                <input
                  type="checkbox"
                  checked={tagBadge.enabled}
                  onChange={(e) => onChangeTag({ enabled: e.target.checked })}
                  className="h-4 w-4 rounded border-[#2A2E35] accent-[#F2B705]"
                />
                <span>Tampilkan</span>
              </label>
            </div>

            {tagBadge.enabled && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <div className="flex-1">
                    <label
                      htmlFor="custom-tag-text-input"
                      className="mb-1 block text-xs font-medium text-[#A1A8B5]"
                    >
                      Teks Tag
                    </label>
                    <input
                      id="custom-tag-text-input"
                      type="text"
                      value={tagBadge.text}
                      onChange={(e) => onChangeTag({ text: e.target.value })}
                      placeholder="#2026"
                      className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2 font-mono text-sm text-[#F4F5F7] focus:border-[#F2B705] focus:outline-none"
                    />
                  </div>
                  <div className="pt-5">
                    <input
                      type="color"
                      value={tagBadge.color}
                      onChange={(e) => onChangeTag({ color: e.target.value })}
                      aria-label="Warna teks tag"
                      className="h-9 w-10 cursor-pointer rounded border border-[#2A2E35] bg-transparent p-0.5"
                    />
                  </div>
                </div>

                <div>
                  <span className="mb-1.5 block text-xs font-medium text-[#A1A8B5]">
                    Posisi Cepat
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {TAG_POSITION_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() =>
                          onChangeTag({ posX: preset.posX, posY: preset.posY })
                        }
                        className="rounded-md border border-[#2A2E35] bg-[#0F1114] py-1.5 text-xs font-medium text-[#D5D9E0] transition-colors hover:border-[#F2B705]"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2.5">
                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <label htmlFor="tag-posx-slider" className="text-[#A1A8B5]">
                        X
                      </label>
                      <span className="font-mono text-[#D5D9E0] tabular-nums">
                        {tagBadge.posX}%
                      </span>
                    </div>
                    <input
                      id="tag-posx-slider"
                      type="range"
                      min={8}
                      max={92}
                      step={1}
                      value={tagBadge.posX}
                      onChange={(e) =>
                        onChangeTag({ posX: Number(e.target.value) })
                      }
                      className="w-full"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <label htmlFor="tag-posy-slider" className="text-[#A1A8B5]">
                        Y
                      </label>
                      <span className="font-mono text-[#D5D9E0] tabular-nums">
                        {tagBadge.posY}%
                      </span>
                    </div>
                    <input
                      id="tag-posy-slider"
                      type="range"
                      min={5}
                      max={95}
                      step={1}
                      value={tagBadge.posY}
                      onChange={(e) =>
                        onChangeTag({ posY: Number(e.target.value) })
                      }
                      className="w-full"
                    />
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-[11px]">
                      <label htmlFor="tag-size-slider" className="text-[#A1A8B5]">
                        Ukuran
                      </label>
                      <span className="font-mono text-[#D5D9E0] tabular-nums">
                        {tagBadge.size}
                      </span>
                    </div>
                    <input
                      id="tag-size-slider"
                      type="range"
                      min={20}
                      max={72}
                      step={2}
                      value={tagBadge.size}
                      onChange={(e) =>
                        onChangeTag({ size: Number(e.target.value) })
                      }
                      className="w-full"
                    />
                  </div>
                </div>

                {onApplyTagToAll && (
                  <button
                    type="button"
                    onClick={onApplyTagToAll}
                    className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2 text-xs font-medium text-[#D5D9E0] transition-colors hover:border-[#F2B705]"
                  >
                    Terapkan Tag & Lokasinya ke Semua Grid
                  </button>
                )}
              </div>
            )}
          </section>
        </>
      )}

      {onApplyToAll && (
        <div className="pt-1">
          <button
            type="button"
            onClick={onApplyToAll}
            className="w-full rounded-lg border border-[#2E333C] bg-[#1C1F26] px-4 py-2.5 text-xs font-semibold text-[#F4F5F7] transition-colors hover:border-[#F2B705]/60 hover:bg-[#232730]"
          >
            {applyLabel}
          </button>
        </div>
      )}
    </div>
  );
};
