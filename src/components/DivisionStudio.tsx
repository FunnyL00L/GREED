import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import {
  DivisionSlot,
  MemberItem,
  PhotoPlacement,
  ROLE_PRESETS,
  StudioProject,
  TagBadgeConfig,
  TypographyStyle,
} from '../types/studio';
import {
  getGridNumberFromVisualIndex,
  getSlotsInUploadOrder,
  resolveCollagePhotoIds,
  resolveTagBadge,
  resolveTypography,
} from '../utils/gridLogic';
import { RemoveBgMode } from '../utils/backgroundRemover';
import { PosterCanvas } from './PosterCanvas';
import { PhotoControlsPanel } from './PhotoControlsPanel';
import { TypographyPanel } from './TypographyPanel';

interface DivisionStudioProps {
  project: StudioProject;
  selectedSlotIndex: number;
  selectedMemberId: string | null;
  isRemovingBg: boolean;
  resolveImageSrc: (imageId: string | null) => string | null;
  onBackToGrid: () => void;
  onSelectDivision: (visualIndex: number) => void;
  onSelectMember: (memberId: string | null) => void;
  onAddMember: (visualIndex: number, name: string, role: string) => void;
  onUpdateMember: (
    visualIndex: number,
    memberId: string,
    patch: Partial<MemberItem>
  ) => void;
  onUpdateMemberPhoto: (
    visualIndex: number,
    memberId: string,
    patch: Partial<PhotoPlacement>
  ) => void;
  onUploadMemberImage: (
    visualIndex: number,
    memberId: string,
    file: File
  ) => void;
  onRemoveMemberImage: (visualIndex: number, memberId: string) => void;
  onRemoveMemberBg: (
    visualIndex: number,
    memberId: string,
    tolerance: number,
    mode: RemoveBgMode
  ) => void;
  onRestoreMemberOriginal: (visualIndex: number, memberId: string) => void;
  onUploadMemberPolaroid: (
    visualIndex: number,
    memberId: string,
    side: 'left' | 'right',
    file: File
  ) => void;
  onClearMemberPolaroid: (
    visualIndex: number,
    memberId: string,
    side: 'left' | 'right'
  ) => void;
  onDeleteMember: (visualIndex: number, memberId: string) => void;
  onMoveMember: (
    visualIndex: number,
    memberId: string,
    direction: 'up' | 'down'
  ) => void;
  onUpdateMemberTypography: (
    visualIndex: number,
    memberId: string,
    patch: Partial<TypographyStyle>
  ) => void;
  onUpdateMemberTag: (
    visualIndex: number,
    memberId: string,
    patch: Partial<TagBadgeConfig>
  ) => void;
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
  onApplyTypographyToDivision: (
    visualIndex: number,
    typography: TypographyStyle
  ) => void;
  onApplyTypographyGlobally: (typography: TypographyStyle) => void;
  onDownloadCurrentSlide: () => void;
}

