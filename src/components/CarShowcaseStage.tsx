import { useEffect, useRef, useState } from 'react';
import { CAR_PARTS } from '../data/parts.ts';
import type { EquippedParts, PartSlot } from '../types.ts';

export interface CarShowcaseStageProps {
  aero: number;
  mfg: number;
  carWeight: number;
  flags: string[];
  equippedParts?: EquippedParts;
  carVersion?: 'V.1' | 'V.2' | 'V.3';
  compact?: boolean;
  upgradeKey?: number;
}

const SLOT_SHORT_LABELS: { slot: PartSlot; label: string }[] = [
  { slot: 'wing', label: '前翼' },
  { slot: 'sidepod', label: '側箱' },
  { slot: 'wheels', label: '輪組' },
  { slot: 'coating', label: '塗裝' },
];

const VERSION_IMAGES: Record<'V.1' | 'V.2' | 'V.3', string> = {
  'V.1': '/cars/car-v1.jpg',
  'V.2': '/cars/car-v2.jpg',
  'V.3': '/cars/car-v3.jpg',
};

export function CarShowcaseStage({
  aero,
  mfg,
  carWeight,
  flags,
  equippedParts,
  carVersion = 'V.1',
  compact = false,
  upgradeKey = 0,
}: CarShowcaseStageProps) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [showAirflow, setShowAirflow] = useState(true);
  const [imgError, setImgError] = useState(false);

  const wingId = equippedParts?.wing ?? 'wing_t1';
  const sidepodId = equippedParts?.sidepod ?? 'sidepod_t1';
  const coatingId = equippedParts?.coating ?? 'coating_t1';

  const isWorldSpec = carVersion === 'V.3' || flags.includes('world_v3_spec');
  const isHighAero = aero >= 55 || wingId === 'wing_t3' || isWorldSpec;
  const isProCoating = coatingId === 'coating_t3';
  const isGlossCoating = coatingId === 'coating_t2' || isProCoating;
  const flowDuration = isHighAero ? '1.5s' : '2.2s';

  const partsSig = `${carVersion}-${wingId}-${sidepodId}-${equippedParts?.wheels ?? 'wheels_t1'}-${coatingId}-${upgradeKey}`;
  const [sweepKey, setSweepKey] = useState(0);
  const firstSigRef = useRef(partsSig);

  useEffect(() => {
    if (partsSig !== firstSigRef.current) {
      firstSigRef.current = partsSig;
      setSweepKey((k) => k + 1);
    }
  }, [partsSig]);

  const handlePointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = viewportRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    el.style.setProperty('--tilt-y', `${(nx * 6.5).toFixed(2)}deg`);
    el.style.setProperty('--tilt-x', `${(-ny * 5).toFixed(2)}deg`);
    el.style.setProperty('--shine-x', `${((nx + 0.5) * 100).toFixed(1)}%`);
    el.style.setProperty('--shine-y', `${((ny + 0.5) * 100).toFixed(1)}%`);
  };

  const handlePointerLeave = () => {
    const el = viewportRef.current;
    if (!el) return;
    el.style.setProperty('--tilt-y', '0deg');
    el.style.setProperty('--tilt-x', '0deg');
    el.style.setProperty('--shine-x', '50%');
    el.style.setProperty('--shine-y', '45%');
  };

  return (
    <div className="car-showcase-wrap">
      <div
        ref={viewportRef}
        className={`car-studio-viewport ${compact ? 'is-compact' : ''} ${
          isProCoating ? 'coating-pro' : isGlossCoating ? 'coating-gloss' : ''
        }`}
        onMouseMove={handlePointerMove}
        onMouseLeave={handlePointerLeave}
      >
        <div className="car-studio-inner">
          {!imgError ? (
            (['V.1', 'V.2', 'V.3'] as const).map((ver) => (
              <img
                key={ver}
                src={VERSION_IMAGES[ver]}
                alt={`${ver} STEM Racing 賽車實物模型`}
                loading="eager"
                draggable={false}
                onError={() => setImgError(true)}
                className={`car-studio-img ${carVersion === ver ? 'active' : ''}`}
              />
            ))
          ) : (
            <svg viewBox="0 0 320 96" width="100%" height="100%" fill="none" aria-hidden="true">
              <path
                d="M24 67 L76 53 L136 41 L195 40 L250 45 L270 65 L240 69 L28 69 Z"
                fill="#16324f"
              />
              <circle cx="72" cy="67" r="13" fill="#1e293b" stroke="#fff" strokeWidth="1.5" />
              <circle cx="232" cy="67" r="13" fill="#1e293b" stroke="#fff" strokeWidth="1.5" />
            </svg>
          )}

          <div className="car-studio-sheen" aria-hidden="true" />

          {sweepKey > 0 && (
            <div key={sweepKey} className="car-sweep-sheen" aria-hidden="true" />
          )}

          {/* Transparent Animated Wind-Tunnel Streamlines (zero text labels inside SVG) */}
          {showAirflow && (
            <svg
              className="car-airflow-svg"
              viewBox="0 0 640 360"
              preserveAspectRatio="xMidYMid slice"
              fill="none"
              aria-hidden="true"
            >
              <path
                className="airflow-path"
                style={{ '--flow-dur': flowDuration } as React.CSSProperties}
                d={
                  isHighAero
                    ? 'M22 222 C110 218, 200 132, 345 126 C460 122, 540 138, 622 146'
                    : 'M26 226 C118 224, 210 144, 355 138 C465 134, 540 152, 616 164'
                }
                stroke="rgba(56, 189, 248, 0.85)"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
              <path
                className="airflow-path"
                style={{ '--flow-dur': flowDuration, animationDelay: '-0.5s' } as React.CSSProperties}
                d="M18 250 C108 248, 205 170, 360 166 C470 164, 550 182, 624 190"
                stroke="rgba(224, 242, 254, 0.78)"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <path
                className="airflow-path"
                style={{ '--flow-dur': flowDuration, animationDelay: '-1.1s' } as React.CSSProperties}
                d="M30 278 C165 282, 315 282, 612 276"
                stroke="rgba(245, 200, 75, 0.65)"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              {(isWorldSpec || aero >= 52) && (
                <path
                  className="airflow-path"
                  style={{ '--flow-dur': '1.25s' } as React.CSSProperties}
                  d="M42 198 C150 192, 250 106, 405 104 C500 104, 565 118, 622 126"
                  stroke="rgba(245, 200, 75, 0.88)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              )}
            </svg>
          )}
        </div>

        {!compact && (
          <button
            type="button"
            className={`car-airflow-toggle ${showAirflow ? 'on' : ''}`}
            onClick={() => setShowAirflow((v) => !v)}
            aria-pressed={showAirflow}
          >
            {showAirflow ? '氣流線：開' : '氣流線：關'}
          </button>
        )}
      </div>

      {!compact && equippedParts && (
        <div className="car-part-dots">
          {SLOT_SHORT_LABELS.map(({ slot, label }) => {
            const part = CAR_PARTS.find((p) => p.id === equippedParts[slot]);
            const tier = part?.tier ?? 1;
            return (
              <span
                key={slot}
                className={`car-part-pip tier-${tier}`}
                title={`${label}：${part?.name ?? '標準件'}｜加工度 ${mfg}｜車重 ${carWeight.toFixed(1)}g`}
              >
                <span>{label}</span>
                <strong>T{tier}</strong>
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}
