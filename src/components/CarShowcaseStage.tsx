import { lazy, Suspense, useState } from 'react';
import { CAR_PARTS } from '../data/parts.ts';
import type { CarTuning, EquippedParts, LiveryConfig, PartSlot } from '../types.ts';

const Car3DViewport = lazy(() =>
  import('./Car3DViewport.tsx').then((mod) => ({ default: mod.Car3DViewport })),
);

export interface CarShowcaseStageProps {
  aero: number;
  mfg: number;
  carWeight: number;
  flags: string[];
  equippedParts?: EquippedParts;
  carVersion?: 'V.1' | 'V.2' | 'V.3';
  compact?: boolean;
  upgradeKey?: number;
  livery?: LiveryConfig;
  tuning?: CarTuning;
  sponsorDecals?: string[];
  onSnapshotReady?: (capture: () => string | null) => void;
}

const SLOT_SHORT_LABELS: { slot: PartSlot; label: string }[] = [
  { slot: 'wing', label: '前翼' },
  { slot: 'sidepod', label: '側箱' },
  { slot: 'wheels', label: '輪組' },
  { slot: 'coating', label: '塗裝' },
];

export function CarShowcaseStage({
  aero,
  mfg,
  carWeight,
  flags,
  equippedParts,
  carVersion = 'V.1',
  compact = false,
  upgradeKey = 0,
  livery,
  tuning,
  sponsorDecals,
  onSnapshotReady,
}: CarShowcaseStageProps) {
  const [showAirflow, setShowAirflow] = useState(true);
  const [cfdHeatmap, setCfdHeatmap] = useState(false);

  return (
    <div className="car3d-stage-wrap">
      <Suspense
        fallback={
          <div className={`car3d-viewport ${compact ? 'is-compact' : ''}`}>
            <div className="car3d-loading" role="status">
              載入 3D 賽車模型中...
            </div>
          </div>
        }
      >
        <Car3DViewport
          aero={aero}
          mfg={mfg}
          carWeight={carWeight}
          flags={flags}
          equippedParts={equippedParts}
          carVersion={carVersion}
          compact={compact}
          upgradeKey={upgradeKey}
          showAirflow={showAirflow}
          onToggleAirflow={() => setShowAirflow((v) => !v)}
          livery={livery}
          tuning={tuning}
          sponsorDecals={sponsorDecals}
          cfdHeatmap={cfdHeatmap}
          onToggleCfdHeatmap={() => setCfdHeatmap((v) => !v)}
          onSnapshotReady={onSnapshotReady}
        />
      </Suspense>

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