export const DivisionStudio: React.FC<DivisionStudioProps> = ({
  project,
  selectedSlotIndex,
  selectedMemberId,
  isRemovingBg,
  resolveImageSrc,
  onBackToGrid,
  onSelectDivision,
  onSelectMember,
  onAddMember,
  onUpdateMember,
  onUpdateMemberPhoto,
  onUploadMemberImage,
  onRemoveMemberImage,
  onRemoveMemberBg,
  onRestoreMemberOriginal,
  onUploadMemberPolaroid,
  onClearMemberPolaroid,
  onDeleteMember,
  onMoveMember,
  onUpdateMemberTypography,
  onUpdateMemberTag,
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
  onApplyTypographyToDivision,
  onApplyTypographyGlobally,
  onDownloadCurrentSlide,
}) => {
  const [inspectorTab, setInspectorTab] = useState<'data' | 'typography'>('data');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('Koordinator');
  const [customRole, setCustomRole] = useState('');
  const [formError, setFormError] = useState('');

  const orderedDivisions = useMemo(
    () => getSlotsInUploadOrder(project.slots, project.gridOrderMode),
    [project.slots, project.gridOrderMode]
  );

  const division = project.slots[selectedSlotIndex] ?? project.slots[11];
  const gridNumber = getGridNumberFromVisualIndex(
    division.slotIndex,
    project.gridOrderMode
  );

  const activeMember =
    selectedMemberId !== null
      ? division.members.find((m) => m.id === selectedMemberId) ?? null
      : null;

  const totalSlides = 1 + division.members.length;
  const activeSlideIndex = activeMember
    ? 1 + division.members.findIndex((m) => m.id === activeMember.id)
    : 0;

  const handlePrevSlide = () => {
    if (activeSlideIndex <= 0) {
      const last = division.members[division.members.length - 1];
      onSelectMember(last ? last.id : null);
    } else if (activeSlideIndex === 1) {
      onSelectMember(null);
    } else {
      onSelectMember(division.members[activeSlideIndex - 2].id);
    }
  };

  const handleNextSlide = () => {
    if (activeSlideIndex >= totalSlides - 1) {
      onSelectMember(null);
    } else {
      onSelectMember(division.members[activeSlideIndex].id);
    }
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) {
      setFormError('Masukkan nama anggota terlebih dahulu.');
      return;
    }
    const resolvedRole =
      newRole === '__custom__' ? customRole.trim() || 'Anggota' : newRole;

    onAddMember(division.slotIndex, trimmedName, resolvedRole);
    setNewName('');
    setCustomRole('');
    setFormError('');
  };

  const activeTypography = activeMember
    ? resolveTypography(project.defaultTypography, activeMember.typographyOverride)
    : resolveTypography(project.defaultTypography, division.coverTypographyOverride);

  const activeTag = activeMember
    ? resolveTagBadge(project.defaultTag, activeMember.tagOverride)
    : resolveTagBadge(project.defaultTag, division.tagOverride);

  const bgImageSrc = resolveImageSrc(project.background.imageId);
  const activePhotoPlacement = activeMember
    ? activeMember.photo
    : division.coverPhoto;
  const activeMainImageId = activeMember
    ? activeMember.imageId
    : division.coverImageId;
  const collage = resolveCollagePhotoIds(activeMainImageId, activePhotoPlacement);

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6">
      {/* Header + Quick Division Switcher */}
      <div className="mb-5 space-y-4 border-b border-[#1E2127] pb-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <button
              type="button"
              onClick={onBackToGrid}
              className="mb-1.5 inline-flex items-center gap-1.5 text-xs font-medium text-[#8E95A2] transition-colors hover:text-[#F4F5F7]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kembali ke Grid 3×4</span>
            </button>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#F4F5F7]">
              {division.sieName || `Grid ${String(gridNumber).padStart(2, '0')}`}
            </h1>
            <p className="mt-0.5 text-sm text-[#8E95A2]">
              Posisi Grid {String(gridNumber).padStart(2, '0')}
              <span aria-hidden="true" className="mx-2">
                ·
              </span>
              <span className="tabular-nums">{division.members.length} Anggota</span>
              <span aria-hidden="true" className="mx-2">
                ·
              </span>
              <span>Kolase 3 foto Polaroid + Cutout tengah (Remove BG)</span>
            </p>
          </div>

          <button
            type="button"
            onClick={onDownloadCurrentSlide}
            className="inline-flex items-center gap-2 self-start rounded-lg border border-[#2A2E35] bg-[#141619] px-4 py-2.5 text-xs font-semibold text-[#F4F5F7] transition-colors hover:border-[#F2B705] hover:text-[#F2B705] sm:self-auto"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Unduh Slide Ini (PNG)</span>
          </button>
        </div>

        {/* Custom SIE Switcher Strip */}
        <div
          role="tablist"
          aria-label="Pilih Divisi"
          className="flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {orderedDivisions.map(({ slot, gridNumber: num }) => {
            const isCurrent = slot.slotIndex === division.slotIndex;
            return (
              <button
                key={slot.id}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                onClick={() => onSelectDivision(slot.slotIndex)}
                className={`inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isCurrent
                    ? 'border-[#F2B705] bg-[#F2B705]/10 text-[#F4F5F7]'
                    : 'border-[#22252B] bg-[#141619] text-[#8E95A2] hover:border-[#343A45] hover:text-[#D5D9E0]'
                }`}
              >
                <span className="font-mono text-[11px] text-[#F2B705] tabular-nums">
                  {String(num).padStart(2, '0')}
                </span>
                <span>{slot.sieName || 'Slot Kustom'}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3-Column Studio Workspace */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[310px_minmax(0,1fr)_400px]">
        {/* Left Column: Member Roster & Add Member Form */}
        <section
          aria-label="Daftar Anggota Divisi"
          className="rounded-xl border border-[#22252B] bg-[#141619] p-4"
        >
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-display text-sm font-semibold text-[#F4F5F7]">
              Slide Carousel Divisi
            </h2>
            <span className="font-mono text-xs text-[#8E95A2] tabular-nums">
              {totalSlides} slide
            </span>
          </div>

          {/* Slide 1: Cover Divisi */}
          <button
            type="button"
            onClick={() => onSelectMember(null)}
            className={`mb-3 flex w-full items-center justify-between rounded-lg border px-3 py-2.5 text-left transition-colors ${
              activeMember === null
                ? 'border-[#F2B705] bg-[#1E2128]'
                : 'border-[#22252B] bg-[#0F1114] hover:border-[#343A45]'
            }`}
          >
            <div className="min-w-0">
              <div className="truncate text-xs font-semibold text-[#F4F5F7]">
                Cover Grid {String(gridNumber).padStart(2, '0')}
              </div>
              <div className="truncate text-[11px] text-[#8E95A2]">
                {division.sieName || 'Tanpa Judul SIE'}
              </div>
            </div>
            <span className="shrink-0 font-mono text-[11px] text-[#F2B705]">
              Slide 1
            </span>
          </button>

          {/* Member Slides List */}
          <div
            data-testid="division-member-list"
            className="max-h-[300px] space-y-2 overflow-y-auto pr-1"
          >
            {division.members.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[#2A2E35] px-3 py-5 text-center text-xs leading-relaxed text-[#8E95A2]">
                Belum ada anggota di divisi ini. Tambahkan Koordinator, Wakil, atau Anggota sesuai kebutuhan di bawah.
              </div>
            ) : (
              division.members.map((member, idx) => {
                const isSelected = activeMember?.id === member.id;
                const thumbSrc = resolveImageSrc(
                  member.photo.originalImageId || member.imageId
                );
                return (
                  <div
                    key={member.id}
                    className={`flex items-center gap-2 rounded-lg border p-2 transition-colors ${
                      isSelected
                        ? 'border-[#F2B705] bg-[#1E2128]'
                        : 'border-[#22252B] bg-[#0F1114] hover:border-[#343A45]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectMember(member.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-md bg-[#1C1F26]">
                        {thumbSrc ? (
                          <img
                            src={thumbSrc}
                            alt={member.name}
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center font-mono text-xs text-[#6B7280]">
                            {idx + 2}
                          </div>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[#F4F5F7]">
                          {member.name}
                        </div>
                        <div className="truncate text-[11px] text-[#8E95A2]">
                          {member.role} · Slide {idx + 2}
                        </div>
                      </div>
                    </button>

                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() =>
                          onMoveMember(division.slotIndex, member.id, 'up')
                        }
                        disabled={idx === 0}
                        aria-label={`Pindahkan ${member.name} ke atas`}
                        className="rounded p-1 text-[#8E95A2] hover:bg-[#252931] hover:text-[#F4F5F7] disabled:opacity-30"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onMoveMember(division.slotIndex, member.id, 'down')
                        }
                        disabled={idx === division.members.length - 1}
                        aria-label={`Pindahkan ${member.name} ke bawah`}
                        className="rounded p-1 text-[#8E95A2] hover:bg-[#252931] hover:text-[#F4F5F7] disabled:opacity-30"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onDeleteMember(division.slotIndex, member.id)
                        }
                        aria-label={`Hapus anggota ${member.name}`}
                        className="rounded p-1 text-[#8E95A2] hover:bg-[#2B151B] hover:text-[#E11D48]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <hr className="my-4 border-[#22252B]" />

          {/* Add New Member Form */}
          <form onSubmit={handleAddSubmit} className="space-y-3" noValidate>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F5F7]">
              <UserPlus className="h-3.5 w-3.5 text-[#F2B705]" aria-hidden="true" />
              <span>Tambah Anggota Baru</span>
            </div>

            <div>
              <label
                htmlFor="add-member-name"
                className="mb-1 block text-[11px] text-[#8E95A2]"
              >
                Nama Anggota
              </label>
              <input
                id="add-member-name"
                type="text"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  if (formError) setFormError('');
                }}
                placeholder="Contoh: Ni Putu Ayu"
                className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2 text-xs text-[#F4F5F7] placeholder:text-[#5B6270] focus:border-[#F2B705] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="add-member-role"
                className="mb-1 block text-[11px] text-[#8E95A2]"
              >
                Jabatan / Peran
              </label>
              <select
                id="add-member-role"
                value={newRole}
                onChange={(e) => setNewRole(e.target.value)}
                className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2 text-xs text-[#F4F5F7] focus:border-[#F2B705] focus:outline-none"
              >
                {ROLE_PRESETS.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
                <option value="__custom__">Jabatan Lainnya...</option>
              </select>
            </div>

            {newRole === '__custom__' && (
              <div>
                <label
                  htmlFor="add-member-custom-role"
                  className="mb-1 block text-[11px] text-[#8E95A2]"
                >
                  Tulis Jabatan Khusus
                </label>
                <input
                  id="add-member-custom-role"
                  type="text"
                  value={customRole}
                  onChange={(e) => setCustomRole(e.target.value)}
                  placeholder="Contoh: Staf Desain"
                  className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2 text-xs text-[#F4F5F7] placeholder:text-[#5B6270] focus:border-[#F2B705] focus:outline-none"
                />
              </div>
            )}

            {formError && (
              <p role="alert" className="text-xs text-[#FB7185]">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#F2B705] px-4 py-2.5 text-xs font-semibold text-[#0B0C0E] transition-colors hover:bg-[#F7C631]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Tambah ke Divisi</span>
            </button>
          </form>
        </section>

        {/* Center Focal Anchor: High-Res Slide Preview Canvas */}
        <section
          aria-label="Pratinjau Slide Poster"
          className="flex flex-col items-center"
        >
          <div className="w-full max-w-[395px]">
            <div className="mb-3 flex items-center justify-between text-xs text-[#8E95A2]">
              <span>
                {activeMember
                  ? `${activeMember.role} · ${activeMember.name}`
                  : `Cover Divisi · ${division.sieName || 'Slot Kustom'}`}
              </span>
              <span className="font-mono tabular-nums">
                Slide {activeSlideIndex + 1} / {totalSlides}
              </span>
            </div>

            <div className="relative overflow-hidden rounded-xl border border-[#262A32] bg-[#08090B] shadow-2xl">
              <PosterCanvas
                aspectMode={project.aspectMode}
                background={project.background}
                bgImageSrc={bgImageSrc}
                visualIndex={division.slotIndex}
                sieText={division.sieName}
                verticalNameText={
                  activeMember ? activeMember.name : division.coverVerticalText
                }
                roleText={
                  activeMember ? activeMember.role : division.coverRoleLabel
                }
                showPhoto={activeMember ? true : division.showPhoto}
                photoSrc={resolveImageSrc(collage.centerId)}
                leftPolaroidSrc={resolveImageSrc(collage.leftId)}
                rightPolaroidSrc={resolveImageSrc(collage.rightId)}
                photo={activePhotoPlacement}
                typography={activeTypography}
                tagBadge={activeTag}
                isSeamlessTile={activeMember === null}
              />
            </div>

            {/* Carousel Navigation Strip */}
            <div className="mt-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={handlePrevSlide}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#22252B] bg-[#141619] px-3.5 py-2 text-xs font-medium text-[#D5D9E0] transition-colors hover:border-[#343A45]"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Sebelumnya</span>
              </button>

              <div className="flex items-center gap-1.5">
                {Array.from({ length: totalSlides }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Lihat Slide ${idx + 1}`}
                    onClick={() =>
                      onSelectMember(
                        idx === 0 ? null : division.members[idx - 1].id
                      )
                    }
                    className={`h-2 rounded-full transition-all ${
                      idx === activeSlideIndex
                        ? 'w-6 bg-[#F2B705]'
                        : 'w-2 bg-[#343A45] hover:bg-[#5B6270]'
                    }`}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={handleNextSlide}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#22252B] bg-[#141619] px-3.5 py-2 text-xs font-medium text-[#D5D9E0] transition-colors hover:border-[#343A45]"
              >
                <span>Berikutnya</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>

        {/* Right Inspector: Member Data / Photo & Typography */}
        <aside
          aria-label="Editor Slide Anggota"
          className="rounded-xl border border-[#22252B] bg-[#141619] p-5"
        >
          <div
            role="tablist"
            aria-label="Mode Editor Slide"
            className="grid grid-cols-2 gap-1 rounded-lg bg-[#0F1114] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={inspectorTab === 'data'}
              onClick={() => setInspectorTab('data')}
              className={`rounded-md py-2 text-xs font-semibold transition-colors ${
                inspectorTab === 'data'
                  ? 'bg-[#252931] text-[#F4F5F7]'
                  : 'text-[#8E95A2] hover:text-[#D5D9E0]'
              }`}
            >
              {activeMember ? 'Foto & Data Anggota' : 'Foto & Data Cover'}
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

          <div className="mt-5 max-h-[calc(100vh-280px)] space-y-5 overflow-y-auto pr-1">
            {inspectorTab === 'data' ? (
              activeMember ? (
                <>
                  <div className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="edit-member-name"
                        className="mb-1.5 block text-xs font-medium text-[#A1A8B5]"
                      >
                        Nama Anggota (Teks Vertikal)
                      </label>
                      <input
                        id="edit-member-name"
                        type="text"
                        value={activeMember.name}
                        onChange={(e) =>
                          onUpdateMember(division.slotIndex, activeMember.id, {
                            name: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2.5 text-sm font-medium text-[#F4F5F7] focus:border-[#F2B705] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="edit-member-role"
                        className="mb-1.5 block text-xs font-medium text-[#A1A8B5]"
                      >
                        Jabatan / Peran
                      </label>
                      <input
                        id="edit-member-role"
                        type="text"
                        value={activeMember.role}
                        onChange={(e) =>
                          onUpdateMember(division.slotIndex, activeMember.id, {
                            role: e.target.value,
                          })
                        }
                        placeholder="Koordinator / Wakil / Anggota"
                        className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2 text-sm text-[#F4F5F7] focus:border-[#F2B705] focus:outline-none"
                      />
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {['Koordinator', 'Wakil Koordinator', 'Anggota'].map(
                          (preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() =>
                                onUpdateMember(
                                  division.slotIndex,
                                  activeMember.id,
                                  { role: preset }
                                )
                              }
                              className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                                activeMember.role === preset
                                  ? 'border-[#F2B705] bg-[#F2B705]/15 text-[#F2B705]'
                                  : 'border-[#2A2E35] bg-[#0F1114] text-[#8E95A2] hover:text-[#F4F5F7]'
                              }`}
                            >
                              {preset}
                            </button>
                          )
                        )}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="edit-division-sie-name"
                        className="mb-1.5 block text-xs font-medium text-[#A1A8B5]"
                      >
                        Teks SIE / Divisi di Belakang (Horisontal)
                      </label>
                      <input
                        id="edit-division-sie-name"
                        type="text"
                        value={division.sieName}
                        onChange={(e) =>
                          onUpdateSlot(division.slotIndex, {
                            sieName: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2 text-sm text-[#F4F5F7] focus:border-[#F2B705] focus:outline-none"
                      />
                    </div>
                  </div>

                  <hr className="border-[#22252B]" />

                  <PhotoControlsPanel
                    label={`Foto ${activeMember.name}`}
                    hasPhoto={Boolean(activeMember.imageId)}
                    photo={activeMember.photo}
                    isRemovingBg={isRemovingBg}
                    onUploadFile={(file) =>
                      onUploadMemberImage(
                        division.slotIndex,
                        activeMember.id,
                        file
                      )
                    }
                    onRemovePhoto={() =>
                      onRemoveMemberImage(division.slotIndex, activeMember.id)
                    }
                    onChangePlacement={(patch) =>
                      onUpdateMemberPhoto(
                        division.slotIndex,
                        activeMember.id,
                        patch
                      )
                    }
                    onRemoveBg={(tolerance, mode) =>
                      onRemoveMemberBg(
                        division.slotIndex,
                        activeMember.id,
                        tolerance,
                        mode
                      )
                    }
                    onRestoreOriginalPhoto={() =>
                      onRestoreMemberOriginal(division.slotIndex, activeMember.id)
                    }
                    onUploadPolaroidFile={(side, file) =>
                      onUploadMemberPolaroid(
                        division.slotIndex,
                        activeMember.id,
                        side,
                        file
                      )
                    }
                    onClearPolaroidFile={(side) =>
                      onClearMemberPolaroid(
                        division.slotIndex,
                        activeMember.id,
                        side
                      )
                    }
                  />
                </>
              ) : (
                <>
                  <div className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="cover-sie-input"
                        className="mb-1.5 block text-xs font-medium text-[#A1A8B5]"
                      >
                        Nama SIE / Divisi Kustom (Horisontal Belakang)
                      </label>
                      <input
                        id="cover-sie-input"
                        type="text"
                        value={division.sieName}
                        onChange={(e) =>
                          onUpdateSlot(division.slotIndex, {
                            sieName: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2.5 text-sm font-medium text-[#F4F5F7] focus:border-[#F2B705] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="cover-vertical-input"
                        className="mb-1.5 block text-xs font-medium text-[#A1A8B5]"
                      >
                        Teks Vertikal Cover
                      </label>
                      <input
                        id="cover-vertical-input"
                        type="text"
                        value={division.coverVerticalText}
                        onChange={(e) =>
                          onUpdateSlot(division.slotIndex, {
                            coverVerticalText: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-3 py-2 text-sm text-[#F4F5F7] focus:border-[#F2B705] focus:outline-none"
                      />
                    </div>
                  </div>

                  <hr className="border-[#22252B]" />

                  <PhotoControlsPanel
                    label="Foto Cover Divisi"
                    hasPhoto={Boolean(division.coverImageId)}
                    photo={division.coverPhoto}
                    isRemovingBg={isRemovingBg}
                    onUploadFile={(file) =>
                      onUploadCoverImage(division.slotIndex, file)
                    }
                    onRemovePhoto={() => onRemoveCoverImage(division.slotIndex)}
                    onChangePlacement={(patch) =>
                      onUpdateSlotPhoto(division.slotIndex, patch)
                    }
                    onRemoveBg={(tolerance, mode) =>
                      onRemoveCoverBg(division.slotIndex, tolerance, mode)
                    }
                    onRestoreOriginalPhoto={() =>
                      onRestoreCoverOriginal(division.slotIndex)
                    }
                    onUploadPolaroidFile={(side, file) =>
                      onUploadCoverPolaroid(division.slotIndex, side, file)
                    }
                    onClearPolaroidFile={(side) =>
                      onClearCoverPolaroid(division.slotIndex, side)
                    }
                  />
                </>
              )
            ) : (
              <div className="space-y-3">
                <TypographyPanel
                  typography={activeTypography}
                  onChange={(patch) => {
                    if (activeMember) {
                      onUpdateMemberTypography(
                        division.slotIndex,
                        activeMember.id,
                        patch
                      );
                    } else {
                      onUpdateSlotTypography(division.slotIndex, patch);
                    }
                  }}
                  tagBadge={activeTag}
                  onChangeTag={(patch) => {
                    if (activeMember) {
                      onUpdateMemberTag(
                        division.slotIndex,
                        activeMember.id,
                        patch
                      );
                    } else {
                      onUpdateSlotTag(division.slotIndex, patch);
                    }
                  }}
                  onApplyTagToAll={() => onApplyTagGlobally(activeTag)}
                  onApplyToAll={() =>
                    onApplyTypographyToDivision(
                      division.slotIndex,
                      activeTypography
                    )
                  }
                  applyLabel="Terapkan Font ke Semua Slide Divisi Ini"
                />
                <button
                  type="button"
                  onClick={() => onApplyTypographyGlobally(activeTypography)}
                  className="w-full rounded-lg border border-[#2A2E35] bg-[#0F1114] px-4 py-2 text-xs font-medium text-[#A1A8B5] transition-colors hover:border-[#F2B705]/50 hover:text-[#F4F5F7]"
                >
                  Terapkan ke Seluruh Feed 3×4 & Semua Anggota
                </button>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
