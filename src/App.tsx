import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveNavTab,
  AspectMode,
  BackgroundFeedConfig,
  DivisionSlot,
  GridOrderMode,
  MemberItem,
  PhotoPlacement,
  StudioProject,
  TagBadgeConfig,
  TypographyStyle,
} from './types/studio';
import {
  buildExportFilename,
  createMember,
  createSeedProject,
  formatBytes,
  getGridNumberFromVisualIndex,
  getSlotsInUploadOrder,
  migrateProject,
  resolveCollagePhotoIds,
  resolveTagBadge,
  resolveTypography,
  SEED_ASSETS,
} from './utils/gridLogic';
import {
  removeImageBackgroundToBlob,
  RemoveBgMode,
} from './utils/backgroundRemover';
import {
  clearAllLocalData,
  createProjectBackupJson,
  deleteMedia,
  getAllMediaMap,
  isLocalMediaKey,
  loadProjectState,
  restoreProjectBackupJson,
  saveMediaFile,
  saveProjectState,
} from './utils/localStorageDb';
import {
  renderFullGridOverviewCanvas,
  renderPosterToCanvas,
  triggerCanvasDownload,
} from './utils/canvasExporter';
import { TopBar } from './components/TopBar';
import { GridWorkspace } from './components/GridWorkspace';
import { DivisionStudio } from './components/DivisionStudio';
import { BackgroundManager } from './components/BackgroundManager';
import { ExportCenter } from './components/ExportCenter';

