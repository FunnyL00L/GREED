import React, { useMemo, useRef, useState } from 'react';
import { Download, FileJson, Grid3X3, Layers, Upload } from 'lucide-react';
import { StudioProject } from '../types/studio';
import {
  getCanvasDimensions,
  getSlotsInUploadOrder,
} from '../utils/gridLogic';

interface ExportCenterProps {
  project: StudioProject;
  isExporting: boolean;
  onDownloadOverview: () => void;
  onDownloadTile: (visualIndex: number) => void;
  onDownloadAllTiles: () => void;
  onDownloadDivisionSlides: (visualIndex: number) => void;
  onDownloadMemberSlide: (visualIndex: number, memberId: string) => void;
  onExportBackupJson: () => void;
  onImportBackupJson: (file: File) => void;
}

export const ExportCenter: React.FC<ExportCenterProps> = ({
  project,
  isExporting,
  onDownloadOverview,
  onDownloadTile,
  onDownloadAllTiles,
  onDownloadDivisionSlides,
  onDownloadMemberSlide,
  onExportBackupJson,
  onImportBackupJson,
}) => {
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const orderedSlots = useMemo(
    () => getSlotsInUploadOrder(project.slots, project.gridOrderMode),
    [project.slots, project.gridOrderMode]
  );

  const [selectedDivIndex, setSelectedDivIndex] = useState<number>(
    orderedSlots[0]?.slot.slotIndex ?? 11
  );

  const activeDivision =
    project.slots[selectedDivIndex] ?? orderedSlots[0]?.slot ?? project.slots[11];
  const dims = getCanvasDimensions(project.aspectMode);

  const handleBackupFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImportBackupJson(file);
      e.target.value = '';
    }
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-[#1E2127] pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#F4F5F7] sm:text-3xl">
            Pusat Ekspor Instagram HD
          </h1>
          <p className="mt-1 text-sm text-[#8E95A2]">
            Resolusi ekspor {dims.width}×{dims.height}px PNG
            <span aria-hidden="true" className="mx-2">
              ·
            </span>
            <span>File diurutkan dari #01 untuk memudahkan upload Instagram</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onDownloadOverview}
            disabled={isExporting}
            className="inline-flex items-center gap-2 rounded-lg border border-[#2A2E35] bg-[#141619] px-4 py-2.5 text-xs font-semibold text-[#F4F5F7] transition-colors hover:border-[#F2B705] disabled:opacity-60"
          >
            <Grid3X3 className="h-4 w-4 text-[#F2B705]" aria-hidden="true" />
            <span>Unduh Preview Grid 3×4</span>
          </button>

          <button
            type="button"
            onClick={onDownloadAllTiles}
            disabled={isExporting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#F2B705] px-4 py-2.5 text-xs font-semibold text-[#0B0C0E] transition-colors hover:bg-[#F7C631] disabled:opacity-60"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Unduh Semua 12 Cover</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Left: 12 Grid Covers in Upload Order */}
        <section
          aria-label="Ekspor 12 Cover Grid"
          className="rounded-xl border border-[#22252B] bg-[#141619] p-5"
        >
          <div className="mb-4 flex items-baseline justify-between">
            <h2 className="font-display text-base font-semibold text-[#F4F5F7]">
              Cover Grid 3×4 (Urutan Upload #01 → #12)
            </h2>
            <span className="font-mono text-xs text-[#8E95A2] tabular-nums">
              12 file PNG
            </span>
          </div>

          <div className="divide-y divide-[#202329]">
            {orderedSlots.map(({ slot, gridNumber }) => (
              <div
                key={slot.id}
                className="flex items-center justify-between gap-3 py-2.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="font-mono text-xs font-semibold text-[#F2B705] tabular-nums">
                    #{String(gridNumber).padStart(2, '0')}
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-[#F4F5F7]">
                      {slot.sieName}
                    </div>
                    <div className="text-xs text-[#8E95A2] tabular-nums">
                      {slot.members.length} anggota · {slot.coverImageId ? 'Foto siap' : 'Tanpa foto cover'}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDownloadTile(slot.slotIndex)}
                  disabled={isExporting}
                  aria-label={`Unduh PNG Grid ${gridNumber} ${slot.sieName}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-1.5 text-xs font-medium text-[#D5D9E0] transition-colors hover:border-[#F2B705] hover:text-[#F2B705] disabled:opacity-50"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>PNG</span>
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Right: Division Carousel Slides & Project Backup */}
        <div className="space-y-6">
          <section
            aria-label="Ekspor Slide Anggota Divisi"
            className="rounded-xl border border-[#22252B] bg-[#141619] p-5"
          >
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#F2B705]" aria-hidden="true" />
                <h2 className="font-display text-base font-semibold text-[#F4F5F7]">
                  Slide Anggota per Divisi
                </h2>
              </div>
            </div>

            <div className="mb-4 flex flex-col gap-3 sm:flex-row">
              <label htmlFor="export-division-select" className="sr-only">
                Pilih Divisi untuk Ekspor
              </label>
              <select
                id="export-division-select"
                value={activeDivision.slotIndex}
                onChange={(e) => setSelectedDivIndex(Number(e.target.value))}
                className="flex-1 rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2 text-sm text-[#F4F5F7] focus:border-[#F2B705] focus:outline-none"
              >
                {orderedSlots.map(({ slot, gridNumber }) => (
                  <option key={slot.id} value={slot.slotIndex}>
                    #{String(gridNumber).padStart(2, '0')} — {slot.sieName} ({slot.members.length} anggota)
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => onDownloadDivisionSlides(activeDivision.slotIndex)}
                disabled={isExporting}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#252931] px-4 py-2 text-xs font-semibold text-[#F4F5F7] transition-colors hover:bg-[#313640] disabled:opacity-50 whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5 text-[#F2B705]" aria-hidden="true" />
                <span>Unduh Semua Slide ({1 + activeDivision.members.length})</span>
              </button>
            </div>

            <div className="divide-y divide-[#202329]">
              <div className="flex items-center justify-between py-2.5">
                <div>
                  <div className="text-sm font-medium text-[#F4F5F7]">
                    Slide 1 · Cover {activeDivision.sieName}
                  </div>
                  <div className="text-xs text-[#8E95A2]">Cover utama grid</div>
                </div>
                <button
                  type="button"
                  onClick={() => onDownloadTile(activeDivision.slotIndex)}
                  disabled={isExporting}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-1.5 text-xs font-medium text-[#D5D9E0] hover:border-[#F2B705] hover:text-[#F2B705]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>PNG</span>
                </button>
              </div>

              {activeDivision.members.map((member, idx) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium text-[#F4F5F7]">
                      Slide {idx + 2} · {member.name}
                    </div>
                    <div className="text-xs text-[#8E95A2]">{member.role}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onDownloadMemberSlide(activeDivision.slotIndex, member.id)
                    }
                    disabled={isExporting}
                    aria-label={`Unduh slide ${member.name}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-1.5 text-xs font-medium text-[#D5D9E0] hover:border-[#F2B705] hover:text-[#F2B705]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>PNG</span>
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* Local Backup JSON Card */}
          <section
            aria-label="Cadangan Proyek Lokal"
            className="space-y-4 rounded-xl border border-[#22252B] bg-[#141619] p-5"
          >
            <div className="flex items-center gap-2">
              <FileJson className="h-4 w-4 text-[#F2B705]" aria-hidden="true" />
              <h2 className="font-display text-base font-semibold text-[#F4F5F7]">
                Cadangkan & Pulihkan Proyek Lokal
              </h2>
            </div>

            <p className="text-xs leading-relaxed text-[#8E95A2]">
              Simpan seluruh data 12 grid, anggota, pengaturan font, dan gambar unggahan Anda ke satu file cadangan (.json) untuk dipindahkan ke perangkat lain atau disimpan sebagai arsip.
            </p>

            <input
              ref={backupInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleBackupFile}
              className="hidden"
            />

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={onExportBackupJson}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#2A2E35] bg-[#0F1114] px-4 py-2.5 text-xs font-semibold text-[#F4F5F7] transition-colors hover:border-[#F2B705]"
              >
                <Download className="h-3.5 w-3.5 text-[#F2B705]" aria-hidden="true" />
                <span>Simpan Backup (.json)</span>
              </button>

              <button
                type="button"
                onClick={() => backupInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#2A2E35] bg-[#0F1114] px-4 py-2.5 text-xs font-semibold text-[#F4F5F7] transition-colors hover:border-[#F2B705]"
              >
                <Upload className="h-3.5 w-3.5 text-[#F2B705]" aria-hidden="true" />
                <span>Muat Backup (.json)</span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
