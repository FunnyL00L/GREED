import React, { useState } from 'react';
import { ArrowRight, Download, Eye, EyeOff, Users } from 'lucide-react';
import {
  AspectMode,
  DivisionSlot,
  GridOrderMode,
  PhotoPlacement,
  StudioProject,
  TagBadgeConfig,
  TypographyStyle,
} from '../types/studio';
import {
  getGridNumberFromVisualIndex,
  resolveCollagePhotoIds,
  resolveTagBadge,
  resolveTypography,
} from '../utils/gridLogic';
import { RemoveBgMode } from '../utils/backgroundRemover';
import { PosterCanvas } from './PosterCanvas';
import { PhotoControlsPanel } from './PhotoControlsPanel';
import { TypographyPanel } from './TypographyPanel';

interface GridWorkspaceProps {
  project: StudioProject;
  selectedSlotIndex: number;
  isRemovingBg: boolean;
  resolveImageSrc: (imageId: string | null) => string | null;
  storageSummary: string;
  onSelectSlot: (visualIndex: number) => void;
  onOpenDivision: (visualIndex: number) => void;
  onUpdateSlot: (visualIndex: number, patch: Partial<DivisionSlot>) => void;
  onUpdateSlotPhoto: (visualIndex: number, patch: Partial<PhotoPlacement>) => void;
  onUploadCoverImage: (visualIndex: number, file: File) => void;
  onRemoveCoverImage: (visualIndex: number) => void;
  onRemoveCoverBg: (
    visualIndex: number,
    tolerance: number,
    mode: RemoveBgMode
  ) => void;
  onRestoreCoverOriginal: (visualIndex: number) => void;
  onUploadCoverPolaroid: (
    visualIndex: number,
    side: 'left' | 'right',
    file: File
  ) => void;
  onClearCoverPolaroid: (visualIndex: number, side: 'left' | 'right') => void;
  onUpdateSlotTypography: (
    visualIndex: number,
    patch: Partial<TypographyStyle>
  ) => void;
  onUpdateSlotTag: (visualIndex: number, patch: Partial<TagBadgeConfig>) => void;
  onApplyTagGlobally: (tag: TagBadgeConfig) => void;
  onApplyTypographyGlobally: (typography: TypographyStyle) => void;
  onChangeAspectMode: (mode: AspectMode) => void;
  onChangeGridOrder: (mode: GridOrderMode) => void;
  onToggleGridOverlay: () => void;
  onDownloadTilePng: (visualIndex: number) => void;
}