export default function App() {
  const [project, setProject] = useState<StudioProject>(() => createSeedProject());
  const [mediaMap, setMediaMap] = useState<Record<string, string>>({});
  const [mediaStats, setMediaStats] = useState({ count: 0, totalBytes: 0 });
  const [isHydrated, setIsHydrated] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveNavTab>('grid');
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(11);
  const [selectedMemberId, setSelectedMemberId] = useState<string | null>(null);

  const [isExporting, setIsExporting] = useState(false);
  const [isRemovingBg, setIsRemovingBg] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const showNotice = useCallback((message: string) => {
    setNotice(message);
    if (noticeTimerRef.current) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, 3200);
  }, []);

  // Hydrate locally persisted project & media from IndexedDB / localStorage
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [savedProject, storedMedia] = await Promise.all([
          loadProjectState(),
          getAllMediaMap(),
        ]);
        if (!active) return;
        if (savedProject) {
          setProject(migrateProject(savedProject));
        }
        setMediaMap(storedMedia.mediaMap);
        setMediaStats({
          count: storedMedia.count,
          totalBytes: storedMedia.totalBytes,
        });
      } finally {
        if (active) setIsHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Auto-save project state locally whenever modified
  useEffect(() => {
    if (!isHydrated) return;
    const timer = window.setTimeout(() => {
      saveProjectState(project).catch(() => {});
    }, 180);
    return () => window.clearTimeout(timer);
  }, [project, isHydrated]);

  const resolveImageSrc = useCallback(
    (imageId: string | null | undefined): string | null => {
      if (!imageId) return null;
      if (isLocalMediaKey(imageId)) {
        return mediaMap[imageId] ?? null;
      }
      return imageId;
    },
    [mediaMap]
  );

  const refreshMediaStats = useCallback(async () => {
    const stored = await getAllMediaMap();
    setMediaMap(stored.mediaMap);
    setMediaStats({ count: stored.count, totalBytes: stored.totalBytes });
  }, []);

  const uploadLocalImage = useCallback(async (file: File | Blob): Promise<string> => {
    const saved = await saveMediaFile(file);
    setMediaMap((prev) => ({ ...prev, [saved.mediaId]: saved.dataUrl }));
    setMediaStats((prev) => ({
      count: prev.count + 1,
      totalBytes: prev.totalBytes + saved.sizeBytes,
    }));
    return saved.mediaId;
  }, []);

  // Slot updates
  const handleUpdateSlot = useCallback(
    (visualIndex: number, patch: Partial<DivisionSlot>) => {
      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.slotIndex === visualIndex ? { ...slot, ...patch } : slot
        ),
      }));
    },
    []
  );

  const handleUpdateSlotPhoto = useCallback(
    (visualIndex: number, patch: Partial<PhotoPlacement>) => {
      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.slotIndex === visualIndex
            ? { ...slot, coverPhoto: { ...slot.coverPhoto, ...patch } }
            : slot
        ),
      }));
    },
    []
  );

  const handleUploadCoverImage = useCallback(
    async (visualIndex: number, file: File) => {
      try {
        const previousId = project.slots[visualIndex]?.coverImageId;
        const previousOrig = project.slots[visualIndex]?.coverPhoto.originalImageId;
        const mediaId = await uploadLocalImage(file);
        setProject((prev) => ({
          ...prev,
          slots: prev.slots.map((slot) =>
            slot.slotIndex === visualIndex
              ? {
                  ...slot,
                  showPhoto: true,
                  coverImageId: mediaId,
                  coverPhoto: {
                    ...slot.coverPhoto,
                    originalImageId: null,
                    bgRemoved: false,
                  },
                }
              : slot
          ),
        }));
        if (isLocalMediaKey(previousId)) {
          deleteMedia(previousId).then(refreshMediaStats).catch(() => {});
        }
        if (isLocalMediaKey(previousOrig) && previousOrig !== previousId) {
          deleteMedia(previousOrig).then(refreshMediaStats).catch(() => {});
        }
        showNotice('Gambar cover disimpan di sistem lokal.');
      } catch {
        showNotice('Gagal membaca file gambar.');
      }
    },
    [project.slots, uploadLocalImage, refreshMediaStats, showNotice]
  );

  const handleRemoveCoverImage = useCallback(
    (visualIndex: number) => {
      const slot = project.slots[visualIndex];
      const idsToDelete = [
        slot?.coverImageId,
        slot?.coverPhoto.originalImageId,
      ];
      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((s) =>
          s.slotIndex === visualIndex
            ? {
                ...s,
                coverImageId: null,
                coverPhoto: {
                  ...s.coverPhoto,
                  originalImageId: null,
                  bgRemoved: false,
                },
              }
            : s
        ),
      }));
      for (const id of idsToDelete) {
        if (isLocalMediaKey(id)) {
          deleteMedia(id).then(refreshMediaStats).catch(() => {});
        }
      }
      showNotice('Gambar cover dihapus.');
    },
    [project.slots, refreshMediaStats, showNotice]
  );

  const handleRemoveCoverBg = useCallback(
    async (visualIndex: number, tolerance: number, mode: RemoveBgMode) => {
      const slot = project.slots[visualIndex];
      if (!slot) return;
      const sourceId = slot.coverPhoto.originalImageId || slot.coverImageId;
      const sourceSrc = resolveImageSrc(sourceId);
      if (!sourceSrc) return;

      setIsRemovingBg(true);
      try {
        const blob = await removeImageBackgroundToBlob(sourceSrc, {
          tolerance,
          feather: 10,
          mode,
        });
        const prevCutoutId = slot.coverPhoto.bgRemoved ? slot.coverImageId : null;
        const newCutoutId = await uploadLocalImage(blob);

        setProject((prev) => ({
          ...prev,
          slots: prev.slots.map((s) =>
            s.slotIndex === visualIndex
              ? {
                  ...s,
                  coverImageId: newCutoutId,
                  coverPhoto: {
                    ...s.coverPhoto,
                    originalImageId: sourceId,
                    bgRemoved: true,
                    mode:
                      s.coverPhoto.mode === 'framed' || s.coverPhoto.mode === 'full'
                        ? 'cutout'
                        : s.coverPhoto.mode,
                  },
                }
              : s
          ),
        }));

        if (isLocalMediaKey(prevCutoutId) && prevCutoutId !== sourceId) {
          deleteMedia(prevCutoutId).then(refreshMediaStats).catch(() => {});
        }
        showNotice('Background foto cover berhasil dihapus (disimpan lokal).');
      } catch {
        showNotice('Gagal menghapus background gambar.');
      } finally {
        setIsRemovingBg(false);
      }
    },
    [project.slots, resolveImageSrc, uploadLocalImage, refreshMediaStats, showNotice]
  );

  const handleRestoreCoverOriginal = useCallback(
    (visualIndex: number) => {
      const slot = project.slots[visualIndex];
      const origId = slot?.coverPhoto.originalImageId;
      if (!slot || !origId) return;
      const cutoutId = slot.coverImageId;

      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((s) =>
          s.slotIndex === visualIndex
            ? {
                ...s,
                coverImageId: origId,
                coverPhoto: {
                  ...s.coverPhoto,
                  originalImageId: null,
                  bgRemoved: false,
                },
              }
            : s
        ),
      }));

      if (isLocalMediaKey(cutoutId) && cutoutId !== origId) {
        deleteMedia(cutoutId).then(refreshMediaStats).catch(() => {});
      }
      showNotice('Foto cover asli dipulihkan.');
    },
    [project.slots, refreshMediaStats, showNotice]
  );

  const handleUploadCoverPolaroid = useCallback(
    async (visualIndex: number, side: 'left' | 'right', file: File) => {
      try {
        const slot = project.slots[visualIndex];
        const prevId =
          side === 'left'
            ? slot?.coverPhoto.leftPolaroidImageId
            : slot?.coverPhoto.rightPolaroidImageId;
        const mediaId = await uploadLocalImage(file);
        handleUpdateSlotPhoto(
          visualIndex,
          side === 'left'
            ? { leftPolaroidImageId: mediaId, showLeftPolaroid: true }
            : { rightPolaroidImageId: mediaId, showRightPolaroid: true }
        );
        if (isLocalMediaKey(prevId)) {
          deleteMedia(prevId).then(refreshMediaStats).catch(() => {});
        }
        showNotice(
          `Foto Polaroid ${side === 'left' ? 'Kiri' : 'Kanan'} disimpan lokal.`
        );
      } catch {
        showNotice('Gagal membaca file foto Polaroid.');
      }
    },
    [project.slots, uploadLocalImage, handleUpdateSlotPhoto, refreshMediaStats, showNotice]
  );

  const handleClearCoverPolaroid = useCallback(
    (visualIndex: number, side: 'left' | 'right') => {
      const slot = project.slots[visualIndex];
      const prevId =
        side === 'left'
          ? slot?.coverPhoto.leftPolaroidImageId
          : slot?.coverPhoto.rightPolaroidImageId;
      handleUpdateSlotPhoto(
        visualIndex,
        side === 'left'
          ? { leftPolaroidImageId: null }
          : { rightPolaroidImageId: null }
      );
      if (isLocalMediaKey(prevId)) {
        deleteMedia(prevId).then(refreshMediaStats).catch(() => {});
      }
    },
    [project.slots, handleUpdateSlotPhoto, refreshMediaStats]
  );

  const handleUpdateSlotTypography = useCallback(
    (visualIndex: number, patch: Partial<TypographyStyle>) => {
      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.slotIndex === visualIndex
            ? {
                ...slot,
                coverTypographyOverride: {
                  ...slot.coverTypographyOverride,
                  ...patch,
                },
              }
            : slot
        ),
      }));
    },
    []
  );

  const handleUpdateSlotTag = useCallback(
    (visualIndex: number, patch: Partial<TagBadgeConfig>) => {
      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.slotIndex === visualIndex
            ? {
                ...slot,
                tagOverride: {
                  ...slot.tagOverride,
                  ...patch,
                },
              }
            : slot
        ),
      }));
    },
    []
  );

  const handleApplyTagGlobally = useCallback(
    (tag: TagBadgeConfig) => {
      setProject((prev) => ({
        ...prev,
        defaultTag: { ...tag },
        slots: prev.slots.map((slot) => ({
          ...slot,
          tagOverride: undefined,
          members: slot.members.map((m) => ({
            ...m,
            tagOverride: undefined,
          })),
        })),
      }));
      showNotice(`Tag "${tag.text}" & lokasinya diterapkan ke semua grid.`);
    },
    [showNotice]
  );

  // Member handlers
  const handleAddMember = useCallback(
    (visualIndex: number, name: string, role: string) => {
      const newMember = createMember(name, role, null);
      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.slotIndex === visualIndex
            ? { ...slot, members: [...slot.members, newMember] }
            : slot
        ),
      }));
      setSelectedMemberId(newMember.id);
      showNotice(`${name} (${role}) ditambahkan.`);
    },
    [showNotice]
  );

  const handleUpdateMember = useCallback(
    (visualIndex: number, memberId: string, patch: Partial<MemberItem>) => {
      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.slotIndex === visualIndex
            ? {
                ...slot,
                members: slot.members.map((m) =>
                  m.id === memberId ? { ...m, ...patch } : m
                ),
              }
            : slot
        ),
      }));
    },
    []
  );

  const handleUpdateMemberPhoto = useCallback(
    (visualIndex: number, memberId: string, patch: Partial<PhotoPlacement>) => {
      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.slotIndex === visualIndex
            ? {
                ...slot,
                members: slot.members.map((m) =>
                  m.id === memberId
                    ? { ...m, photo: { ...m.photo, ...patch } }
                    : m
                ),
              }
            : slot
        ),
      }));
    },
    []
  );

  const handleUploadMemberImage = useCallback(
    async (visualIndex: number, memberId: string, file: File) => {
      try {
        const member = project.slots[visualIndex]?.members.find(
          (m) => m.id === memberId
        );
        const previousId = member?.imageId;
        const previousOrig = member?.photo.originalImageId;
        const mediaId = await uploadLocalImage(file);

        setProject((prev) => ({
          ...prev,
          slots: prev.slots.map((slot) =>
            slot.slotIndex === visualIndex
              ? {
                  ...slot,
                  members: slot.members.map((m) =>
                    m.id === memberId
                      ? {
                          ...m,
                          imageId: mediaId,
                          photo: {
                            ...m.photo,
                            originalImageId: null,
                            bgRemoved: false,
                          },
                        }
                      : m
                  ),
                }
              : slot
          ),
        }));

        if (isLocalMediaKey(previousId)) {
          deleteMedia(previousId).then(refreshMediaStats).catch(() => {});
        }
        if (isLocalMediaKey(previousOrig) && previousOrig !== previousId) {
          deleteMedia(previousOrig).then(refreshMediaStats).catch(() => {});
        }
        showNotice('Foto anggota disimpan di sistem lokal.');
      } catch {
        showNotice('Gagal membaca file foto anggota.');
      }
    },
    [project.slots, uploadLocalImage, refreshMediaStats, showNotice]
  );

  const handleRemoveMemberImage = useCallback(
    (visualIndex: number, memberId: string) => {
      const member = project.slots[visualIndex]?.members.find(
        (m) => m.id === memberId
      );
      const ids = [member?.imageId, member?.photo.originalImageId];

      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.slotIndex === visualIndex
            ? {
                ...slot,
                members: slot.members.map((m) =>
                  m.id === memberId
                    ? {
                        ...m,
                        imageId: null,
                        photo: {
                          ...m.photo,
                          originalImageId: null,
                          bgRemoved: false,
                        },
                      }
                    : m
                ),
              }
            : slot
        ),
      }));

      for (const id of ids) {
        if (isLocalMediaKey(id)) {
          deleteMedia(id).then(refreshMediaStats).catch(() => {});
        }
      }
      showNotice('Foto anggota dihapus.');
    },
    [project.slots, refreshMediaStats, showNotice]
  );

  const handleRemoveMemberBg = useCallback(
    async (
      visualIndex: number,
      memberId: string,
      tolerance: number,
      mode: RemoveBgMode
    ) => {
      const member = project.slots[visualIndex]?.members.find(
        (m) => m.id === memberId
      );
      if (!member) return;
      const sourceId = member.photo.originalImageId || member.imageId;
      const sourceSrc = resolveImageSrc(sourceId);
      if (!sourceSrc) return;

      setIsRemovingBg(true);
      try {
        const blob = await removeImageBackgroundToBlob(sourceSrc, {
          tolerance,
          feather: 10,
          mode,
        });
        const prevCutoutId = member.photo.bgRemoved ? member.imageId : null;
        const newCutoutId = await uploadLocalImage(blob);

        setProject((prev) => ({
          ...prev,
          slots: prev.slots.map((slot) =>
            slot.slotIndex === visualIndex
              ? {
                  ...slot,
                  members: slot.members.map((m) =>
                    m.id === memberId
                      ? {
                          ...m,
                          imageId: newCutoutId,
                          photo: {
                            ...m.photo,
                            originalImageId: sourceId,
                            bgRemoved: true,
                            mode:
                              m.photo.mode === 'framed' || m.photo.mode === 'full'
                                ? 'collage3'
                                : m.photo.mode,
                          },
                        }
                      : m
                  ),
                }
              : slot
          ),
        }));

        if (isLocalMediaKey(prevCutoutId) && prevCutoutId !== sourceId) {
          deleteMedia(prevCutoutId).then(refreshMediaStats).catch(() => {});
        }
        showNotice('Background foto tengah dihapus & disimpan lokal.');
      } catch {
        showNotice('Gagal menghapus background foto anggota.');
      } finally {
        setIsRemovingBg(false);
      }
    },
    [project.slots, resolveImageSrc, uploadLocalImage, refreshMediaStats, showNotice]
  );

  const handleRestoreMemberOriginal = useCallback(
    (visualIndex: number, memberId: string) => {
      const member = project.slots[visualIndex]?.members.find(
        (m) => m.id === memberId
      );
      const origId = member?.photo.originalImageId;
      if (!member || !origId) return;
      const cutoutId = member.imageId;

      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.slotIndex === visualIndex
            ? {
                ...slot,
                members: slot.members.map((m) =>
                  m.id === memberId
                    ? {
                        ...m,
                        imageId: origId,
                        photo: {
                          ...m.photo,
                          originalImageId: null,
                          bgRemoved: false,
                        },
                      }
                    : m
                ),
              }
            : slot
        ),
      }));

      if (isLocalMediaKey(cutoutId) && cutoutId !== origId) {
        deleteMedia(cutoutId).then(refreshMediaStats).catch(() => {});
      }
      showNotice('Foto anggota asli dipulihkan.');
    },
    [project.slots, refreshMediaStats, showNotice]
  );

  const handleUploadMemberPolaroid = useCallback(
    async (
      visualIndex: number,
      memberId: string,
      side: 'left' | 'right',
      file: File
    ) => {
      try {
        const member = project.slots[visualIndex]?.members.find(
          (m) => m.id === memberId
        );
        const prevId =
          side === 'left'
            ? member?.photo.leftPolaroidImageId
            : member?.photo.rightPolaroidImageId;
        const mediaId = await uploadLocalImage(file);
        handleUpdateMemberPhoto(
          visualIndex,
          memberId,
          side === 'left'
            ? { leftPolaroidImageId: mediaId, showLeftPolaroid: true }
            : { rightPolaroidImageId: mediaId, showRightPolaroid: true }
        );
        if (isLocalMediaKey(prevId)) {
          deleteMedia(prevId).then(refreshMediaStats).catch(() => {});
        }
        showNotice(
          `Foto Polaroid ${side === 'left' ? 'Kiri' : 'Kanan'} disimpan lokal.`
        );
      } catch {
        showNotice('Gagal membaca file foto Polaroid.');
      }
    },
    [project.slots, uploadLocalImage, handleUpdateMemberPhoto, refreshMediaStats, showNotice]
  );

  const handleClearMemberPolaroid = useCallback(
    (visualIndex: number, memberId: string, side: 'left' | 'right') => {
      const member = project.slots[visualIndex]?.members.find(
        (m) => m.id === memberId
      );
      const prevId =
        side === 'left'
          ? member?.photo.leftPolaroidImageId
          : member?.photo.rightPolaroidImageId;
      handleUpdateMemberPhoto(
        visualIndex,
        memberId,
        side === 'left'
          ? { leftPolaroidImageId: null }
          : { rightPolaroidImageId: null }
      );
      if (isLocalMediaKey(prevId)) {
        deleteMedia(prevId).then(refreshMediaStats).catch(() => {});
      }
    },
    [project.slots, handleUpdateMemberPhoto, refreshMediaStats]
  );

  const handleDeleteMember = useCallback(
    (visualIndex: number, memberId: string) => {
      const target = project.slots[visualIndex]?.members.find(
        (m) => m.id === memberId
      );
      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.slotIndex === visualIndex
            ? {
                ...slot,
                members: slot.members.filter((m) => m.id !== memberId),
              }
            : slot
        ),
      }));
      if (selectedMemberId === memberId) {
        setSelectedMemberId(null);
      }
      const mediaIds = [
        target?.imageId,
        target?.photo.originalImageId,
        target?.photo.leftPolaroidImageId,
        target?.photo.rightPolaroidImageId,
      ];
      for (const id of mediaIds) {
        if (isLocalMediaKey(id)) {
          deleteMedia(id).then(refreshMediaStats).catch(() => {});
        }
      }
      showNotice('Anggota dihapus dari divisi.');
    },
    [project.slots, selectedMemberId, refreshMediaStats, showNotice]
  );

  const handleMoveMember = useCallback(
    (visualIndex: number, memberId: string, direction: 'up' | 'down') => {
      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) => {
          if (slot.slotIndex !== visualIndex) return slot;
          const idx = slot.members.findIndex((m) => m.id === memberId);
          if (idx === -1) return slot;
          const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= slot.members.length) return slot;
          const next = [...slot.members];
          const [moved] = next.splice(idx, 1);
          next.splice(targetIdx, 0, moved);
          return { ...slot, members: next };
        }),
      }));
    },
    []
  );

  const handleUpdateMemberTypography = useCallback(
    (
      visualIndex: number,
      memberId: string,
      patch: Partial<TypographyStyle>
    ) => {
      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.slotIndex === visualIndex
            ? {
                ...slot,
                members: slot.members.map((m) =>
                  m.id === memberId
                    ? {
                        ...m,
                        typographyOverride: {
                          ...m.typographyOverride,
                          ...patch,
                        },
                      }
                    : m
                ),
              }
            : slot
        ),
      }));
    },
    []
  );

  const handleUpdateMemberTag = useCallback(
    (visualIndex: number, memberId: string, patch: Partial<TagBadgeConfig>) => {
      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.slotIndex === visualIndex
            ? {
                ...slot,
                members: slot.members.map((m) =>
                  m.id === memberId
                    ? {
                        ...m,
                        tagOverride: {
                          ...m.tagOverride,
                          ...patch,
                        },
                      }
                    : m
                ),
              }
            : slot
        ),
      }));
    },
    []
  );

  const handleApplyTypographyToDivision = useCallback(
    (visualIndex: number, typography: TypographyStyle) => {
      setProject((prev) => ({
        ...prev,
        slots: prev.slots.map((slot) =>
          slot.slotIndex === visualIndex
            ? {
                ...slot,
                coverTypographyOverride: { ...typography },
                members: slot.members.map((m) => ({
                  ...m,
                  typographyOverride: { ...typography },
                })),
              }
            : slot
        ),
      }));
      showNotice('Gaya font & warna diterapkan ke seluruh slide divisi ini.');
    },
    [showNotice]
  );

  const handleApplyTypographyGlobally = useCallback(
    (typography: TypographyStyle) => {
      setProject((prev) => ({
        ...prev,
        defaultTypography: { ...typography },
        slots: prev.slots.map((slot) => ({
          ...slot,
          coverTypographyOverride: undefined,
          members: slot.members.map((m) => ({
            ...m,
            typographyOverride: undefined,
          })),
        })),
      }));
      showNotice('Gaya font & warna diterapkan ke seluruh Feed 3×4 dan anggota.');
    },
    [showNotice]
  );

  // Background Feed Handlers
  const handleUpdateBackground = useCallback(
    (patch: Partial<BackgroundFeedConfig>) => {
      setProject((prev) => ({
        ...prev,
        background: { ...prev.background, ...patch },
      }));
    },
    []
  );

  const handleUploadBgImage = useCallback(
    async (file: File) => {
      try {
        const previousId = project.background.imageId;
        const mediaId = await uploadLocalImage(file);
        handleUpdateBackground({ imageId: mediaId });
        if (isLocalMediaKey(previousId)) {
          deleteMedia(previousId).then(refreshMediaStats).catch(() => {});
        }
        showNotice('Background Feed disimpan di sistem lokal.');
      } catch {
        showNotice('Gagal membaca file Background Feed.');
      }
    },
    [project.background.imageId, uploadLocalImage, handleUpdateBackground, refreshMediaStats, showNotice]
  );

  const handleRemoveBgImage = useCallback(() => {
    const previousId = project.background.imageId;
    handleUpdateBackground({ imageId: null });
    if (isLocalMediaKey(previousId)) {
      deleteMedia(previousId).then(refreshMediaStats).catch(() => {});
    }
    showNotice('Gambar Background Feed dihapus.');
  }, [project.background.imageId, handleUpdateBackground, refreshMediaStats, showNotice]);

  const handleRestoreSeedBg = useCallback(() => {
    handleUpdateBackground({ imageId: SEED_ASSETS.bgFeed });
    showNotice('Background contoh dipulihkan.');
  }, [handleUpdateBackground, showNotice]);

  const handleResetAllData = useCallback(async () => {
    await clearAllLocalData();
    const fresh = createSeedProject();
    setProject(fresh);
    setMediaMap({});
    setMediaStats({ count: 0, totalBytes: 0 });
    setSelectedSlotIndex(11);
    setSelectedMemberId(null);
    showNotice('Penyimpanan lokal dibersihkan dan proyek direset.');
  }, [showNotice]);

  // PNG Export Handlers
  const exportGridTile = useCallback(
    async (visualIndex: number) => {
      const slot = project.slots[visualIndex];
      if (!slot) return;
      const gridNum = getGridNumberFromVisualIndex(
        slot.slotIndex,
        project.gridOrderMode
      );
      const collage = resolveCollagePhotoIds(slot.coverImageId, slot.coverPhoto);
      const canvas = await renderPosterToCanvas({
        aspectMode: project.aspectMode,
        background: project.background,
        bgImageSrc: resolveImageSrc(project.background.imageId),
        visualIndex: slot.slotIndex,
        sieText: slot.sieName,
        verticalNameText: slot.coverVerticalText,
        roleText: slot.coverRoleLabel,
        showPhoto: slot.showPhoto,
        photoSrc: resolveImageSrc(collage.centerId),
        leftPolaroidSrc: resolveImageSrc(collage.leftId),
        rightPolaroidSrc: resolveImageSrc(collage.rightId),
        photo: slot.coverPhoto,
        typography: resolveTypography(
          project.defaultTypography,
          slot.coverTypographyOverride
        ),
        tagBadge: resolveTagBadge(project.defaultTag, slot.tagOverride),
        isSeamlessTile: true,
      });
      triggerCanvasDownload(
        canvas,
        buildExportFilename(
          `Grid_${String(gridNum).padStart(2, '0')}`,
          slot.sieName
        )
      );
    },
    [project, resolveImageSrc]
  );

  const exportMemberSlide = useCallback(
    async (visualIndex: number, memberId: string) => {
      const slot = project.slots[visualIndex];
      const member = slot?.members.find((m) => m.id === memberId);
      if (!slot || !member) return;
      const slideNum = slot.members.findIndex((m) => m.id === memberId) + 2;
      const collage = resolveCollagePhotoIds(member.imageId, member.photo);
      const canvas = await renderPosterToCanvas({
        aspectMode: project.aspectMode,
        background: project.background,
        bgImageSrc: resolveImageSrc(project.background.imageId),
        visualIndex: slot.slotIndex,
        sieText: slot.sieName,
        verticalNameText: member.name,
        roleText: member.role,
        showPhoto: true,
        photoSrc: resolveImageSrc(collage.centerId),
        leftPolaroidSrc: resolveImageSrc(collage.leftId),
        rightPolaroidSrc: resolveImageSrc(collage.rightId),
        photo: member.photo,
        typography: resolveTypography(
          project.defaultTypography,
          member.typographyOverride
        ),
        tagBadge: resolveTagBadge(project.defaultTag, member.tagOverride),
        isSeamlessTile: false,
      });
      triggerCanvasDownload(
        canvas,
        buildExportFilename(
          `${slot.sieName}_Slide${String(slideNum).padStart(2, '0')}_${member.role}`,
          member.name
        )
      );
    },
    [project, resolveImageSrc]
  );

  const handleDownloadTile = useCallback(
    async (visualIndex: number) => {
      setIsExporting(true);
      try {
        await exportGridTile(visualIndex);
        showNotice('Cover Grid PNG berhasil diunduh.');
      } catch {
        showNotice('Gagal mengekspor gambar PNG.');
      } finally {
        setIsExporting(false);
      }
    },
    [exportGridTile, showNotice]
  );

  const handleDownloadMember = useCallback(
    async (visualIndex: number, memberId: string) => {
      setIsExporting(true);
      try {
        await exportMemberSlide(visualIndex, memberId);
        showNotice('Slide anggota PNG berhasil diunduh.');
      } catch {
        showNotice('Gagal mengekspor slide anggota.');
      } finally {
        setIsExporting(false);
      }
    },
    [exportMemberSlide, showNotice]
  );

  const handleDownloadCurrentSlide = useCallback(async () => {
    if (selectedMemberId) {
      await handleDownloadMember(selectedSlotIndex, selectedMemberId);
    } else {
      await handleDownloadTile(selectedSlotIndex);
    }
  }, [
    selectedMemberId,
    selectedSlotIndex,
    handleDownloadMember,
    handleDownloadTile,
  ]);

  const handleDownloadOverview = useCallback(async () => {
    setIsExporting(true);
    try {
      const canvas = await renderFullGridOverviewCanvas(project, resolveImageSrc);
      triggerCanvasDownload(canvas, 'GridStudio_Preview_3x4.png');
      showNotice('Preview Grid 3×4 PNG berhasil diunduh.');
    } catch {
      showNotice('Gagal membuat preview 3×4.');
    } finally {
      setIsExporting(false);
    }
  }, [project, resolveImageSrc, showNotice]);

  const handleDownloadAllTiles = useCallback(async () => {
    setIsExporting(true);
    try {
      const ordered = getSlotsInUploadOrder(
        project.slots,
        project.gridOrderMode
      );
      for (const { slot } of ordered) {
        await exportGridTile(slot.slotIndex);
        await new Promise((r) => window.setTimeout(r, 120));
      }
      showNotice('12 Cover Grid PNG selesai diunduh (urutan 01 → 12).');
    } catch {
      showNotice('Gagal mengunduh seluruh cover.');
    } finally {
      setIsExporting(false);
    }
  }, [project.slots, project.gridOrderMode, exportGridTile, showNotice]);

  const handleDownloadDivisionSlides = useCallback(
    async (visualIndex: number) => {
      const slot = project.slots[visualIndex];
      if (!slot) return;
      setIsExporting(true);
      try {
        await exportGridTile(visualIndex);
        for (const member of slot.members) {
          await new Promise((r) => window.setTimeout(r, 120));
          await exportMemberSlide(visualIndex, member.id);
        }
        showNotice(
          `Seluruh slide ${slot.sieName} (${1 + slot.members.length} PNG) selesai diunduh.`
        );
      } catch {
        showNotice('Gagal mengunduh slide divisi.');
      } finally {
        setIsExporting(false);
      }
    },
    [project.slots, exportGridTile, exportMemberSlide, showNotice]
  );

  // Backup JSON Export & Import
  const handleExportBackupJson = useCallback(() => {
    const json = createProjectBackupJson(project, mediaMap);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `GridStudio_Backup_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showNotice('File backup proyek (.json) diunduh.');
  }, [project, mediaMap, showNotice]);

  const handleImportBackupJson = useCallback(
    async (file: File) => {
      try {
        const text = await file.text();
        const restored = await restoreProjectBackupJson(text);
        setProject(migrateProject(restored.project));
        await refreshMediaStats();
        showNotice('Backup proyek berhasil dipulihkan ke sistem lokal.');
      } catch {
        showNotice('File backup tidak valid atau rusak.');
      }
    },
    [refreshMediaStats, showNotice]
  );

  const handlePrimaryExport = useCallback(() => {
    if (activeTab === 'division') {
      handleDownloadCurrentSlide();
    } else if (activeTab === 'grid') {
      handleDownloadTile(selectedSlotIndex);
    } else {
      handleDownloadOverview();
    }
  }, [
    activeTab,
    selectedSlotIndex,
    handleDownloadCurrentSlide,
    handleDownloadTile,
    handleDownloadOverview,
  ]);

  const storageSummary = useMemo(() => {
    if (mediaStats.count === 0) return 'Tersimpan lokal otomatis';
    return `Tersimpan lokal · ${mediaStats.count} foto (${formatBytes(mediaStats.totalBytes)})`;
  }, [mediaStats]);

  const handleOpenDivision = useCallback(
    (visualIndex: number) => {
      setSelectedSlotIndex(visualIndex);
      const firstMember = project.slots[visualIndex]?.members[0];
      setSelectedMemberId(firstMember ? firstMember.id : null);
      setActiveTab('division');
    },
    [project.slots]
  );

  return (
    <div className="min-h-screen bg-[#0B0C0E] text-[#F4F5F7]">
      <TopBar
        activeTab={activeTab}
        onChangeTab={setActiveTab}
        onPrimaryExport={handlePrimaryExport}
        isExporting={isExporting}
      />

      <main>
        {activeTab === 'grid' && (
          <GridWorkspace
            project={project}
            selectedSlotIndex={selectedSlotIndex}
            isRemovingBg={isRemovingBg}
            resolveImageSrc={resolveImageSrc}
            storageSummary={storageSummary}
            onSelectSlot={setSelectedSlotIndex}
            onOpenDivision={handleOpenDivision}
            onUpdateSlot={handleUpdateSlot}
            onUpdateSlotPhoto={handleUpdateSlotPhoto}
            onUploadCoverImage={handleUploadCoverImage}
            onRemoveCoverImage={handleRemoveCoverImage}
            onRemoveCoverBg={handleRemoveCoverBg}
            onRestoreCoverOriginal={handleRestoreCoverOriginal}
            onUploadCoverPolaroid={handleUploadCoverPolaroid}
            onClearCoverPolaroid={handleClearCoverPolaroid}
            onUpdateSlotTypography={handleUpdateSlotTypography}
            onUpdateSlotTag={handleUpdateSlotTag}
            onApplyTagGlobally={handleApplyTagGlobally}
            onApplyTypographyGlobally={handleApplyTypographyGlobally}
            onChangeAspectMode={(aspectMode: AspectMode) =>
              setProject((prev) => ({ ...prev, aspectMode }))
            }
            onChangeGridOrder={(gridOrderMode: GridOrderMode) =>
              setProject((prev) => ({ ...prev, gridOrderMode }))
            }
            onToggleGridOverlay={() =>
              setProject((prev) => ({
                ...prev,
                showGridOverlay: !prev.showGridOverlay,
              }))
            }
            onDownloadTilePng={handleDownloadTile}
          />
        )}

        {activeTab === 'division' && (
          <DivisionStudio
            project={project}
            selectedSlotIndex={selectedSlotIndex}
            selectedMemberId={selectedMemberId}
            isRemovingBg={isRemovingBg}
            resolveImageSrc={resolveImageSrc}
            onBackToGrid={() => setActiveTab('grid')}
            onSelectDivision={(visualIndex) => {
              setSelectedSlotIndex(visualIndex);
              const firstMember = project.slots[visualIndex]?.members[0];
              setSelectedMemberId(firstMember ? firstMember.id : null);
            }}
            onSelectMember={setSelectedMemberId}
            onAddMember={handleAddMember}
            onUpdateMember={handleUpdateMember}
            onUpdateMemberPhoto={handleUpdateMemberPhoto}
            onUploadMemberImage={handleUploadMemberImage}
            onRemoveMemberImage={handleRemoveMemberImage}
            onRemoveMemberBg={handleRemoveMemberBg}
            onRestoreMemberOriginal={handleRestoreMemberOriginal}
            onUploadMemberPolaroid={handleUploadMemberPolaroid}
            onClearMemberPolaroid={handleClearMemberPolaroid}
            onDeleteMember={handleDeleteMember}
            onMoveMember={handleMoveMember}
            onUpdateMemberTypography={handleUpdateMemberTypography}
            onUpdateMemberTag={handleUpdateMemberTag}
            onUpdateSlot={handleUpdateSlot}
            onUpdateSlotPhoto={handleUpdateSlotPhoto}
            onUploadCoverImage={handleUploadCoverImage}
            onRemoveCoverImage={handleRemoveCoverImage}
            onRemoveCoverBg={handleRemoveCoverBg}
            onRestoreCoverOriginal={handleRestoreCoverOriginal}
            onUploadCoverPolaroid={handleUploadCoverPolaroid}
            onClearCoverPolaroid={handleClearCoverPolaroid}
            onUpdateSlotTypography={handleUpdateSlotTypography}
            onUpdateSlotTag={handleUpdateSlotTag}
            onApplyTagGlobally={handleApplyTagGlobally}
            onApplyTypographyToDivision={handleApplyTypographyToDivision}
            onApplyTypographyGlobally={handleApplyTypographyGlobally}
            onDownloadCurrentSlide={handleDownloadCurrentSlide}
          />
        )}

        {activeTab === 'background' && (
          <BackgroundManager
            project={project}
            bgImageSrc={resolveImageSrc(project.background.imageId)}
            mediaStats={mediaStats}
            onUpdateBackground={handleUpdateBackground}
            onUploadBgImage={handleUploadBgImage}
            onRemoveBgImage={handleRemoveBgImage}
            onRestoreSeedBg={handleRestoreSeedBg}
            onResetAllData={handleResetAllData}
          />
        )}

        {activeTab === 'export' && (
          <ExportCenter
            project={project}
            isExporting={isExporting}
            onDownloadOverview={handleDownloadOverview}
            onDownloadTile={handleDownloadTile}
            onDownloadAllTiles={handleDownloadAllTiles}
            onDownloadDivisionSlides={handleDownloadDivisionSlides}
            onDownloadMemberSlide={handleDownloadMember}
            onExportBackupJson={handleExportBackupJson}
            onImportBackupJson={handleImportBackupJson}
          />
        )}
      </main>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-5 bottom-5 z-50 rounded-lg border border-[#343A45] bg-[#181B20] px-4 py-2.5 text-xs font-medium text-[#F4F5F7] shadow-xl"
        >
          {notice}
        </div>
      )}
    </div>
  );
}
