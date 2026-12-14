import React, { useId } from 'react';
import {
  WatermarkPosition,
  WatermarkSettings,
  WatermarkSize,
  WatermarkTone,
} from '../types';

export type WatermarkConfig = Omit<WatermarkSettings, 'updatedBy' | 'updatedAt'>;

export const DEFAULT_WATERMARK_SETTINGS: WatermarkConfig = {
  enabled: true,
  text: '',
  subtext: 'Protected Nursery Photo',
  style: 'diagonal-tiled',
  position: 'bottom-right',
  tone: 'light',
  size: 'md',
  opacity: 0.28,
  rotation: -24,
};

export const WATERMARK_CACHE_KEY = 'willowbrook_watermark_settings_v1';

export function normalizeWatermarkSettings(
  raw?: Partial<WatermarkConfig> | null
): WatermarkConfig {
  const validStyles = [
    'diagonal-tiled',
    'center-stamp',
    'corner-badge',
    'bottom-ribbon',
    'crosshatch-seal',
  ];
  const validPositions = [
    'center',
    'bottom-right',
    'bottom-left',
    'top-right',
    'top-left',
  ];
  const validTones = ['light', 'dark', 'plum', 'gold'];
  const validSizes = ['sm', 'md', 'lg'];

  const opacityRaw =
    typeof raw?.opacity === 'number' && !Number.isNaN(raw.opacity)
      ? raw.opacity
      : DEFAULT_WATERMARK_SETTINGS.opacity;
  const rotationRaw =
    typeof raw?.rotation === 'number' && !Number.isNaN(raw.rotation)
      ? raw.rotation
      : DEFAULT_WATERMARK_SETTINGS.rotation;

  return {
    enabled:
      typeof raw?.enabled === 'boolean'
        ? raw.enabled
        : DEFAULT_WATERMARK_SETTINGS.enabled,
    text:
      typeof raw?.text === 'string'
        ? raw.text.slice(0, 60)
        : DEFAULT_WATERMARK_SETTINGS.text,
    subtext:
      typeof raw?.subtext === 'string'
        ? raw.subtext.slice(0, 60)
        : DEFAULT_WATERMARK_SETTINGS.subtext,
    style: validStyles.includes(String(raw?.style))
      ? (raw!.style as WatermarkConfig['style'])
      : DEFAULT_WATERMARK_SETTINGS.style,
    position: validPositions.includes(String(raw?.position))
      ? (raw!.position as WatermarkPosition)
      : DEFAULT_WATERMARK_SETTINGS.position,
    tone: validTones.includes(String(raw?.tone))
      ? (raw!.tone as WatermarkTone)
      : DEFAULT_WATERMARK_SETTINGS.tone,
    size: validSizes.includes(String(raw?.size))
      ? (raw!.size as WatermarkSize)
      : DEFAULT_WATERMARK_SETTINGS.size,
    opacity: Math.min(0.85, Math.max(0.05, Number(opacityRaw.toFixed(2)))),
    rotation: Math.min(45, Math.max(-45, Math.round(rotationRaw))),
  };
}

interface WatermarkOverlayProps {
  settings: WatermarkConfig;
  studioName?: string;
  compact?: boolean;
}

const TONE_MAP: Record<
  WatermarkTone,
  {
    color: string;
    borderColor: string;
    backdrop: string;
    shadow: string;
  }
> = {
  light: {
    color: '#FFFFFF',
    borderColor: 'rgba(255, 255, 255, 0.72)',
    backdrop: 'rgba(35, 20, 29, 0.36)',
    shadow: '0 1px 4px rgba(0, 0, 0, 0.55)',
  },
  dark: {
    color: '#1E1118',
    borderColor: 'rgba(30, 17, 24, 0.6)',
    backdrop: 'rgba(255, 250, 247, 0.55)',
    shadow: '0 1px 3px rgba(255, 255, 255, 0.72)',
  },
  plum: {
    color: '#5E2347',
    borderColor: 'rgba(94, 35, 71, 0.65)',
    backdrop: 'rgba(250, 247, 245, 0.78)',
    shadow: '0 1px 3px rgba(255, 255, 255, 0.68)',
  },
  gold: {
    color: '#F3D7A5',
    borderColor: 'rgba(231, 200, 150, 0.75)',
    backdrop: 'rgba(35, 20, 29, 0.52)',
    shadow: '0 1px 5px rgba(0, 0, 0, 0.72)',
  },
};