export const GridWorkspace: React.FC<GridWorkspaceProps> = ({
  project,
  selectedSlotIndex,
  isRemovingBg,
  resolveImageSrc,
  storageSummary,
  onSelectSlot,
  onOpenDivision,
  onUpdateSlot,
  onUpdateSlotPhoto,
  onUploadCoverImage,
  onRemoveCoverImage,
  onRemoveCoverBg,
  onRestoreCoverOriginal,
  onUploadCoverPolaroid,
  onClearCoverPolaroid,
  onUpdateSlotTypography,
  onUpdateSlotTag,
  onApplyTagGlobally,
  onApplyTypographyGlobally,
  onChangeAspectMode,
  onChangeGridOrder,
  onToggleGridOverlay,
  onDownloadTilePng,
}) => {
  const [inspectorTab, setInspectorTab] = useState<'content' | 'typography'>(
    'content'
  );

  const selectedSlot = project.slots[selectedSlotIndex] ?? project.slots[11];
  const selectedGridNum = getGridNumberFromVisualIndex(
    selectedSlot.slotIndex,
    project.gridOrderMode
  );
  const selectedTypography = resolveTypography(
    project.defaultTypography,
    selectedSlot.coverTypographyOverride
  );
  const selectedTag = resolveTagBadge(
    project.defaultTag,
    selectedSlot.tagOverride
  );
  const bgImageSrc = resolveImageSrc(project.background.imageId);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
      {/* Compact Workspace Header Bar */}
      <div className="mb-5 flex flex-col justify-between gap-3 border-b border-[#1E2127] pb-4 lg:flex-row lg:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F4F5F7]">
            Grid Feed Instagram 3×4
          </h1>
          <p className="mt-1 text-sm text-[#8E95A2]">
            Urutan Grid #1 dari bawah hingga #12 paling atas
            <span aria-hidden="true" className="mx-2">
              ·
            </span>
            <span>{storageSummary}</span>
          </p>
        </div>

        {/* Workspace Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Aspect Ratio Segmented Control */}
          <div
            role="group"
            aria-label="Rasio Feed"
            className="flex items-center rounded-lg border border-[#22252B] bg-[#141619] p-1"
          >
            <button
              type="button"
              onClick={() => onChangeAspectMode('4:5')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                project.aspectMode === '4:5'
                  ? 'bg-[#252931] text-[#F4F5F7]'
                  : 'text-[#8E95A2] hover:text-[#D5D9E0]'
              }`}
            >
              4:5 Portrait
            </button>
            <button
              type="button"
              onClick={() => onChangeAspectMode('1:1')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                project.aspectMode === '1:1'
                  ? 'bg-[#252931] text-[#F4F5F7]'
                  : 'text-[#8E95A2] hover:text-[#D5D9E0]'
              }`}
            >
              1:1 Square
            </button>
          </div>

          {/* Grid Order Segmented Control */}
          <div
            role="group"
            aria-label="Urutan Nomor Grid"
            className="flex items-center rounded-lg border border-[#22252B] bg-[#141619] p-1"
          >
            <button
              type="button"
              onClick={() => onChangeGridOrder('ig-bottom-right')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                project.gridOrderMode === 'ig-bottom-right'
                  ? 'bg-[#252931] text-[#F4F5F7]'
                  : 'text-[#8E95A2] hover:text-[#D5D9E0]'
              }`}
            >
              Urutan Upload IG (#1 Kanan-Bawah)
            </button>
            <button
              type="button"
              onClick={() => onChangeGridOrder('bottom-left')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                project.gridOrderMode === 'bottom-left'
                  ? 'bg-[#252931] text-[#F4F5F7]'
                  : 'text-[#8E95A2] hover:text-[#D5D9E0]'
              }`}
            >
              #1 Kiri-Bawah
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleGridOverlay}
            className="inline-flex items-center gap-2 rounded-lg border border-[#22252B] bg-[#141619] px-3 py-2 text-xs font-medium text-[#D5D9E0] transition-colors hover:border-[#343A45] whitespace-nowrap"
          >
            {project.showGridOverlay ? (
              <Eye className="h-3.5 w-3.5 text-[#F2B705]" aria-hidden="true" />
            ) : (
              <EyeOff className="h-3.5 w-3.5 text-[#8E95A2]" aria-hidden="true" />
            )}
            <span>Panduan Urutan</span>
          </button>
        </div>
      </div>

      {/* Main Split: Focal 3x4 Grid Canvas + Right Inspector */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_410px] xl:grid-cols-[minmax(0,1fr)_440px]">
        {/* Left/Center Focal Anchor: 3x4 Instagram Feed Canvas */}
        <section
          aria-label="Pratinjau Grid 3 kali 4"
          className="flex flex-col items-center"
        >
          <div className="w-full max-w-[520px]">
            <div className="mb-3 flex items-center justify-between text-xs text-[#8E95A2]">
              <span>Paling Atas (Grid 12)</span>
              <span>Klik grid untuk edit · Klik dua kali untuk buka divisi</span>
            </div>

            {/* The 3x4 Seamless Instagram Grid */}
            <div
              data-testid="instagram-grid-3x4"
              className="grid grid-cols-3 gap-[3px] rounded-xl border border-[#22252B] bg-[#060708] p-[3px]"
            >
              {project.slots.map((slot) => {
                const gridNum = getGridNumberFromVisualIndex(
                  slot.slotIndex,
                  project.gridOrderMode
                );
                const isSelected = slot.slotIndex === selectedSlotIndex;
                const slotTypography = resolveTypography(
                  project.defaultTypography,
                  slot.coverTypographyOverride
                );
                const slotTag = resolveTagBadge(
                  project.defaultTag,
                  slot.tagOverride
                );
                const collage = resolveCollagePhotoIds(
                  slot.coverImageId,
                  slot.coverPhoto
                );

                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => onSelectSlot(slot.slotIndex)}
                    onDoubleClick={() => onOpenDivision(slot.slotIndex)}
                    aria-label={`Grid ${gridNum}: ${slot.sieName || 'Tanpa Judul'}`}
                    aria-pressed={isSelected}
                    className={`group relative block w-full overflow-hidden text-left transition-all focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-[#F2B705] ${
                      isSelected
                        ? 'z-10 ring-2 ring-[#F2B705]'
                        : 'hover:ring-1 hover:ring-white/40'
                    }`}
                  >
                    <PosterCanvas
                      aspectMode={project.aspectMode}
                      background={project.background}
                      bgImageSrc={bgImageSrc}
                      visualIndex={slot.slotIndex}
                      sieText={slot.sieName}
                      verticalNameText={slot.coverVerticalText}
                      roleText={slot.coverRoleLabel}
                      showPhoto={slot.showPhoto}
                      photoSrc={resolveImageSrc(collage.centerId)}
                      leftPolaroidSrc={resolveImageSrc(collage.leftId)}
                      rightPolaroidSrc={resolveImageSrc(collage.rightId)}
                      photo={slot.coverPhoto}
                      typography={slotTypography}
                      tagBadge={slotTag}
                      isSeamlessTile={true}
                    />

                    {/* Optional Editor-Only Upload Order Guide (off by default; never shows member clutter) */}
                    {project.showGridOverlay && (
                      <div className="pointer-events-none absolute right-2 bottom-2 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#F2B705] tabular-nums">
                        Upload {String(gridNum).padStart(2, '0')}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-3 flex items-center justify-between text-xs text-[#8E95A2]">
              <span>
                {project.gridOrderMode === 'ig-bottom-right'
                  ? 'Upload pertama ke Instagram dimulai dari Grid 01 (Kanan-Bawah)'
                  : 'Grid 01 berada di pojok Kiri-Bawah hingga Grid 12 Kanan-Atas'}
              </span>
              <span className="font-mono tabular-nums">12 Slot · 3×4</span>
            </div>
          </div>
        </section>

        {/* Right Structural Inspector Panel */}
        <aside
          aria-label="Editor Slot Grid"
          className="rounded-xl border border-[#22252B] bg-[#141619] p-5 lg:sticky lg:top-20"
        >
          {/* Selected Slot Summary */}
          <div className="flex items-start justify-between gap-3 border-b border-[#22252B] pb-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-[#8E95A2]">
                <span className="font-mono font-semibold text-[#F2B705] tabular-nums">
                  Posisi Grid {String(selectedGridNum).padStart(2, '0')}
                </span>
                <span aria-hidden="true">·</span>
                <span>{selectedSlot.showPhoto ? 'Dengan Foto' : 'Tanpa Foto'}</span>
              </div>
              <h2 className="mt-1 truncate font-display text-xl font-bold text-[#F4F5F7]">
                {selectedSlot.sieName || 'Slot Kustom'}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onDownloadTilePng(selectedSlot.slotIndex)}
              aria-label={`Unduh PNG Grid ${selectedGridNum}`}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#2A2E35] bg-[#1C1F26] text-[#D5D9E0] transition-colors hover:border-[#F2B705] hover:text-[#F2B705]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Primary Action: Open Division Members Studio */}
          <div className="mt-4">
            <button
              type="button"
              onClick={() => onOpenDivision(selectedSlot.slotIndex)}
              className="flex w-full items-center justify-between rounded-lg bg-[#F2B705] px-4 py-3 text-sm font-semibold text-[#0B0C0E] transition-colors hover:bg-[#F7C631]"
            >
              <span className="inline-flex items-center gap-2">
                <Users className="h-4 w-4" aria-hidden="true" />
                <span>
                  {selectedSlot.members.length > 0
                    ? `Kelola Anggota Divisi (${selectedSlot.members.length})`
                    : 'Tambah / Kelola Anggota Divisi'}
                </span>
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Inspector Sub-Tabs */}
          <div
            role="tablist"
            aria-label="Pengaturan Grid"
            className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-[#0F1114] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={inspectorTab === 'content'}
              onClick={() => setInspectorTab('content')}
              className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                inspectorTab === 'content'
                  ? 'bg-[#252931] text-[#F4F5F7]'
                  : 'text-[#8E95A2] hover:text-[#D5D9E0]'
              }`}
            >
              SIE & Foto Grid
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inspectorTab === 'typography'}
              onClick={() => setInspectorTab('typography')}
              className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                inspectorTab === 'typography'
                  ? 'bg-[#252931] text-[#F4F5F7]'
                  : 'text-[#8E95A2] hover:text-[#D5D9E0]'
              }`}
            >
              Font, Warna & #2026
            </button>
          </div>

          <div className="mt-5 max-h-[calc(100vh-310px)] space-y-5 overflow-y-auto pr-1">
            {inspectorTab === 'content' ? (
              <>
                <div className="space-y-3.5">
                  <div>
                    <label
                      htmlFor="grid-sie-name-input"
                      className="mb-1.5 block text-xs font-medium text-[#A1A8B5]"
                    >
                      Nama SIE / Divisi Kustom (Horisontal Belakang)
                    </label>
                    <input
                      id="grid-sie-name-input"
                      type="text"
                      value={selectedSlot.sieName}
                      onChange={(e) =>
                        onUpdateSlot(selectedSlot.slotIndex, {
                          sieName: e.target.value,
                        })
                      }
                      placeholder="Kosongkan jika tidak perlu teks SIE"
                      className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2.5 text-sm font-medium text-[#F4F5F7] placeholder:text-[#5B6270] focus:border-[#F2B705] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="grid-vertical-label-input"
                      className="mb-1.5 block text-xs font-medium text-[#A1A8B5]"
                    >
                      Teks Vertikal Cover (Samping · Opsional)
                    </label>
                    <input
                      id="grid-vertical-label-input"
                      type="text"
                      value={selectedSlot.coverVerticalText}
                      onChange={(e) =>
                        onUpdateSlot(selectedSlot.slotIndex, {
                          coverVerticalText: e.target.value,
                        })
                      }
                      placeholder="Kosongkan jika tidak perlu teks vertikal"
                      className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2 text-sm text-[#F4F5F7] placeholder:text-[#5B6270] focus:border-[#F2B705] focus:outline-none"
                    />
                  </div>

                  {/* Checkbox: Grid Tanpa Gambar */}
                  <div className="rounded-lg border border-[#242830] bg-[#0F1114] px-3.5 py-3">
                    <label className="flex cursor-pointer items-center justify-between gap-3 text-xs font-medium text-[#F4F5F7]">
                      <span>Grid ini tanpa gambar (hanya Background & Teks)</span>
                      <input
                        type="checkbox"
                        checked={!selectedSlot.showPhoto}
                        onChange={(e) =>
                          onUpdateSlot(selectedSlot.slotIndex, {
                            showPhoto: !e.target.checked,
                          })
                        }
                        className="h-4 w-4 rounded border-[#2A2E35] accent-[#F2B705]"
                      />
                    </label>
                  </div>
                </div>

                {selectedSlot.showPhoto && (
                  <>
                    <hr className="border-[#22252B]" />
                    <PhotoControlsPanel
                      label="Gambar Cover Grid"
                      hasPhoto={Boolean(selectedSlot.coverImageId)}
                      photo={selectedSlot.coverPhoto}
                      isRemovingBg={isRemovingBg}
                      onUploadFile={(file) =>
                        onUploadCoverImage(selectedSlot.slotIndex, file)
                      }
                      onRemovePhoto={() =>
                        onRemoveCoverImage(selectedSlot.slotIndex)
                      }
                      onChangePlacement={(patch) =>
                        onUpdateSlotPhoto(selectedSlot.slotIndex, patch)
                      }
                      onRemoveBg={(tolerance, mode) =>
                        onRemoveCoverBg(selectedSlot.slotIndex, tolerance, mode)
                      }
                      onRestoreOriginalPhoto={() =>
                        onRestoreCoverOriginal(selectedSlot.slotIndex)
                      }
                      onUploadPolaroidFile={(side, file) =>
                        onUploadCoverPolaroid(
                          selectedSlot.slotIndex,
                          side,
                          file
                        )
                      }
                      onClearPolaroidFile={(side) =>
                        onClearCoverPolaroid(selectedSlot.slotIndex, side)
                      }
                    />
                  </>
                )}
              </>
            ) : (
              <TypographyPanel
                typography={selectedTypography}
                onChange={(patch) =>
                  onUpdateSlotTypography(selectedSlot.slotIndex, patch)
                }
                tagBadge={selectedTag}
                onChangeTag={(patch) =>
                  onUpdateSlotTag(selectedSlot.slotIndex, patch)
                }
                onApplyTagToAll={() => onApplyTagGlobally(selectedTag)}
                onApplyToAll={() => onApplyTypographyGlobally(selectedTypography)}
                applyLabel="Terapkan Font & Warna ke Seluruh Feed"
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
