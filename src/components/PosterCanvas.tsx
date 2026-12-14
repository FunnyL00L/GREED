import React, { useEffect, useRef, useState } from 'react';
import {
  AspectMode,
  BackgroundFeedConfig,
  PhotoPlacement,
  TagBadgeConfig,
  TypographyStyle,
} from '../types/studio';
import {
  computeAutoFitFontSize,
  getCanvasDimensions,
  getFontOption,
  getGridRowCol,
  GRID_COLS,
  GRID_ROWS,
} from '../utils/gridLogic';

interface PosterCanvasProps {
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
  isSeamlessTile?: boolean;
  className?: string;
}

/**
 * WYSIWYG Instagram poster renderer.
 * Uses a fixed 1080x1350 (or 1080x1080) logical artboard scaled via CSS transform
 * so thumbnails in the 3x4 Grid, the large Division Studio, and HD PNG exports match 1:1.
 */
export const PosterCanvas: React.FC<PosterCanvasProps> = ({
  aspectMode,
  background,
  bgImageSrc,
  visualIndex,
  sieText,
  verticalNameText,
  roleText,
  showPhoto = true,
  photoSrc,
  leftPolaroidSrc = null,
  rightPolaroidSrc = null,
  photo,
  typography,
  tagBadge,
  isSeamlessTile = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { width: logicalW, height: logicalH } = getCanvasDimensions(aspectMode);
  const [scale, setScale] = useState(0.25);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateScale = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0) {
        setScale(rect.width / logicalW);
      }
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [logicalW]);

  const sieFont = getFontOption(typography.sieFontId);
  const nameFont = getFontOption(typography.nameFontId);
  const { row, col } = getGridRowCol(visualIndex);

  const displaySie = typography.sieUppercase ? sieText.toUpperCase() : sieText;
  const displayName = typography.nameUppercase
    ? verticalNameText.toUpperCase()
    : verticalNameText;

  const fittedSieSize = computeAutoFitFontSize(
    displaySie,
    typography.sieSize,
    logicalW * 0.9,
    typography.sieLetterSpacing,
    sieFont.category === 'Condensed' ? 0.52 : 0.72
  );
  const fittedNameSize = computeAutoFitFontSize(
    displayName,
    typography.nameSize,
    logicalH * 0.64,
    typography.nameLetterSpacing,
    0.66
  );

  const sieRows = Array.from({ length: typography.sieRepeatRows || 1 });
  const frameW = (photo.frameWidthPercent / 100) * logicalW;
  const frameH = Math.min(frameW * 1.24, logicalH * 0.72);
  const frameShiftX =
    typography.nameSide === 'left' ? logicalW * 0.055 : -logicalW * 0.055;
  const frameLeftPx = (logicalW - frameW) / 2 + frameShiftX;
  const frameTopPx = logicalH * 0.21;

  const polaroidTilt = photo.polaroidTilt ?? 9;

  const renderHorizontalSieLayer = () => {
    if (!displaySie.trim()) return null;
    return (
      <div
        className="pointer-events-none absolute inset-x-0 flex flex-col items-center justify-center select-none"
        style={{
          top: `${typography.siePosY}%`,
          transform: 'translateY(-50%)',
          opacity: typography.sieOpacity,
        }}
      >
        {sieRows.map((_, idx) => (
          <div
            key={idx}
            className="whitespace-nowrap text-center leading-[0.92]"
            style={{
              fontFamily: sieFont.family,
              fontWeight: sieFont.weight,
              fontSize: `${fittedSieSize}px`,
              color: typography.sieColor,
              letterSpacing: `${typography.sieLetterSpacing}px`,
            }}
          >
            {displaySie}
          </div>
        ))}
      </div>
    );
  };

  const nameRotateDeg = typography.nameDirection === 'bottom-to-top' ? -90 : 90;
  const nameLeftPx =
    typography.nameSide === 'left'
      ? (typography.nameOffsetX / 100) * logicalW
      : logicalW - (typography.nameOffsetX / 100) * logicalW;
  const nameTopPx = (typography.namePosY / 100) * logicalH;

  const isFullMode = showPhoto && photo.mode === 'full';

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden select-none ${className}`}
      style={{
        aspectRatio: aspectMode === '4:5' ? '4 / 5' : '1 / 1',
        backgroundColor: background.baseColor || '#121417',
      }}
    >
      {/* Scaled 1080px logical artboard */}
      <div
        className="absolute top-0 left-0 origin-top-left overflow-hidden"
        style={{
          width: `${logicalW}px`,
          height: `${logicalH}px`,
          transform: `scale(${scale})`,
          backgroundColor: background.baseColor || '#121417',
        }}
      >
        {/* Layer 1: Background Feed Image */}
        {bgImageSrc && isSeamlessTile && background.mode === 'seamless-3x4' ? (
          <div
            className="pointer-events-none absolute"
            style={{
              width: `${logicalW * GRID_COLS}px`,
              height: `${logicalH * GRID_ROWS}px`,
              left: `${-col * logicalW}px`,
              top: `${-row * logicalH}px`,
              filter:
                background.blurPx > 0
                  ? `blur(${background.blurPx * 2}px)`
                  : undefined,
            }}
          >
            <img
              src={bgImageSrc}
              alt="Background Feed"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
        ) : bgImageSrc ? (
          <img
            src={bgImageSrc}
            alt="Background Feed"
            referrerPolicy="no-referrer"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            style={{
              filter:
                background.blurPx > 0
                  ? `blur(${background.blurPx * 2}px)`
                  : undefined,
            }}
          />
        ) : null}

        {/* Scrim Overlay */}
        {background.scrimOpacity > 0 && (
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundColor: background.scrimColor || '#090A0C',
              opacity: background.scrimOpacity,
            }}
          />
        )}

        {/* Layer 2: Horizontal SIE / Divisi Text BEHIND subject */}
        {!isFullMode && renderHorizontalSieLayer()}

        {/* Layer 3: Foreground Photo(s) — skipped completely when showPhoto === false */}
        {showPhoto && (
          <>
            {photo.mode === 'collage3' ? (
              <>
                {/* Left-Top Tilted Polaroid Frame */}
                {photo.showLeftPolaroid !== false && leftPolaroidSrc && (
                  <div
                    className="pointer-events-none absolute bg-white"
                    style={{
                      width: '390px',
                      height: '465px',
                      left: typography.nameSide === 'left' ? '125px' : '64px',
                      top: `${Math.round(logicalH * 0.22)}px`,
                      padding: '20px 20px 72px 20px',
                      transform: `rotate(${-polaroidTilt}deg)`,
                      boxShadow: '0 22px 46px rgba(0, 0, 0, 0.55)',
                    }}
                  >
                    <div className="h-full w-full overflow-hidden bg-[#181B20]">
                      <img
                        src={leftPolaroidSrc}
                        alt="Foto Polaroid Kiri"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                )}

                {/* Right-Bottom Tilted Polaroid Frame */}
                {photo.showRightPolaroid !== false && rightPolaroidSrc && (
                  <div
                    className="pointer-events-none absolute bg-white"
                    style={{
                      width: '375px',
                      height: '448px',
                      right: typography.nameSide === 'right' ? '125px' : '54px',
                      top: `${Math.round(logicalH * 0.44)}px`,
                      padding: '19px 19px 68px 19px',
                      transform: `rotate(${polaroidTilt + 1}deg)`,
                      boxShadow: '0 22px 46px rgba(0, 0, 0, 0.55)',
                    }}
                  >
                    <div className="h-full w-full overflow-hidden bg-[#181B20]">
                      <img
                        src={rightPolaroidSrc}
                        alt="Foto Polaroid Kanan"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                )}

                {/* Center Foreground Cutout (Remove BG Subject in Front of Polaroids!) */}
                {photoSrc ? (
                  <div
                    className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-center"
                    style={{ height: '100%' }}
                  >
                    <img
                      src={photoSrc}
                      alt={verticalNameText || sieText || 'Foto Tengah'}
                      referrerPolicy="no-referrer"
                      className="max-w-none object-contain"
                      style={{
                        height: `${75 * photo.scale}%`,
                        transform: `translate(${photo.offsetX + (typography.nameSide === 'left' ? 3 : -3)}%, ${photo.offsetY}%)`,
                        filter: 'drop-shadow(0 18px 34px rgba(0, 0, 0, 0.58))',
                      }}
                    />
                  </div>
                ) : (
                  <div
                    className="pointer-events-none absolute flex flex-col items-center justify-center border border-dashed border-white/25 bg-black/25 backdrop-blur-[2px]"
                    style={{
                      width: `${frameW * 0.85}px`,
                      height: `${frameH * 0.82}px`,
                      left: `${frameLeftPx + frameW * 0.075}px`,
                      top: `${frameTopPx + frameH * 0.09}px`,
                      borderRadius: '20px',
                    }}
                  >
                    <span
                      className="text-white/60"
                      style={{
                        fontFamily: '"Plus Jakarta Sans", sans-serif',
                        fontSize: '26px',
                        fontWeight: 500,
                      }}
                    >
                      Unggah 1–3 Foto Kolase
                    </span>
                  </div>
                )}
              </>
            ) : photoSrc ? (
              photo.mode === 'full' ? (
                <>
                  <img
                    src={photoSrc}
                    alt={verticalNameText || sieText || 'Foto Slide'}
                    referrerPolicy="no-referrer"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover"
                    style={{
                      transform: `translate(${photo.offsetX}%, ${photo.offsetY}%) scale(${photo.scale})`,
                    }}
                  />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(to bottom, rgba(0,0,0,0) 45%, rgba(0,0,0,0.65) 100%)',
                    }}
                  />
                  {renderHorizontalSieLayer()}
                </>
              ) : photo.mode === 'cutout' ? (
                <div
                  className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-center"
                  style={{ height: '100%' }}
                >
                  <img
                    src={photoSrc}
                    alt={verticalNameText || sieText || 'Foto Cutout'}
                    referrerPolicy="no-referrer"
                    className="max-w-none object-contain"
                    style={{
                      height: `${82 * photo.scale}%`,
                      transform: `translate(${photo.offsetX}%, ${photo.offsetY}%)`,
                      filter: 'drop-shadow(0 16px 32px rgba(0, 0, 0, 0.55))',
                    }}
                  />
                </div>
              ) : (
                <div
                  className="pointer-events-none absolute overflow-hidden bg-[#141619]"
                  style={{
                    width: `${frameW}px`,
                    height: `${frameH}px`,
                    left: `${frameLeftPx}px`,
                    top: `${frameTopPx}px`,
                    borderRadius: `${photo.borderRadius}px`,
                    boxShadow: '0 20px 42px rgba(0, 0, 0, 0.55)',
                    border: '2px solid rgba(255, 255, 255, 0.16)',
                  }}
                >
                  <img
                    src={photoSrc}
                    alt={verticalNameText || sieText || 'Foto Editorial'}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                    style={{
                      transform: `translate(${photo.offsetX}%, ${photo.offsetY}%) scale(${photo.scale})`,
                    }}
                  />
                </div>
              )
            ) : photo.mode === 'full' ? (
              renderHorizontalSieLayer()
            ) : (
              <div
                className="pointer-events-none absolute flex flex-col items-center justify-center border border-dashed border-white/20 bg-black/25 backdrop-blur-[2px]"
                style={{
                  width: `${frameW * 0.92}px`,
                  height: `${frameH * 0.92}px`,
                  left: `${frameLeftPx + frameW * 0.04}px`,
                  top: `${frameTopPx + frameH * 0.04}px`,
                  borderRadius: `${photo.borderRadius}px`,
                }}
              >
                <span
                  className="text-white/55"
                  style={{
                    fontFamily: '"Plus Jakarta Sans", sans-serif',
                    fontSize: '26px',
                    fontWeight: 500,
                  }}
                >
                  Belum ada foto
                </span>
              </div>
            )}
          </>
        )}

        {/* Layer 4: Vertical Name Text + Role Label */}
        {displayName.trim() && (
          <div
            className="pointer-events-none absolute flex flex-col items-center justify-center"
            style={{
              left: `${nameLeftPx}px`,
              top: `${nameTopPx}px`,
              transform: `translate(-50%, -50%) rotate(${nameRotateDeg}deg)`,
            }}
          >
            <div
              className="whitespace-nowrap leading-none"
              style={{
                fontFamily: nameFont.family,
                fontWeight: nameFont.weight,
                fontSize: `${fittedNameSize}px`,
                color: typography.nameColor,
                letterSpacing: `${typography.nameLetterSpacing}px`,
                textShadow: '0 4px 14px rgba(0, 0, 0, 0.65)',
              }}
            >
              {displayName}
            </div>
            {typography.showRole && roleText.trim() && (
              <div
                className="whitespace-nowrap uppercase"
                style={{
                  marginTop: `${Math.round(fittedNameSize * 0.24)}px`,
                  fontFamily: '"Plus Jakarta Sans", sans-serif',
                  fontWeight: 600,
                  fontSize: `${typography.roleSize}px`,
                  color: typography.roleColor,
                  letterSpacing: '5px',
                  textShadow: '0 2px 10px rgba(0, 0, 0, 0.7)',
                }}
              >
                {roleText.trim()}
              </div>
            )}
          </div>
        )}

        {/* Layer 5: Customizable Tag / Hashtag (e.g. #2026) at custom X/Y position */}
        {tagBadge && tagBadge.enabled && tagBadge.text.trim() && (
          <div
            className="pointer-events-none absolute whitespace-nowrap"
            style={{
              left: `${tagBadge.posX}%`,
              top: `${tagBadge.posY}%`,
              transform: 'translate(-50%, -50%)',
              fontFamily: '"JetBrains Mono", "Outfit", monospace',
              fontWeight: 700,
              fontSize: `${tagBadge.size}px`,
              color: tagBadge.color,
              letterSpacing: '3px',
              textShadow: '0 3px 12px rgba(0, 0, 0, 0.7)',
            }}
          >
            {tagBadge.text.trim()}
          </div>
        )}
      </div>
    </div>
  );
};