function getPositionClasses(position: WatermarkPosition): string {
  switch (position) {
    case 'top-left':
      return 'items-start justify-start p-2.5 sm:p-3.5';
    case 'top-right':
      return 'items-start justify-end p-2.5 sm:p-3.5';
    case 'bottom-left':
      return 'items-end justify-start p-2.5 sm:p-3.5';
    case 'bottom-right':
      return 'items-end justify-end p-2.5 sm:p-3.5';
    case 'center':
    default:
      return 'items-center justify-center p-3';
  }
}

export const WatermarkOverlay: React.FC<WatermarkOverlayProps> = ({
  settings,
  studioName,
  compact = false,
}) => {
  const rawId = useId();
  const patternId = `wm-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  if (!settings.enabled) return null;

  const label =
    settings.text.trim() ||
    (studioName || '').trim() ||
    'Willowbrook Nursery';
  const sublabel = settings.subtext.trim();
  const tone = TONE_MAP[settings.tone] || TONE_MAP.light;
  const clampedOpacity = Math.min(0.85, Math.max(0.05, settings.opacity));

  const sizeFactor =
    settings.size === 'sm' ? 0.84 : settings.size === 'lg' ? 1.24 : 1;
  const compactFactor = compact ? 0.85 : 1;
  const combinedScale = sizeFactor * compactFactor;

  const tileFontSize = Math.round(14 * combinedScale);
  const tileSubSize = Math.max(8, Math.round(9.5 * combinedScale));
  const tileWidth = Math.max(150, Math.round((label.length * 7.8 + 72) * combinedScale));
  const tileHeight = Math.round(86 * combinedScale);

  const renderTiledMesh = (meshOpacity: number) => (
    <svg
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      aria-hidden="true"
      style={{ opacity: meshOpacity }}
    >
      <defs>
        <pattern
          id={patternId}
          width={tileWidth}
          height={tileHeight}
          patternUnits="userSpaceOnUse"
          patternTransform={`rotate(${settings.rotation})`}
        >
          <text
            x={tileWidth / 2}
            y={tileHeight / 2 - (sublabel ? 3 : -4)}
            textAnchor="middle"
            fill={tone.color}
            fontFamily="Georgia, 'Times New Roman', serif"
            fontWeight="600"
            fontSize={tileFontSize}
            letterSpacing="0.08em"
            style={{
              filter:
                settings.tone === 'dark' || settings.tone === 'plum'
                  ? 'drop-shadow(0 1px 1px rgba(255,255,255,0.65))'
                  : 'drop-shadow(0 1px 2px rgba(0,0,0,0.55))',
            }}
          >
            {label}
          </text>
          {sublabel && (
            <text
              x={tileWidth / 2}
              y={tileHeight / 2 + tileSubSize + 3}
              textAnchor="middle"
              fill={tone.color}
              fontFamily="system-ui, -apple-system, sans-serif"
              fontWeight="500"
              fontSize={tileSubSize}
              letterSpacing="0.16em"
              opacity="0.88"
              style={{
                filter:
                  settings.tone === 'dark' || settings.tone === 'plum'
                    ? 'drop-shadow(0 1px 1px rgba(255,255,255,0.65))'
                    : 'drop-shadow(0 1px 2px rgba(0,0,0,0.55))',
              }}
            >
              {sublabel.toUpperCase()}
            </text>
          )}
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );

  const stampTextClass =
    settings.size === 'sm'
      ? compact
        ? 'text-[10px]'
        : 'text-xs'
      : settings.size === 'lg'
        ? compact
          ? 'text-sm'
          : 'text-lg sm:text-xl'
        : compact
          ? 'text-xs'
          : 'text-sm sm:text-base';

  const subTextClass =
    settings.size === 'sm'
      ? 'text-[8px]'
      : settings.size === 'lg'
        ? 'text-[10px] sm:text-xs'
        : 'text-[9px] sm:text-[10px]';

  if (settings.style === 'diagonal-tiled') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-10 overflow-hidden"
      >
        {renderTiledMesh(clampedOpacity)}
      </div>
    );
  }

  if (settings.style === 'center-stamp') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none select-none absolute inset-0 z-10 overflow-hidden flex items-center justify-center p-3"
      >
        <div
          style={{
            opacity: Math.min(0.95, clampedOpacity + 0.14),
            transform: `rotate(${settings.rotation}deg)`,
            color: tone.color,
            borderColor: tone.borderColor,
            backgroundColor: tone.backdrop,
            textShadow: tone.shadow,
          }}
          className="px-4 py-2 sm:px-6 sm:py-2.5 rounded-lg border-2 border-double text-center backdrop-blur-[1px] max-w-[90%]"
        >
          <p className={`font-display font-semibold tracking-wider uppercase leading-tight ${stampTextClass}`}>
            {label}
          </p>
          {sublabel && (
            <p className={`tracking-[0.18em] uppercase mt-0.5 opacity-90 ${subTextClass}`}>
              {sublabel}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (settings.style === 'corner-badge') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute inset-0 z-10 overflow-hidden flex ${getPositionClasses(
          settings.position
        )}`}
      >
        <div
          style={{
            opacity: Math.min(0.96, clampedOpacity + 0.22),
            color: tone.color,
            borderColor: tone.borderColor,
            backgroundColor: tone.backdrop,
            textShadow: tone.shadow,
          }}
          className="px-2.5 py-1.5 sm:px-3 sm:py-1.5 rounded-md border backdrop-blur-[2px] max-w-[88%]"
        >
          <p className={`font-display font-semibold tracking-wide leading-tight truncate ${stampTextClass}`}>
            {label}
          </p>
          {sublabel && (
            <p className={`tracking-[0.14em] uppercase mt-0.5 opacity-90 truncate ${subTextClass}`}>
              {sublabel}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (settings.style === 'bottom-ribbon') {
    const verticalAlign =
      settings.position === 'top-left' || settings.position === 'top-right'
        ? 'justify-start'
        : settings.position === 'center'
          ? 'justify-center'
          : 'justify-end';

    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none select-none absolute inset-0 z-10 overflow-hidden flex flex-col ${verticalAlign}`}
      >
        <div
          style={{
            opacity: Math.min(0.96, clampedOpacity + 0.22),
            color: tone.color,
            borderColor: tone.borderColor,
            backgroundColor: tone.backdrop,
            textShadow: tone.shadow,
          }}
          className="w-full py-1.5 sm:py-2 px-3 border-y backdrop-blur-[2px] flex items-center justify-center gap-2 text-center"
        >
          <span className={`font-display font-semibold tracking-wider uppercase truncate ${stampTextClass}`}>
            {label}
          </span>
          {sublabel && (
            <span className={`tracking-[0.14em] uppercase opacity-85 hidden sm:inline shrink-0 ${subTextClass}`}>
              · {sublabel}
            </span>
          )}
        </div>
      </div>
    );
  }

  // crosshatch-seal: subtle tiled mesh + positioned crest badge
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none select-none absolute inset-0 z-10 overflow-hidden"
    >
      {renderTiledMesh(Math.max(0.06, clampedOpacity * 0.55))}
      <div
        className={`absolute inset-0 flex ${getPositionClasses(settings.position)}`}
      >
        <div
          style={{
            opacity: Math.min(0.96, clampedOpacity + 0.26),
            color: tone.color,
            borderColor: tone.borderColor,
            backgroundColor: tone.backdrop,
            textShadow: tone.shadow,
          }}
          className="px-2.5 py-1 sm:px-3 sm:py-1.5 rounded-md border backdrop-blur-[2px] max-w-[85%]"
        >
          <p className={`font-display font-semibold tracking-wide leading-tight truncate ${stampTextClass}`}>
            {label}
          </p>
          {sublabel && (
            <p className={`tracking-[0.14em] uppercase mt-0.5 opacity-90 truncate ${subTextClass}`}>
              {sublabel}
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
