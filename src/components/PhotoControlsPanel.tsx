import React, { useRef, useState } from 'react';
import { RotateCcw, Scissors, Trash2, Upload } from 'lucide-react';
import { PhotoDisplayMode, PhotoPlacement } from '../types/studio';
import { RemoveBgMode } from '../utils/backgroundRemover';

interface PhotoControlsPanelProps {
  label: string;
  hasPhoto: boolean;
  photo: PhotoPlacement;
  isRemovingBg?: boolean;
  onUploadFile: (file: File) => void;
  onRemovePhoto: () => void;
  onChangePlacement: (patch: Partial<PhotoPlacement>) => void;
  onRemoveBg: (tolerance: number, mode: RemoveBgMode) => void;
  onRestoreOriginalPhoto: () => void;
  onUploadPolaroidFile: (side: 'left' | 'right', file: File) => void;
  onClearPolaroidFile: (side: 'left' | 'right') => void;
}

const PHOTO_MODES: Array<{ id: PhotoDisplayMode; label: string }> = [
  { id: 'collage3', label: 'Kolase 3 Foto' },
  { id: 'framed', label: 'Frame Editorial' },
  { id: 'cutout', label: 'Cutout PNG' },
  { id: 'full', label: 'Full Bleed' },
];

export const PhotoControlsPanel: React.FC<PhotoControlsPanelProps> = ({
  label,
  hasPhoto,
  photo,
  isRemovingBg = false,
  onUploadFile,
  onRemovePhoto,
  onChangePlacement,
  onRemoveBg,
  onRestoreOriginalPhoto,
  onUploadPolaroidFile,
  onClearPolaroidFile,
}) => {
  const mainInputRef = useRef<HTMLInputElement | null>(null);
  const leftInputRef = useRef<HTMLInputElement | null>(null);
  const rightInputRef = useRef<HTMLInputElement | null>(null);

  const [tolerance, setTolerance] = useState(34);
  const [removeBgMode, setRemoveBgMode] = useState<RemoveBgMode>('edge-flood');

  const handleMainChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
      e.target.value = '';
    }
  };

  const handlePolaroidChange =
    (side: 'left' | 'right') => (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        onUploadPolaroidFile(side, file);
        e.target.value = '';
      }
    };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-[#A1A8B5]">{label}</span>
        {hasPhoto && (
          <button
            type="button"
            onClick={onRemovePhoto}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#E11D48] transition-opacity hover:opacity-80"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Hapus Foto</span>
          </button>
        )}
      </div>

      {/* Mode Selector */}
      <div>
        <span className="mb-1.5 block text-xs font-medium text-[#A1A8B5]">
          Gaya Tampilan Foto
        </span>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#0F1114] p-1">
          {PHOTO_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onChangePlacement({ mode: m.id })}
              className={`rounded-md py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                photo.mode === m.id
                  ? 'bg-[#252931] text-[#F4F5F7]'
                  : 'text-[#8E95A2] hover:text-[#D5D9E0]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main / Center Photo Upload */}
      <input
        ref={mainInputRef}
        type="file"
        accept="image/*"
        onChange={handleMainChange}
        className="hidden"
      />

      <button
        type="button"
        onClick={() => mainInputRef.current?.click()}
        className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-[#343A45] bg-[#0F1114] px-4 py-3 text-xs font-semibold text-[#D5D9E0] transition-colors hover:border-[#F2B705] hover:text-[#F4F5F7]"
      >
        <Upload className="h-4 w-4 text-[#F2B705]" aria-hidden="true" />
        <span>
          {photo.mode === 'collage3'
            ? hasPhoto
              ? 'Ganti Foto Tengah (Utama)'
              : 'Unggah Foto Tengah (Utama)'
            : hasPhoto
            ? 'Ganti Gambar dari Perangkat'
            : 'Unggah Gambar (Simpan Lokal)'}
        </span>
      </button>

      {/* Remove BG Controls (Client-Side Local Cutout) */}
      {hasPhoto && (
        <div className="space-y-3 rounded-lg border border-[#242830] bg-[#0F1114] p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#F4F5F7]">
              Hapus Latar Belakang (Remove BG)
            </span>
            {photo.bgRemoved && photo.originalImageId && (
              <button
                type="button"
                onClick={onRestoreOriginalPhoto}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A1A8B5] hover:text-[#F4F5F7]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Pulihkan Asli</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-md bg-[#16191E] p-1">
            <button
              type="button"
              onClick={() => setRemoveBgMode('edge-flood')}
              className={`rounded py-1 text-[11px] font-medium transition-colors ${
                removeBgMode === 'edge-flood'
                  ? 'bg-[#252931] text-[#F4F5F7]'
                  : 'text-[#8E95A2] hover:text-[#D5D9E0]'
              }`}
            >
              Tepi Otomatis
            </button>
            <button
              type="button"
              onClick={() => setRemoveBgMode('global-color')}
              className={`rounded py-1 text-[11px] font-medium transition-colors ${
                removeBgMode === 'global-color'
                  ? 'bg-[#252931] text-[#F4F5F7]'
                  : 'text-[#8E95A2] hover:text-[#D5D9E0]'
              }`}
            >
              Warna Serupa
            </button>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <label htmlFor="removebg-tolerance" className="text-[#8E95A2]">
                Sensitivitas Hapus BG
              </label>
              <span className="font-mono text-[#D5D9E0] tabular-nums">
                {tolerance}
              </span>
            </div>
            <input
              id="removebg-tolerance"
              type="range"
              min={12}
              max={85}
              step={2}
              value={tolerance}
              onChange={(e) => setTolerance(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <button
            type="button"
            disabled={isRemovingBg}
            onClick={() => onRemoveBg(tolerance, removeBgMode)}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#252931] px-3 py-2 text-xs font-semibold text-[#F4F5F7] transition-colors hover:bg-[#313640] disabled:opacity-60"
          >
            <Scissors className="h-3.5 w-3.5 text-[#F2B705]" aria-hidden="true" />
            <span>
              {isRemovingBg
                ? 'Menghapus Background...'
                : photo.bgRemoved
                ? 'Terapkan Ulang Remove BG'
                : 'Hapus BG Foto Tengah'}
            </span>
          </button>
        </div>
      )}

      {/* 3-Photo Polaroid Collage Extra Slots (1, 2, or 3 photos supported!) */}
      {photo.mode === 'collage3' && (
        <div className="space-y-3 rounded-lg border border-[#242830] bg-[#0F1114] p-3">
          <div>
            <div className="text-xs font-semibold text-[#F4F5F7]">
              Foto Polaroid Belakang (Total 3 Foto)
            </div>
            <p className="mt-0.5 text-[11px] leading-relaxed text-[#8E95A2]">
              Boleh unggah 1, 2, atau 3 foto berbeda. Jika slot Polaroid dibiarkan kosong, otomatis memakai foto utama.
            </p>
          </div>

          <input
            ref={leftInputRef}
            type="file"
            accept="image/*"
            onChange={handlePolaroidChange('left')}
            className="hidden"
          />
          <input
            ref={rightInputRef}
            type="file"
            accept="image/*"
            onChange={handlePolaroidChange('right')}
            className="hidden"
          />

          {/* Polaroid Left-Top */}
          <div className="space-y-2 border-t border-[#1E222A] pt-2.5">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-[#D5D9E0]">
                <input
                  type="checkbox"
                  checked={photo.showLeftPolaroid !== false}
                  onChange={(e) =>
                    onChangePlacement({ showLeftPolaroid: e.target.checked })
                  }
                  className="h-3.5 w-3.5 rounded border-[#2A2E35] accent-[#F2B705]"
                />
                <span>Polaroid Kiri Atas</span>
              </label>

              {photo.leftPolaroidImageId && (
                <button
                  type="button"
                  onClick={() => onClearPolaroidFile('left')}
                  className="text-[11px] text-[#FB7185] hover:underline"
                >
                  Ikuti Utama
                </button>
              )}
            </div>

            {photo.showLeftPolaroid !== false && (
              <button
                type="button"
                onClick={() => leftInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[#2A2E35] bg-[#16191E] px-3 py-2 text-[11px] font-medium text-[#D5D9E0] hover:border-[#F2B705]"
              >
                <Upload className="h-3.5 w-3.5 text-[#F2B705]" aria-hidden="true" />
                <span>
                  {photo.leftPolaroidImageId
                    ? 'Ganti Foto Polaroid Kiri'
                    : 'Unggah Foto ke-2 (Polaroid Kiri)'}
                </span>
              </button>
            )}
          </div>

          {/* Polaroid Right-Bottom */}
          <div className="space-y-2 border-t border-[#1E222A] pt-2.5">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-xs text-[#D5D9E0]">
                <input
                  type="checkbox"
                  checked={photo.showRightPolaroid !== false}
                  onChange={(e) =>
                    onChangePlacement({ showRightPolaroid: e.target.checked })
                  }
                  className="h-3.5 w-3.5 rounded border-[#2A2E35] accent-[#F2B705]"
                />
                <span>Polaroid Kanan Bawah</span>
              </label>

              {photo.rightPolaroidImageId && (
                <button
                  type="button"
                  onClick={() => onClearPolaroidFile('right')}
                  className="text-[11px] text-[#FB7185] hover:underline"
                >
                  Ikuti Foto Lain
                </button>
              )}
            </div>

            {photo.showRightPolaroid !== false && (
              <button
                type="button"
                onClick={() => rightInputRef.current?.click()}
                className="flex w-full items-center justify-center gap-1.5 rounded-md border border-[#2A2E35] bg-[#16191E] px-3 py-2 text-[11px] font-medium text-[#D5D9E0] hover:border-[#F2B705]"
              >
                <Upload className="h-3.5 w-3.5 text-[#F2B705]" aria-hidden="true" />
                <span>
                  {photo.rightPolaroidImageId
                    ? 'Ganti Foto Polaroid Kanan'
                    : 'Unggah Foto ke-3 (Polaroid Kanan)'}
                </span>
              </button>
            )}
          </div>

          <div className="border-t border-[#1E222A] pt-2">
            <div className="mb-1 flex items-center justify-between text-[11px]">
              <label htmlFor="polaroid-tilt-slider" className="text-[#8E95A2]">
                Kemiringan Polaroid
              </label>
              <span className="font-mono text-[#D5D9E0] tabular-nums">
                {photo.polaroidTilt ?? 9}°
              </span>
            </div>
            <input
              id="polaroid-tilt-slider"
              type="range"
              min={3}
              max={16}
              step={1}
              value={photo.polaroidTilt ?? 9}
              onChange={(e) =>
                onChangePlacement({ polaroidTilt: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>
        </div>
      )}

      {/* Placement Sliders */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <label htmlFor="photo-scale-slider" className="text-[#A1A8B5]">
              Zoom Foto
            </label>
            <span className="font-mono text-[#D5D9E0] tabular-nums">
              {Math.round(photo.scale * 100)}%
            </span>
          </div>
          <input
            id="photo-scale-slider"
            type="range"
            min={50}
            max={180}
            step={2}
            value={Math.round(photo.scale * 100)}
            onChange={(e) =>
              onChangePlacement({ scale: Number(e.target.value) / 100 })
            }
            className="w-full"
          />
        </div>

        {photo.mode === 'framed' ? (
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label htmlFor="photo-frame-slider" className="text-[#A1A8B5]">
                Lebar Frame
              </label>
              <span className="font-mono text-[#D5D9E0] tabular-nums">
                {photo.frameWidthPercent}%
              </span>
            </div>
            <input
              id="photo-frame-slider"
              type="range"
              min={48}
              max={82}
              step={1}
              value={photo.frameWidthPercent}
              onChange={(e) =>
                onChangePlacement({ frameWidthPercent: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>
        ) : (
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label htmlFor="photo-offsety-slider" className="text-[#A1A8B5]">
                Geser Vertikal
              </label>
              <span className="font-mono text-[#D5D9E0] tabular-nums">
                {photo.offsetY}%
              </span>
            </div>
            <input
              id="photo-offsety-slider"
              type="range"
              min={-35}
              max={35}
              step={1}
              value={photo.offsetY}
              onChange={(e) =>
                onChangePlacement({ offsetY: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>
        )}

        <div>
          <div className="mb-1 flex items-center justify-between text-xs">
            <label htmlFor="photo-offsetx-slider" className="text-[#A1A8B5]">
              Geser Kiri/Kanan
            </label>
            <span className="font-mono text-[#D5D9E0] tabular-nums">
              {photo.offsetX}%
            </span>
          </div>
          <input
            id="photo-offsetx-slider"
            type="range"
            min={-35}
            max={35}
            step={1}
            value={photo.offsetX}
            onChange={(e) =>
              onChangePlacement({ offsetX: Number(e.target.value) })
            }
            className="w-full"
          />
        </div>

        {photo.mode === 'framed' && (
          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <label htmlFor="photo-radius-slider" className="text-[#A1A8B5]">
                Lengkungan Sudut
              </label>
              <span className="font-mono text-[#D5D9E0] tabular-nums">
                {photo.borderRadius}px
              </span>
            </div>
            <input
              id="photo-radius-slider"
              type="range"
              min={0}
              max={48}
              step={2}
              value={photo.borderRadius}
              onChange={(e) =>
                onChangePlacement({ borderRadius: Number(e.target.value) })
              }
              className="w-full"
            />
          </div>
        )}
      </div>
    </div>
  );
};
