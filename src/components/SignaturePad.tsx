import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Eraser, PenTool, RotateCcw } from 'lucide-react';

export type SignatureInkColor = '#3A152B' | '#1F1319' | '#1B2A49';

interface SignaturePadProps {
  value?: string;
  onChange: (dataUrl: string) => void;
  label?: string;
  helperText?: string;
  compact?: boolean;
  onApplyDefault?: () => void;
  hasDefaultSignature?: boolean;
}

export const SignaturePad: React.FC<SignaturePadProps> = ({
  value = '',
  onChange,
  label = 'Handwritten Signature Pad',
  helperText = 'Sign directly inside the box with your mouse, trackpad, or finger.',
  compact = false,
  onApplyDefault,
  hasDefaultSignature = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const hasStrokeRef = useRef(Boolean(value));
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const [inkColor, setInkColor] = useState<SignatureInkColor>('#3A152B');
  const [hasInk, setHasInk] = useState(Boolean(value));

  const setupCanvasResolution = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const dpr = Math.max(window.devicePixelRatio || 1, 2);
    const displayW = 560;
    const displayH = compact ? 140 : 170;
    if (canvas.width !== displayW * dpr || canvas.height !== displayH * dpr) {
      canvas.width = displayW * dpr;
      canvas.height = displayH * dpr;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    return { ctx, displayW, displayH };
  }, [compact]);

  const redrawValueToCanvas = useCallback(
    (sigUrl: string) => {
      const info = setupCanvasResolution();
      if (!info) return;
      const { ctx, displayW, displayH } = info;
      ctx.clearRect(0, 0, displayW, displayH);

      if (!sigUrl) {
        hasStrokeRef.current = false;
        setHasInk(false);
        return;
      }

      const img = new Image();
      img.onload = () => {
        const fresh = setupCanvasResolution();
        if (!fresh) return;
        fresh.ctx.clearRect(0, 0, fresh.displayW, fresh.displayH);
        const scale = Math.min(
          (fresh.displayW - 24) / Math.max(1, img.width),
          (fresh.displayH - 20) / Math.max(1, img.height),
          1
        );
        const drawW = img.width * scale;
        const drawH = img.height * scale;
        fresh.ctx.drawImage(
          img,
          (fresh.displayW - drawW) / 2,
          (fresh.displayH - drawH) / 2,
          drawW,
          drawH
        );
        hasStrokeRef.current = true;
        setHasInk(true);
      };
      img.src = sigUrl;
    },
    [setupCanvasResolution]
  );

  useEffect(() => {
    redrawValueToCanvas(value);
  }, [value, redrawValueToCanvas]);

  const getRelativePoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const displayW = 560;
    const displayH = compact ? 140 : 170;
    return {
      x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * displayW,
      y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * displayH,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.setPointerCapture?.(e.pointerId);
    const info = setupCanvasResolution();
    if (!info) return;
    const pt = getRelativePoint(e);
    drawingRef.current = true;
    hasStrokeRef.current = true;
    lastPointRef.current = pt;

    info.ctx.fillStyle = inkColor;
    info.ctx.beginPath();
    info.ctx.arc(pt.x, pt.y, 1.4, 0, Math.PI * 2);
    info.ctx.fill();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const info = setupCanvasResolution();
    if (!info || !lastPointRef.current) return;
    const pt = getRelativePoint(e);
    const prev = lastPointRef.current;
    const midX = (prev.x + pt.x) / 2;
    const midY = (prev.y + pt.y) / 2;

    info.ctx.strokeStyle = inkColor;
    info.ctx.lineWidth = 2.8;
    info.ctx.beginPath();
    info.ctx.moveTo(prev.x, prev.y);
    info.ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
    info.ctx.lineTo(pt.x, pt.y);
    info.ctx.stroke();

    lastPointRef.current = pt;
  };

  const commitStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    const canvas = canvasRef.current;
    if (!canvas || !hasStrokeRef.current) return;
    setHasInk(true);
    try {
      const dataUrl = canvas.toDataURL('image/png');
      onChange(dataUrl);
    } catch {
      // Ignore canvas export error
    }
  };

  const handleClear = () => {
    const info = setupCanvasResolution();
    if (info) {
      info.ctx.clearRect(0, 0, info.displayW, info.displayH);
    }
    drawingRef.current = false;
    lastPointRef.current = null;
    hasStrokeRef.current = false;
    setHasInk(false);
    onChange('');
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <PenTool className="w-3.5 h-3.5 text-[#5E2347]" />
          <span className="text-xs font-semibold text-[#23141D]">{label}</span>
          {hasInk && (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#5E2347] bg-[#FAF3F5] border border-[#E6D9D5] px-1.5 py-0.5 rounded">
              <Check className="w-2.5 h-2.5" />
              Signed
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { color: '#3A152B', title: 'Plum Fountain Ink' },
              { color: '#1F1319', title: 'Charcoal Black Ink' },
              { color: '#1B2A49', title: 'Royal Navy Ink' },
            ] as const
          ).map((swatch) => (
            <button
              key={swatch.color}
              type="button"
              title={swatch.title}
              aria-label={swatch.title}
              onClick={() => setInkColor(swatch.color)}
              className={`w-4 h-4 rounded-full border transition-transform ${
                inkColor === swatch.color
                  ? 'border-[#B88B4A] ring-2 ring-[#B88B4A]/40 scale-110'
                  : 'border-black/20'
              }`}
              style={{ backgroundColor: swatch.color }}
            />
          ))}
        </div>
      </div>

      <div className="relative rounded-xl border border-dashed border-[#CBB4AE] bg-[#FFFEFC] overflow-hidden">
        {/* Baseline signature guide */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-5 right-5 bottom-6 border-b border-[#E6D9D5]"
        />
        {!hasInk && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-[#9B8590] select-none"
          >
            Draw signature here…
          </span>
        )}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={commitStroke}
          onPointerCancel={commitStroke}
          className={`w-full block cursor-crosshair touch-none ${
            compact ? 'h-[116px]' : 'h-[138px]'
          }`}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] text-[#6E5863]">{helperText}</p>
        <div className="flex items-center gap-1.5">
          {onApplyDefault && hasDefaultSignature && !hasInk && (
            <button
              type="button"
              onClick={onApplyDefault}
              className="px-2.5 py-1 rounded-md border border-[#E6D9D5] bg-white text-[11px] font-medium text-[#5E2347] hover:bg-[#FAF7F5]"
            >
              Use Saved Signature
            </button>
          )}
          <button
            type="button"
            onClick={handleClear}
            className="px-2.5 py-1 rounded-md border border-[#E6D9D5] bg-white text-[11px] font-medium text-[#9B3B4E] hover:bg-[#FAF3F5] inline-flex items-center gap-1"
          >
            {hasInk ? <RotateCcw className="w-3 h-3" /> : <Eraser className="w-3 h-3" />}
            Clear &amp; Re-Sign
          </button>
        </div>
      </div>
    </div>
  );
};
