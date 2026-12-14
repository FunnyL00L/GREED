import {
  AspectMode,
  BackgroundFeedConfig,
  PhotoPlacement,
  StudioProject,
  TagBadgeConfig,
  TypographyStyle,
} from '../types/studio';
import {
  computeAutoFitFontSize,
  computeSeamlessBgSlice,
  getCanvasDimensions,
  getFontOption,
  GRID_COLS,
  GRID_ROWS,
  resolveCollagePhotoIds,
  resolveTagBadge,
  resolveTypography,
} from './gridLogic';

export interface RenderPosterParams {
  aspectMode: AspectMode;
  background: BackgroundFeedConfig;
  bgImageSrc: string | null;
  visualIndex: number;
  sieText: string;
  verticalNameText: string;
  roleText: string;
  showPhoto?: boolean;
  photoSrc: string | null;
  leftPolaroidSrc?: string | null;
  rightPolaroidSrc?: string | null;
  photo: PhotoPlacement;
  typography: TypographyStyle;
  tagBadge?: TagBadgeConfig;
  isSeamlessTile: boolean;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Gagal memuat gambar: ${src.slice(0, 48)}`));
    img.src = src;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  scale = 1,
  offsetXPercent = 0,
  offsetYPercent = 0
) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const targetRatio = dw / dh;

  let drawW = dw;
  let drawH = dh;
  if (imgRatio > targetRatio) {
    drawH = dh * scale;
    drawW = drawH * imgRatio;
  } else {
    drawW = dw * scale;
    drawH = drawW / imgRatio;
  }

  const centerX = dx + dw / 2 + (offsetXPercent / 100) * dw;
  const centerY = dy + dh / 2 + (offsetYPercent / 100) * dh;
  ctx.drawImage(img, centerX - drawW / 2, centerY - drawH / 2, drawW, drawH);
}

function drawPolaroidCard(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  padSide: number,
  padBottom: number,
  rotateDeg: number
) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate((rotateDeg * Math.PI) / 180);

  // White Polaroid frame with crisp shadow
  ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 22;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(-w / 2, -h / 2, w, h);

  // Photo inset area
  ctx.shadowColor = 'transparent';
  const innerX = -w / 2 + padSide;
  const innerY = -h / 2 + padSide;
  const innerW = w - padSide * 2;
  const innerH = h - padSide - padBottom;

  ctx.beginPath();
  ctx.rect(innerX, innerY, innerW, innerH);
  ctx.clip();
  drawCoverImage(ctx, img, innerX, innerY, innerW, innerH, 1, 0, 0);
  ctx.restore();
}

function drawTextWithTracking(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  letterSpacing: number,
  align: 'center' | 'left' | 'right' = 'center'
) {
  if (!text) return;
  if (letterSpacing === 0) {
    ctx.textAlign = align;
    ctx.fillText(text, x, y);
    return;
  }

  const chars = Array.from(text);
  const widths = chars.map((c) => ctx.measureText(c).width);
  const totalWidth =
    widths.reduce((acc, w) => acc + w, 0) +
    letterSpacing * Math.max(0, chars.length - 1);

  let cursorX = x;
  if (align === 'center') cursorX = x - totalWidth / 2;
  else if (align === 'right') cursorX = x - totalWidth;

  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y);
    cursorX += widths[i] + letterSpacing;
  }
}

/**
 * Renders a single Instagram poster tile (1080x1350 or 1080x1080) onto an offscreen canvas.
 */
export async function renderPosterToCanvas(
  params: RenderPosterParams
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const { width, height } = getCanvasDimensions(params.aspectMode);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context tidak tersedia.');

  const { background, typography, photo } = params;
  const showPhoto = params.showPhoto !== false;
  const isFullMode = showPhoto && photo.mode === 'full';

  // 1. Base Background Color
  ctx.fillStyle = background.baseColor || '#121417';
  ctx.fillRect(0, 0, width, height);

  // 2. Background Feed Image
  if (params.bgImageSrc) {
    try {
      const bgImg = await loadImage(params.bgImageSrc);
      ctx.save();
      if (background.blurPx > 0) {
        ctx.filter = `blur(${background.blurPx * 2}px)`;
      }
      if (params.isSeamlessTile && background.mode === 'seamless-3x4') {
        const slice = computeSeamlessBgSlice(
          bgImg.naturalWidth,
          bgImg.naturalHeight,
          params.visualIndex,
          params.aspectMode
        );
        ctx.drawImage(
          bgImg,
          slice.sx,
          slice.sy,
          slice.sw,
          slice.sh,
          0,
          0,
          width,
          height
        );
      } else {
        drawCoverImage(ctx, bgImg, 0, 0, width, height, 1, 0, 0);
      }
      ctx.restore();
    } catch {
      // Keep base color if bg image fails
    }
  }

  // 3. Background Scrim Overlay
  if (background.scrimOpacity > 0) {
    ctx.save();
    ctx.globalAlpha = background.scrimOpacity;
    ctx.fillStyle = background.scrimColor || '#090A0C';
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Helper to draw Horizontal SIE text
  const drawHorizontalSie = () => {
    const rawSie = (params.sieText || '').trim();
    if (!rawSie) return;
    const displaySie = typography.sieUppercase ? rawSie.toUpperCase() : rawSie;
    const sieFont = getFontOption(typography.sieFontId);
    const fittedSieSize = computeAutoFitFontSize(
      displaySie,
      typography.sieSize,
      width * 0.9,
      typography.sieLetterSpacing,
      sieFont.category === 'Condensed' ? 0.52 : 0.72
    );

    ctx.save();
    ctx.globalAlpha = typography.sieOpacity;
    ctx.fillStyle = typography.sieColor;
    ctx.font = `${sieFont.weight} ${fittedSieSize}px ${sieFont.family}`;
    ctx.textBaseline = 'middle';

    const baseY = (typography.siePosY / 100) * height;
    const lineStep = fittedSieSize * 0.92;
    const rows = typography.sieRepeatRows || 1;
    const startY = baseY - ((rows - 1) * lineStep) / 2;

    for (let r = 0; r < rows; r++) {
      drawTextWithTracking(
        ctx,
        displaySie,
        width / 2,
        startY + r * lineStep,
        typography.sieLetterSpacing,
        'center'
      );
    }
    ctx.restore();
  };

  // Layer 2: Horizontal SIE behind subject
  if (!isFullMode) {
    drawHorizontalSie();
  }

  // Layer 3: Foreground Photo(s)
  if (showPhoto) {
    if (photo.mode === 'collage3') {
      const tilt = photo.polaroidTilt ?? 9;

      // Left-Top Tilted Polaroid
      if (photo.showLeftPolaroid !== false && params.leftPolaroidSrc) {
        try {
          const leftImg = await loadImage(params.leftPolaroidSrc);
          const lx = typography.nameSide === 'left' ? 125 : 64;
          const ly = Math.round(height * 0.22);
          drawPolaroidCard(ctx, leftImg, lx, ly, 390, 465, 20, 72, -tilt);
        } catch {
          // Skip broken polaroid
        }
      }

      // Right-Bottom Tilted Polaroid
      if (photo.showRightPolaroid !== false && params.rightPolaroidSrc) {
        try {
          const rightImg = await loadImage(params.rightPolaroidSrc);
          const rw = 375;
          const rx =
            typography.nameSide === 'right' ? width - rw - 125 : width - rw - 54;
          const ry = Math.round(height * 0.44);
          drawPolaroidCard(ctx, rightImg, rx, ry, rw, 448, 19, 68, tilt + 1);
        } catch {
          // Skip broken polaroid
        }
      }

      // Center Cutout Subject in Front
      if (params.photoSrc) {
        try {
          const centerImg = await loadImage(params.photoSrc);
          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
          ctx.shadowBlur = 34;
          ctx.shadowOffsetY = 18;
          const imgRatio = centerImg.naturalWidth / centerImg.naturalHeight;
          const boxH = height * 0.75 * photo.scale;
          const boxW = boxH * imgRatio;
          const shiftPercent =
            photo.offsetX + (typography.nameSide === 'left' ? 3 : -3);
          const cx = width / 2 + (shiftPercent / 100) * width;
          const bottomY = height + (photo.offsetY / 100) * height;
          ctx.drawImage(centerImg, cx - boxW / 2, bottomY - boxH, boxW, boxH);
          ctx.restore();
        } catch {
          // Skip broken center image
        }
      }
    } else if (params.photoSrc) {
      try {
        const fgImg = await loadImage(params.photoSrc);

        if (photo.mode === 'full') {
          ctx.save();
          drawCoverImage(
            ctx,
            fgImg,
            0,
            0,
            width,
            height,
            photo.scale,
            photo.offsetX,
            photo.offsetY
          );
          const grad = ctx.createLinearGradient(0, height * 0.45, 0, height);
          grad.addColorStop(0, 'rgba(0,0,0,0)');
          grad.addColorStop(1, 'rgba(0,0,0,0.65)');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, width, height);
          ctx.restore();
          drawHorizontalSie();
        } else if (photo.mode === 'cutout') {
          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
          ctx.shadowBlur = 32;
          ctx.shadowOffsetY = 16;
          const imgRatio = fgImg.naturalWidth / fgImg.naturalHeight;
          const boxH = height * 0.82 * photo.scale;
          const boxW = boxH * imgRatio;
          const cx = width / 2 + (photo.offsetX / 100) * width;
          const bottomY = height + (photo.offsetY / 100) * height;
          ctx.drawImage(fgImg, cx - boxW / 2, bottomY - boxH, boxW, boxH);
          ctx.restore();
        } else {
          const fw = (photo.frameWidthPercent / 100) * width;
          const fh = Math.min(fw * 1.24, height * 0.72);
          const frameShiftX =
            typography.nameSide === 'left' ? width * 0.055 : -width * 0.055;
          const fx = (width - fw) / 2 + frameShiftX;
          const fy = height * 0.21;

          ctx.save();
          ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
          ctx.shadowBlur = 42;
          ctx.shadowOffsetY = 20;
          drawRoundedRectPath(ctx, fx, fy, fw, fh, photo.borderRadius);
          ctx.fillStyle = '#141619';
          ctx.fill();
          ctx.restore();

          ctx.save();
          drawRoundedRectPath(ctx, fx, fy, fw, fh, photo.borderRadius);
          ctx.clip();
          drawCoverImage(
            ctx,
            fgImg,
            fx,
            fy,
            fw,
            fh,
            photo.scale,
            photo.offsetX,
            photo.offsetY
          );
          ctx.restore();

          ctx.save();
          drawRoundedRectPath(ctx, fx, fy, fw, fh, photo.borderRadius);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.restore();
        }
      } catch {
        if (photo.mode === 'full') {
          drawHorizontalSie();
        }
      }
    } else if (photo.mode === 'full') {
      drawHorizontalSie();
    }
  }

  // Layer 4: Vertical Name Text + Role Label
  const rawName = (params.verticalNameText || '').trim();
  if (rawName) {
    const displayName = typography.nameUppercase ? rawName.toUpperCase() : rawName;
    const nameFont = getFontOption(typography.nameFontId);
    const fittedNameSize = computeAutoFitFontSize(
      displayName,
      typography.nameSize,
      height * 0.64,
      typography.nameLetterSpacing,
      0.66
    );
    const xPos =
      typography.nameSide === 'left'
        ? (typography.nameOffsetX / 100) * width
        : width - (typography.nameOffsetX / 100) * width;
    const yPos = (typography.namePosY / 100) * height;
    const angle =
      typography.nameDirection === 'bottom-to-top' ? -Math.PI / 2 : Math.PI / 2;

    ctx.save();
    ctx.translate(xPos, yPos);
    ctx.rotate(angle);

    ctx.shadowColor = 'rgba(0, 0, 0, 0.65)';
    ctx.shadowBlur = 14;
    ctx.fillStyle = typography.nameColor;
    ctx.font = `${nameFont.weight} ${fittedNameSize}px ${nameFont.family}`;
    ctx.textBaseline = 'middle';
    drawTextWithTracking(ctx, displayName, 0, 0, typography.nameLetterSpacing, 'center');

    if (typography.showRole && params.roleText.trim()) {
      const roleDisplay = params.roleText.trim().toUpperCase();
      const roleOffset =
        typography.nameSide === 'left'
          ? fittedNameSize * 0.72
          : -fittedNameSize * 0.72;
      ctx.fillStyle = typography.roleColor;
      ctx.font = `600 ${typography.roleSize}px "Plus Jakarta Sans", sans-serif`;
      drawTextWithTracking(ctx, roleDisplay, 0, roleOffset, 5, 'center');
    }

    ctx.restore();
  }

  // Layer 5: Customizable #2026 Tag Badge
  if (params.tagBadge && params.tagBadge.enabled && params.tagBadge.text.trim()) {
    const { text, posX, posY, size, color } = params.tagBadge;
    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
    ctx.shadowBlur = 12;
    ctx.fillStyle = color;
    ctx.font = `700 ${size}px "JetBrains Mono", "Outfit", monospace`;
    ctx.textBaseline = 'middle';
    drawTextWithTracking(
      ctx,
      text.trim(),
      (posX / 100) * width,
      (posY / 100) * height,
      3,
      'center'
    );
    ctx.restore();
  }

  return canvas;
}

export function triggerCanvasDownload(canvas: HTMLCanvasElement, filename: string) {
  const link = document.createElement('a');
  link.download = filename;
  link.href = canvas.toDataURL('image/png', 1.0);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Renders the complete 3x4 Grid Overview PNG (scaled 0.5x) for quick review.
 */
export async function renderFullGridOverviewCanvas(
  project: StudioProject,
  resolveSrc: (imageId: string | null) => string | null
): Promise<HTMLCanvasElement> {
  const { width: tileW, height: tileH } = getCanvasDimensions(project.aspectMode);
  const scale = 0.5;
  const outTileW = Math.round(tileW * scale);
  const outTileH = Math.round(tileH * scale);
  const gap = 8;

  const canvas = document.createElement('canvas');
  canvas.width = outTileW * GRID_COLS + gap * (GRID_COLS - 1);
  canvas.height = outTileH * GRID_ROWS + gap * (GRID_ROWS - 1);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas tidak tersedia.');

  ctx.fillStyle = '#0B0C0E';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const bgSrc = resolveSrc(project.background.imageId);

  for (let i = 0; i < project.slots.length; i++) {
    const slot = project.slots[i];
    const collage = resolveCollagePhotoIds(slot.coverImageId, slot.coverPhoto);
    const tileCanvas = await renderPosterToCanvas({
      aspectMode: project.aspectMode,
      background: project.background,
      bgImageSrc: bgSrc,
      visualIndex: slot.slotIndex,
      sieText: slot.sieName,
      verticalNameText: slot.coverVerticalText,
      roleText: slot.coverRoleLabel,
      showPhoto: slot.showPhoto,
      photoSrc: resolveSrc(collage.centerId),
      leftPolaroidSrc: resolveSrc(collage.leftId),
      rightPolaroidSrc: resolveSrc(collage.rightId),
      photo: slot.coverPhoto,
      typography: resolveTypography(
        project.defaultTypography,
        slot.coverTypographyOverride
      ),
      tagBadge: resolveTagBadge(project.defaultTag, slot.tagOverride),
      isSeamlessTile: true,
    });

    const row = Math.floor(i / GRID_COLS);
    const col = i % GRID_COLS;
    ctx.drawImage(
      tileCanvas,
      col * (outTileW + gap),
      row * (outTileH + gap),
      outTileW,
      outTileH
    );
  }

  return canvas;
}
