import React, { useRef, useState } from 'react';
import { HardDrive, RotateCcw, Trash2, Upload } from 'lucide-react';
import { BackgroundFeedConfig, StudioProject } from '../types/studio';
import { formatBytes, SEED_ASSETS } from '../utils/gridLogic';

interface BackgroundManagerProps {
  project: StudioProject;
  bgImageSrc: string | null;
  mediaStats: { count: number; totalBytes: number };
  onUpdateBackground: (patch: Partial<BackgroundFeedConfig>) => void;
  onUploadBgImage: (file: File) => void;
  onRemoveBgImage: () => void;
  onRestoreSeedBg: () => void;
  onResetAllData: () => void;
}

export const BackgroundManager: React.FC<BackgroundManagerProps> = ({
  project,
  bgImageSrc,
  mediaStats,
  onUpdateBackground,
  onUploadBgImage,
  onRemoveBgImage,
  onRestoreSeedBg,
  onResetAllData,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const { background } = project;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadBgImage(file);
      e.target.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
      <div className="mb-6 border-b border-[#1E2127] pb-5">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#F4F5F7] sm:text-3xl">
          Background Feed & Penyimpanan Lokal
        </h1>
        <p className="mt-1 text-sm text-[#8E95A2]">
          Unggah gambar latar belakang utama (BG Feed) untuk menyambung otomatis di seluruh Grid 3×4 maupun slide anggota.
        </p>
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_420px]">
        {/* Left: Live Background Preview with 3x4 Cut Grid */}
        <section
          aria-label="Pratinjau Background Feed"
          className="rounded-xl border border-[#22252B] bg-[#141619] p-5"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-[#F4F5F7]">
              {background.mode === 'seamless-3x4'
                ? 'Pratinjau Potongan Seamless 3×4'
                : 'Pratinjau Background Per-Tile'}
            </h2>
            <span className="font-mono text-xs text-[#8E95A2] tabular-nums">
              {project.aspectMode === '4:5' ? 'Rasio 3×4 (4:5/tile)' : 'Rasio 3×4 (1:1/tile)'}
            </span>
          </div>

          <div className="mx-auto max-w-[460px]">
            <div
              className="relative w-full overflow-hidden rounded-lg border border-[#2A2E35]"
              style={{
                aspectRatio:
                  background.mode === 'seamless-3x4'
                    ? project.aspectMode === '4:5'
                      ? '3 / 5'
                      : '3 / 4'
                    : project.aspectMode === '4:5'
                    ? '4 / 5'
                    : '1 / 1',
                backgroundColor: background.baseColor,
              }}
            >
              {bgImageSrc ? (
                <img
                  src={bgImageSrc}
                  alt="Preview Background Feed"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                  style={{
                    filter:
                      background.blurPx > 0
                        ? `blur(${background.blurPx}px)`
                        : undefined,
                  }}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center p-6 text-center text-sm text-[#8E95A2]">
                  Menggunakan warna solid ({background.baseColor}). Unggah gambar BG Feed di panel kanan.
                </div>
              )}

              {background.scrimOpacity > 0 && (
                <div
                  className="pointer-events-none absolute inset-0"
                  style={{
                    backgroundColor: background.scrimColor,
                    opacity: background.scrimOpacity,
                  }}
                />
              )}

              {/* 3x4 Grid Cut Lines Overlay when Seamless mode is active */}
              {background.mode === 'seamless-3x4' && (
                <div className="pointer-events-none absolute inset-0 grid grid-cols-3 grid-rows-4">
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="flex items-start justify-start border border-white/20 p-2"
                    >
                      <span className="font-mono text-[11px] font-semibold text-[#F2B705]/90 tabular-nums">
                        #{String(12 - idx).padStart(2, '0')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Right: Controls & Local Storage Info */}
        <div className="space-y-6">
          <section
            aria-label="Pengaturan Background Feed"
            className="space-y-5 rounded-xl border border-[#22252B] bg-[#141619] p-5"
          >
            <div>
              <h2 className="font-display text-base font-semibold text-[#F4F5F7]">
                Gambar BG Feed
              </h2>
              <p className="mt-1 text-xs text-[#8E95A2]">
                Gambar disimpan langsung di penyimpanan lokal browser (IndexedDB) tanpa batas kompresi server.
              </p>
            </div>

            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#F2B705] px-4 py-2.5 text-xs font-semibold text-[#0B0C0E] transition-colors hover:bg-[#F7C631]"
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>Unggah BG Feed</span>
              </button>

              {background.imageId !== SEED_ASSETS.bgFeed && (
                <button
                  type="button"
                  onClick={onRestoreSeedBg}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2.5 text-xs font-medium text-[#D5D9E0] hover:border-[#3F4550]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Contoh</span>
                </button>
              )}

              {bgImageSrc && (
                <button
                  type="button"
                  onClick={onRemoveBgImage}
                  aria-label="Hapus gambar background feed"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2.5 text-xs font-medium text-[#FB7185] hover:border-[#E11D48]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Hapus</span>
                </button>
              )}
            </div>

            <div>
              <span className="mb-1.5 block text-xs font-medium text-[#A1A8B5]">
                Mode Penerapan di Grid 3×4
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-[#0F1114] p-1">
                <button
                  type="button"
                  onClick={() => onUpdateBackground({ mode: 'seamless-3x4' })}
                  className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                    background.mode === 'seamless-3x4'
                      ? 'bg-[#252931] text-[#F4F5F7]'
                      : 'text-[#8E95A2] hover:text-[#D5D9E0]'
                  }`}
                >
                  Sambung 3×4 (Puzzle)
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateBackground({ mode: 'per-tile' })}
                  className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                    background.mode === 'per-tile'
                      ? 'bg-[#252931] text-[#F4F5F7]'
                      : 'text-[#8E95A2] hover:text-[#D5D9E0]'
                  }`}
                >
                  Ulang Per-Tile
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="bg-base-color"
                  className="mb-1.5 block text-xs font-medium text-[#A1A8B5]"
                >
                  Warna Dasar
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="bg-base-color"
                    type="color"
                    value={background.baseColor}
                    onChange={(e) =>
                      onUpdateBackground({ baseColor: e.target.value })
                    }
                    className="h-8 w-10 cursor-pointer rounded border border-[#2A2E35] bg-transparent p-0.5"
                  />
                  <span className="font-mono text-xs text-[#D5D9E0]">
                    {background.baseColor.toUpperCase()}
                  </span>
                </div>
              </div>

              <div>
                <label
                  htmlFor="bg-scrim-color"
                  className="mb-1.5 block text-xs font-medium text-[#A1A8B5]"
                >
                  Warna Lapisan Overlay
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="bg-scrim-color"
                    type="color"
                    value={background.scrimColor}
                    onChange={(e) =>
                      onUpdateBackground({ scrimColor: e.target.value })
                    }
                    className="h-8 w-10 cursor-pointer rounded border border-[#2A2E35] bg-transparent p-0.5"
                  />
                  <span className="font-mono text-xs text-[#D5D9E0]">
                    {background.scrimColor.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <label htmlFor="bg-scrim-slider" className="text-[#A1A8B5]">
                    Kepekatan Overlay (agar teks jelas)
                  </label>
                  <span className="font-mono text-[#D5D9E0] tabular-nums">
                    {Math.round(background.scrimOpacity * 100)}%
                  </span>
                </div>
                <input
                  id="bg-scrim-slider"
                  type="range"
                  min={0}
                  max={85}
                  step={1}
                  value={Math.round(background.scrimOpacity * 100)}
                  onChange={(e) =>
                    onUpdateBackground({
                      scrimOpacity: Number(e.target.value) / 100,
                    })
                  }
                  className="w-full"
                />
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <label htmlFor="bg-blur-slider" className="text-[#A1A8B5]">
                    Blur Latar Halus
                  </label>
                  <span className="font-mono text-[#D5D9E0] tabular-nums">
                    {background.blurPx}px
                  </span>
                </div>
                <input
                  id="bg-blur-slider"
                  type="range"
                  min={0}
                  max={16}
                  step={1}
                  value={background.blurPx}
                  onChange={(e) =>
                    onUpdateBackground({ blurPx: Number(e.target.value) })
                  }
                  className="w-full"
                />
              </div>
            </div>
          </section>

          {/* Local Storage Status & Management */}
          <section
            aria-label="Penyimpanan Lokal Sistem"
            className="space-y-4 rounded-xl border border-[#22252B] bg-[#141619] p-5"
          >
            <div className="flex items-center gap-2.5">
              <HardDrive className="h-4 w-4 text-[#F2B705]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[#F4F5F7]">
                Penyimpanan Lokal Sistem
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 rounded-lg bg-[#0F1114] p-3.5 text-xs">
              <div>
                <div className="text-[#8E95A2]">Gambar Tersimpan</div>
                <div className="mt-1 font-mono text-base font-semibold text-[#F4F5F7] tabular-nums">
                  {mediaStats.count} file
                </div>
              </div>
              <div>
                <div className="text-[#8E95A2]">Ukuran Lokal</div>
                <div className="mt-1 font-mono text-base font-semibold text-[#F4F5F7] tabular-nums">
                  {formatBytes(mediaStats.totalBytes)}
                </div>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-[#8E95A2]">
              Semua foto cover, anggota, background feed, serta pengaturan font otomatis tersimpan di sistem lokal browser Anda. Data tetap aman saat halaman dimuat ulang.
            </p>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-4 py-2 text-xs font-medium text-[#FB7185] transition-colors hover:border-[#E11D48]"
              >
                Reset Proyek & Bersihkan Penyimpanan Lokal
              </button>
            ) : (
              <div className="space-y-2 rounded-lg border border-[#E11D48]/50 bg-[#2B151B]/50 p-3">
                <p className="text-xs text-[#FECDD3]">
                  Yakin ingin menghapus seluruh gambar unggahan lokal dan kembali ke proyek awal?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetAllData();
                      setConfirmReset(false);
                    }}
                    className="flex-1 rounded-md bg-[#E11D48] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#BE123C]"
                  >
                    Ya, Reset Sekarang
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="flex-1 rounded-md border border-[#343A45] bg-[#141619] px-3 py-1.5 text-xs font-medium text-[#D5D9E0]"
                  >
                    Batal
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
