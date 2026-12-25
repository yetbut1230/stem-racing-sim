import { CarShowcaseStage } from './CarShowcaseStage.tsx';
import type {
  CarTuning,
  CrewMember,
  CrewMood,
  EndingResult,
  EquippedParts,
  LiveryConfig,
  StatKey,
  Stats,
  WeeklyActionId,
} from '../types.ts';

export function CheckeredEmblem({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <rect x="1" y="1" width="26" height="26" fill="#16324F" />
      <rect x="4" y="4" width="5" height="5" fill="#FFFFFF" />
      <rect x="14" y="4" width="5" height="5" fill="#FFFFFF" />
      <rect x="9" y="9" width="5" height="5" fill="#FFFFFF" />
      <rect x="19" y="9" width="5" height="5" fill="#FFFFFF" />
      <rect x="4" y="14" width="5" height="5" fill="#FFFFFF" />
      <rect x="14" y="14" width="5" height="5" fill="#FFFFFF" />
      <rect x="9" y="19" width="5" height="5" fill="#FFFFFF" />
      <rect x="19" y="19" width="5" height="5" fill="#FFFFFF" />
      <rect x="1" y="24" width="26" height="3" fill="#DC2626" />
    </svg>
  );
}

export function StatIcon({
  stat,
  size = 16,
}: {
  stat: StatKey;
  size?: number;
}) {
  if (stat === 'aero') {
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M2 7H13C14.7 7 16 5.7 16 4C16 2.8 15 2 13.8 2"
          stroke="#0284C7"
          strokeWidth="2"
          strokeLinecap="square"
        />
        <path
          d="M2 11H16.5C17.9 11 19 12.1 19 13.5C19 14.9 17.9 16 16.5 16"
          stroke="#0284C7"
          strokeWidth="2"
          strokeLinecap="square"
        />
        <path
          d="M2 15H10"
          stroke="#16324F"
          strokeWidth="2"
          strokeLinecap="square"
        />
      </svg>
    );
  }
  if (stat === 'mfg') {
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="4" stroke="#D97706" strokeWidth="2" />
        <path
          d="M10 1V4M10 16V19M1 10H4M16 10H19M3.6 3.6L5.8 5.8M14.2 14.2L16.4 16.4M16.4 3.6L14.2 5.8M5.8 14.2L3.6 16.4"
          stroke="#D97706"
          strokeWidth="2"
        />
      </svg>
    );
  }
  if (stat === 'compliance') {
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M10 2L17 5V10.5C17 14.6 14 17.5 10 18.5C6 17.5 3 14.6 3 10.5V5L10 2Z"
          stroke="#059669"
          strokeWidth="2"
        />
        <path
          d="M6.8 10.2L9.2 12.6L13.6 7.8"
          stroke="#059669"
          strokeWidth="2"
        />
      </svg>
    );
  }
  if (stat === 'portfolio') {
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M4 2H13L17 6V18H4V2Z"
          stroke="#4F46E5"
          strokeWidth="2"
        />
        <path d="M12 2V7H17" stroke="#4F46E5" strokeWidth="1.8" />
        <path d="M7 10H14M7 13.5H12" stroke="#4F46E5" strokeWidth="1.8" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M3 10V7L14 3V14L3 10Z"
        stroke="#DC2626"
        strokeWidth="2"
      />
      <path d="M6 11.2L7.5 17H10.5L9 12" stroke="#DC2626" strokeWidth="1.8" />
      <path d="M16.5 6.5L18.5 5.5M16.5 10.5L18.5 11.5" stroke="#16324F" strokeWidth="1.8" />
    </svg>
  );
}

export function ActionIcon({
  actionId,
  size = 22,
}: {
  actionId: WeeklyActionId;
  size?: number;
}) {
  if (actionId === 'aero_rd') return <StatIcon stat="aero" size={size} />;
  if (actionId === 'cnc_mfg') return <StatIcon stat="mfg" size={size} />;
  if (actionId === 'track_test') {
    return (
      <svg width={size} height={size} viewBox="0 0 22 22" fill="none" aria-hidden="true">
        <circle cx="11" cy="12" r="7" stroke="#059669" strokeWidth="2" />
        <path d="M9 2H13M11 2V5" stroke="#16324F" strokeWidth="2" />
        <path d="M11 12L14.5 8.5" stroke="#DC2626" strokeWidth="2" />
        <circle cx="11" cy="12" r="1.5" fill="#16324F" />
      </svg>
    );
  }
  if (actionId === 'docs_pit') return <StatIcon stat="portfolio" size={size} />;
  if (actionId === 'sponsor') {
    return (
      <svg width={size} height={size} viewBox="0 0 22 22" fill="none" aria-hidden="true">
        <rect x="2" y="5" width="18" height="12" stroke="#0D9488" strokeWidth="2" />
        <circle cx="11" cy="11" r="2.8" stroke="#0D9488" strokeWidth="1.8" />
        <path d="M5 8V14M17 8V14" stroke="#0D9488" strokeWidth="1.8" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <path
        d="M5 9H15V14C15 16.2 13.2 18 11 18H9C6.8 18 5 16.2 5 14V9Z"
        stroke="#475569"
        strokeWidth="2"
      />
      <path
        d="M15 10H17C18.1 10 19 10.9 19 12C19 13.1 18.1 14 17 14H15"
        stroke="#475569"
        strokeWidth="2"
      />
      <path d="M8 4V6M12 4V6" stroke="#64748B" strokeWidth="2" />
    </svg>
  );
}

export function CarProfileGraphic({
  aero,
  mfg,
  carWeight,
  flags,
  equippedParts,
  carVersion,
  compact = false,
  upgradeKey = 0,
  livery,
  tuning,
  sponsorDecals,
}: {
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
}) {
  return (
    <CarShowcaseStage
      aero={aero}
      mfg={mfg}
      carWeight={carWeight}
      flags={flags}
      equippedParts={equippedParts}
      carVersion={carVersion}
      compact={compact}
      upgradeKey={upgradeKey}
      livery={livery}
      tuning={tuning}
      sponsorDecals={sponsorDecals}
    />
  );
}

export function SprintCarSvg({
  bodyColor,
  accentColor,
  running,
  isRival = false,
  livery,
  thrustActive = true,
}: {
  bodyColor: string;
  accentColor: string;
  running: boolean;
  isRival?: boolean;
  livery?: LiveryConfig;
  thrustActive?: boolean;
}) {
  const effectiveBody =
    !isRival && livery?.primaryColor ? livery.primaryColor : bodyColor;
  const effectiveAccent =
    !isRival && livery?.accentColor ? livery.accentColor : accentColor;
  const pattern = !isRival && livery ? livery.pattern : 'stripe';
  const racingNumber =
    !isRival && livery?.racingNumber ? livery.racingNumber : null;

  return (
    <g>
      {running && thrustActive && (
        <g className="sprint-jet-plume">
          <path
            d="M-50 15 L-3 8.5 L-3 21.5 Z"
            fill={isRival ? '#fda4af' : '#bae6fd'}
            opacity="0.48"
          />
          <path
            d="M-34 15 L-3 10.5 L-3 19.5 Z"
            fill={isRival ? '#fb7185' : '#38bdf8'}
            opacity="0.68"
          />
          <path d="M-20 15 L-2 12.2 L-2 17.8 Z" fill="#ffffff" opacity="0.92" />
          <ellipse
            cx="-28"
            cy="15"
            rx="5.5"
            ry="3.2"
            fill={isRival ? '#fecdd3' : '#e0f2fe'}
            opacity="0.55"
          />
          <ellipse
            cx="-41"
            cy="15"
            rx="6.5"
            ry="4"
            fill={isRival ? '#fecdd3' : '#e0f2fe'}
            opacity="0.34"
          />
        </g>
      )}
      {running && !thrustActive && (
        <g opacity="0.28">
          <path
            d="M-16 15 L-2 12.5 L-2 17.5 Z"
            fill={isRival ? '#fecdd3' : '#e0f2fe'}
          />
        </g>
      )}
      {/* Rear CO2 housing & silver nozzle */}
      <rect x="-2" y="12" width="12" height="6" rx="2" fill="#94a3b8" stroke="#2a211b" strokeWidth="1.2" />
      {/* Rear wing */}
      <path d="M4 13 L8 3 L17 3 L15 12 Z" fill={effectiveBody} stroke="#2a211b" strokeWidth="1.3" />
      <rect x="6" y="2.5" width="11" height="2.4" rx="1" fill={effectiveAccent} />
      {/* Sleek sculpted nose & sidepod chassis */}
      <path
        d="M8 19 L10 10 C18 7, 29 7, 36 10 C45 13, 58 14.5, 68 17.5 L71 20 L10 20 Z"
        fill={effectiveBody}
        stroke="#2a211b"
        strokeWidth="1.4"
      />
      {/* Livery pattern */}
      {pattern === 'stripe' && (
        <path
          d="M12 16 C28 12.5, 44 13, 62 17.5 L12 18.5 Z"
          fill={effectiveAccent}
          opacity="0.92"
        />
      )}
      {pattern === 'chevron' && (
        <g fill={effectiveAccent} opacity="0.94">
          <polygon points="14,19 21,11.5 26.5,11.5 19.5,19" />
          <polygon points="24,19 31,12.2 36.5,12.2 29.5,19" />
          <polygon points="35,19 42,13.4 47.5,13.8 40.5,19" />
        </g>
      )}
      {/* Canopy & Halo */}
      <path d="M27 10 C31 5.5, 40 5.5, 44 11" stroke="#2a211b" strokeWidth="2.1" strokeLinecap="round" fill="none" />
      <ellipse cx="35.5" cy="9.5" rx="3.4" ry="2.5" fill={effectiveAccent} stroke="#2a211b" strokeWidth="1" />
      {/* Swept Front Wing */}
      <path d="M55 18.5 L72 16.5 L74 20.5 L53 20.5 Z" fill={effectiveAccent} stroke="#2a211b" strokeWidth="1.2" />
      {/* Racing number plate */}
      {racingNumber && (
        <g>
          <rect
            x="22.5"
            y="11.8"
            width="11.5"
            height="6.4"
            rx="1.2"
            fill="#fffdf8"
            stroke="#2a211b"
            strokeWidth="0.75"
          />
          <text
            x="28.25"
            y="16.4"
            textAnchor="middle"
            fontSize="4.9"
            fontWeight="900"
            fontFamily="Space Grotesk, sans-serif"
            fill="#16324f"
          >
            {racingNumber}
          </text>
        </g>
      )}
      {/* Front & Rear Spoked Wheels */}
      {[18, 56].map((wx) => (
        <g key={wx} transform={`translate(${wx}, 19.5)`}>
          <circle cx="0" cy="0" r="5.5" fill="#1e293b" stroke="#2a211b" strokeWidth="1.2" />
          <g className={running ? 'wheel-spin' : ''}>
            <circle cx="0" cy="0" r="3.2" fill="#f8fafc" stroke="#475569" strokeWidth="0.9" />
            <line x1="-2.8" y1="0" x2="2.8" y2="0" stroke="#2a211b" strokeWidth="0.9" />
            <line x1="0" y1="-2.8" x2="0" y2="2.8" stroke="#2a211b" strokeWidth="0.9" />
          </g>
          <circle cx="0" cy="0" r="1.2" fill={effectiveAccent} />
        </g>
      ))}
    </g>
  );
}

export function RadarChartGraphic({
  stats,
  size = 152,
}: {
  stats: Stats;
  size?: number;
}) {
  const cx = 90;
  const cy = 84;
  const r = 54;
  const keys: Array<{ key: StatKey; short: string; color: string }> = [
    { key: 'aero', short: '氣動', color: '#0284C7' },
    { key: 'mfg', short: '製造', color: '#D97706' },
    { key: 'compliance', short: '合規', color: '#059669' },
    { key: 'portfolio', short: '檔案', color: '#4F46E5' },
    { key: 'presentation', short: '簡報', color: '#DC2626' },
  ];

  const ptAt = (idx: number, ratio: number) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / 5;
    return [cx + Math.cos(angle) * r * ratio, cy + Math.sin(angle) * r * ratio];
  };

  const ringPoints = (ratio: number) =>
    keys
      .map((_, i) => ptAt(i, ratio).map((n) => n.toFixed(1)).join(','))
      .join(' ');

  const dataPoints = keys
    .map((k, i) => {
      const ratio = Math.max(0.12, Math.min(1, stats[k.key] / 100));
      return ptAt(i, ratio).map((n) => n.toFixed(1)).join(',');
    })
    .join(' ');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 180 172"
      fill="none"
      aria-label="五維能力雷達圖"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {[0.33, 0.66, 1].map((lv) => (
        <polygon
          key={lv}
          points={ringPoints(lv)}
          stroke="#CBD5E1"
          strokeWidth="1"
          fill={lv === 1 ? '#F8FAFC' : 'none'}
        />
      ))}
      {keys.map((k, i) => {
        const [x, y] = ptAt(i, 1);
        const [lx, ly] = ptAt(i, 1.24);
        return (
          <g key={k.key}>
            <line x1={cx} y1={cy} x2={x} y2={y} stroke="#CBD5E1" strokeWidth="1" />
            <text
              x={lx}
              y={ly + 4}
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill={k.color}
            >
              {k.short}
            </text>
          </g>
        );
      })}
      <polygon
        points={dataPoints}
        fill="rgba(2, 132, 199, 0.22)"
        stroke="#0284C7"
        strokeWidth="2"
      />
      {keys.map((k, i) => {
        const ratio = Math.max(0.12, Math.min(1, stats[k.key] / 100));
        const [px, py] = ptAt(i, ratio);
        return <circle key={k.key} cx={px} cy={py} r="3.2" fill={k.color} />;
      })}
    </svg>
  );
}

export function StickerBadgeGraphic({
  iconKey,
  unlocked,
}: {
  iconKey: string;
  unlocked: boolean;
}) {
  const stroke = unlocked ? '#16324F' : '#94A3B8';
  const fill = unlocked ? '#F59E0B' : '#E2E8F0';
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      <rect
        x="2"
        y="2"
        width="32"
        height="32"
        fill={unlocked ? '#FFFFFF' : '#F8FAFC'}
        stroke={stroke}
        strokeWidth="2"
        strokeDasharray={unlocked ? undefined : '4 3'}
      />
      {iconKey === 'crown' || iconKey === 'trophy' ? (
        <polygon points="8,24 10,12 18,18 26,12 28,24" fill={fill} stroke={stroke} strokeWidth="1.6" />
      ) : iconKey === 'speed' || iconKey === 'bolt' ? (
        <polygon points="20,7 11,19 18,19 16,29 25,17 18,17" fill={fill} stroke={stroke} strokeWidth="1.5" />
      ) : iconKey === 'shield' ? (
        <path d="M18 7L27 11V18C27 23 23 27 18 29C13 27 9 23 9 18V11L18 7Z" fill={unlocked ? '#D1FAE5' : '#E2E8F0'} stroke={unlocked ? '#059669' : '#94A3B8'} strokeWidth="1.8" />
      ) : iconKey === 'skull' || iconKey === 'scale' ? (
        <polygon points="18,8 28,26 8,26" fill={unlocked ? '#FEE2E2' : '#E2E8F0'} stroke={unlocked ? '#DC2626' : '#94A3B8'} strokeWidth="1.8" />
      ) : (
        <circle cx="18" cy="18" r="8" fill={fill} stroke={stroke} strokeWidth="1.8" />
      )}
    </svg>
  );
}

export function CategoryIllustration({
  code,
  id,
}: {
  code: string;
  id: string;
}) {
  const upper = `${code} ${id}`.toUpperCase();

  if (upper.includes('498') || upper.includes('UNDERWEIGHT') || upper.includes('電子秤')) {
    return (
      <svg width="54" height="54" viewBox="0 0 54 54" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
        <rect x="1" y="1" width="52" height="52" rx="12" fill="#FEF2F2" stroke="#2A211B" strokeWidth="2.2" />
        <rect x="10" y="24" width="34" height="18" fill="#16324F" />
        <rect x="14" y="28" width="26" height="9" fill="#FFFFFF" />
        <rect x="16" y="13" width="22" height="6" fill="#DC2626" />
        <line x1="27" y1="19" x2="27" y2="24" stroke="#16324F" strokeWidth="3" />
      </svg>
    );
  }

  if (upper.includes('CNC') || upper.includes('MFG') || upper.includes('FLIP') || upper.includes('VACUUM')) {
    return (
      <svg width="54" height="54" viewBox="0 0 54 54" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
        <rect x="1" y="1" width="52" height="52" rx="12" fill="#FFFBEB" stroke="#2A211B" strokeWidth="2.2" />
        <rect x="18" y="8" width="18" height="10" fill="#16324F" />
        <polygon points="23,18 31,18 29,34 25,34" fill="#D97706" />
        <rect x="10" y="36" width="34" height="10" fill="#16324F" />
        <line x1="16" y1="36" x2="38" y2="36" stroke="#F59E0B" strokeWidth="2.5" />
      </svg>
    );
  }

  if (upper.includes('AERO') || upper.includes('ANSYS') || upper.includes('WK 04') || upper.includes('RIVAL')) {
    return (
      <svg width="54" height="54" viewBox="0 0 54 54" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
        <rect x="1" y="1" width="52" height="52" rx="12" fill="#F0F9FF" stroke="#2A211B" strokeWidth="2.2" />
        <path d="M8 18C18 18 24 12 36 12C42 12 46 15 46 15" stroke="#0284C7" strokeWidth="2.5" />
        <path d="M8 27C20 27 28 21 44 21" stroke="#16324F" strokeWidth="2.5" />
        <path d="M8 36H34C40 36 44 39 44 42" stroke="#0284C7" strokeWidth="2.5" />
      </svg>
    );
  }

  if (upper.includes('WORLD') || upper.includes('WK 20')) {
    return (
      <svg width="54" height="54" viewBox="0 0 54 54" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
        <rect x="1" y="1" width="52" height="52" rx="12" fill="#FEF3C7" stroke="#2A211B" strokeWidth="2.2" />
        <circle cx="27" cy="27" r="16" stroke="#16324F" strokeWidth="2" fill="#FFFFFF" />
        <ellipse cx="27" cy="27" rx="7" ry="16" stroke="#0284C7" strokeWidth="1.8" />
        <line x1="11" y1="27" x2="43" y2="27" stroke="#B45309" strokeWidth="1.8" />
      </svg>
    );
  }

  if (upper.includes('SPONSOR') || upper.includes('OPEN_DAY') || upper.includes('LIVERY') || upper.includes('CANVA') || upper.includes('PRINT')) {
    return (
      <svg width="54" height="54" viewBox="0 0 54 54" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
        <rect x="1" y="1" width="52" height="52" rx="12" fill="#EEF2FF" stroke="#2A211B" strokeWidth="2.2" />
        <rect x="12" y="10" width="30" height="34" fill="#FFFFFF" stroke="#16324F" strokeWidth="2" />
        <rect x="16" y="15" width="22" height="7" fill="#4F46E5" />
        <line x1="16" y1="28" x2="38" y2="28" stroke="#16324F" strokeWidth="2" />
        <line x1="16" y1="34" x2="31" y2="34" stroke="#DC2626" strokeWidth="2" />
      </svg>
    );
  }

  return (
    <svg width="54" height="54" viewBox="0 0 54 54" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      <rect x="1" y="1" width="52" height="52" rx="12" fill="#ECFDF5" stroke="#2A211B" strokeWidth="2.2" />
      <path d="M27 10L41 16V27C41 35 35 41 27 44C19 41 13 35 13 27V16L27 10Z" fill="#FFFFFF" stroke="#059669" strokeWidth="2" />
      <path d="M20 27L25 32L35 21" stroke="#2A211B" strokeWidth="2.5" />
    </svg>
  );
}

export function TrophyGraphic({
  tier,
  size = 64,
}: {
  tier: EndingResult['tier'];
  size?: number;
}) {
  if (tier === 'disaster') {
    return (
      <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
        <rect x="2" y="2" width="60" height="60" fill="#FEF2F2" stroke="#DC2626" strokeWidth="2" />
        <polygon points="32,12 52,48 12,48" fill="#FFFFFF" stroke="#DC2626" strokeWidth="2.5" />
        <rect x="30" y="24" width="4" height="12" fill="#16324F" />
        <rect x="30" y="40" width="4" height="4" fill="#DC2626" />
      </svg>
    );
  }

  const cupColor =
    tier === 'gold' ? '#F59E0B' : tier === 'silver' ? '#94A3B8' : '#D97706';
  const bgColor =
    tier === 'gold' ? '#FFFBEB' : tier === 'silver' ? '#F1F5F9' : '#FEF3C7';

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      <rect x="2" y="2" width="60" height="60" fill={bgColor} stroke="#16324F" strokeWidth="2" />
      <path
        d="M20 14H44V26C44 33 38.6 38 32 38C25.4 38 20 33 20 26V14Z"
        fill={cupColor}
        stroke="#16324F"
        strokeWidth="2"
      />
      <path d="M20 18H13V24C13 27 16 29 20 29" stroke="#16324F" strokeWidth="2" />
      <path d="M44 18H51V24C51 27 48 29 44 29" stroke="#16324F" strokeWidth="2" />
      <rect x="29" y="38" width="6" height="9" fill="#16324F" />
      <rect x="21" y="47" width="22" height="6" fill="#16324F" />
    </svg>
  );
}

export function CrewActivityGraphic({
  actionId,
  active,
}: {
  actionId: WeeklyActionId;
  active: boolean;
}) {
  if (actionId === 'aero_rd') {
    return (
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <rect x="1" y="1" width="62" height="62" fill="#F0F9FF" stroke="#0284C7" strokeWidth="2" />
        <path
          d="M8 22C20 22 28 14 44 14C50 14 54 17 56 17"
          stroke="#0284C7"
          strokeWidth="2.4"
          strokeDasharray="6 4"
          className={active ? 'svg-flow-dash' : undefined}
        />
        <path
          d="M8 32C22 32 30 25 54 25"
          stroke="#16324F"
          strokeWidth="2.4"
          strokeDasharray="6 4"
          className={active ? 'svg-flow-dash' : undefined}
        />
        <polygon points="16,46 28,39 48,41 52,46" fill="#16324F" />
        <circle cx="24" cy="48" r="4" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
        <circle cx="46" cy="48" r="4" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
      </svg>
    );
  }

  if (actionId === 'cnc_mfg') {
    return (
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <rect x="1" y="1" width="62" height="62" fill="#FFFBEB" stroke="#D97706" strokeWidth="2" />
        <g
          className={active ? 'svg-spin-slow' : undefined}
          style={{ transformOrigin: '32px 26px' }}
        >
          <circle cx="32" cy="26" r="10" stroke="#D97706" strokeWidth="3" />
          <path
            d="M32 10V16M32 36V42M16 26H22M42 26H48M20.7 14.7L25 19M39 33L43.3 37.3M43.3 14.7L39 19M25 33L20.7 37.3"
            stroke="#16324F"
            strokeWidth="2.5"
          />
        </g>
        <rect x="12" y="48" width="40" height="7" fill="#16324F" />
      </svg>
    );
  }

  if (actionId === 'track_test') {
    return (
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <rect x="1" y="1" width="62" height="62" fill="#ECFDF5" stroke="#059669" strokeWidth="2" />
        <circle cx="32" cy="26" r="14" stroke="#059669" strokeWidth="2.5" fill="#FFFFFF" />
        <path d="M28 8H36M32 8V12" stroke="#16324F" strokeWidth="2.5" />
        <line
          x1="32"
          y1="26"
          x2="40"
          y2="18"
          stroke="#DC2626"
          strokeWidth="2.5"
          className={active ? 'svg-spin-slow' : undefined}
          style={{ transformOrigin: '32px 26px' }}
        />
        <line x1="10" y1="50" x2="54" y2="50" stroke="#16324F" strokeWidth="2.5" />
        <rect
          x="14"
          y="43"
          width="16"
          height="6"
          fill="#0284C7"
          className={active ? 'svg-bar-pulse' : undefined}
        />
      </svg>
    );
  }

  if (actionId === 'docs_pit') {
    return (
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <rect x="1" y="1" width="62" height="62" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="2" />
        <rect x="14" y="10" width="36" height="44" fill="#FFFFFF" stroke="#16324F" strokeWidth="2" />
        <rect x="19" y="16" width="26" height="8" fill="#4F46E5" />
        <line
          x1="19"
          y1="31"
          x2="45"
          y2="31"
          stroke="#16324F"
          strokeWidth="2.5"
          className={active ? 'svg-bar-pulse' : undefined}
        />
        <line
          x1="19"
          y1="38"
          x2="40"
          y2="38"
          stroke="#0284C7"
          strokeWidth="2.5"
          className={active ? 'svg-bar-pulse' : undefined}
        />
        <line x1="19" y1="45" x2="34" y2="45" stroke="#DC2626" strokeWidth="2.5" />
      </svg>
    );
  }

  if (actionId === 'sponsor') {
    return (
      <svg
        width="64"
        height="64"
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        style={{ flexShrink: 0 }}
      >
        <rect x="1" y="1" width="62" height="62" fill="#F0FDFA" stroke="#0D9488" strokeWidth="2" />
        <rect
          x="14"
          y="36"
          width="8"
          height="16"
          fill="#0284C7"
          className={active ? 'svg-bar-pulse' : undefined}
        />
        <rect
          x="28"
          y="26"
          width="8"
          height="26"
          fill="#0D9488"
          className={active ? 'svg-bar-pulse' : undefined}
        />
        <rect
          x="42"
          y="16"
          width="8"
          height="36"
          fill="#16324F"
          className={active ? 'svg-bar-pulse' : undefined}
        />
        <path d="M12 24L28 16L48 11" stroke="#F59E0B" strokeWidth="2.5" />
      </svg>
    );
  }

  return (
    <svg
      width="64"
      height="64"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      style={{ flexShrink: 0 }}
    >
      <rect x="1" y="1" width="62" height="62" fill="#F1F5F9" stroke="#64748B" strokeWidth="2" />
      <path
        d="M18 28H42V40C42 45.5 37.5 50 32 50H28C22.5 50 18 45.5 18 40V28Z"
        fill="#FFFFFF"
        stroke="#16324F"
        strokeWidth="2.2"
      />
      <path
        d="M42 31H46C48.2 31 50 32.8 50 35C50 37.2 48.2 39 46 39H42"
        stroke="#16324F"
        strokeWidth="2.2"
      />
      <path
        d="M24 14V22M30 12V22M36 14V22"
        stroke="#0284C7"
        strokeWidth="2.2"
        className={active ? 'svg-steam-rise' : undefined}
      />
    </svg>
  );
}

const PLUMBOB_COLORS: Record<CrewMood, { main: string; light: string }> = {
  great: { main: '#10B981', light: '#A7F3D0' },
  good: { main: '#0284C7', light: '#BAE6FD' },
  tired: { main: '#F59E0B', light: '#FDE68A' },
  burnout: { main: '#EF4444', light: '#FECACA' },
};

export function PlumbobIcon({
  mood,
  size = 16,
}: {
  mood: CrewMood;
  size?: number;
}) {
  const c = PLUMBOB_COLORS[mood];
  return (
    <svg
      width={size}
      height={Math.round(size * 1.25)}
      viewBox="0 0 16 20"
      fill="none"
      aria-hidden="true"
      className="plumbob-float"
      style={{ flexShrink: 0 }}
    >
      <polygon
        points="8,1 15,10 8,19 1,10"
        fill={c.main}
        stroke="#16324F"
        strokeWidth="1.4"
      />
      <polygon points="8,1 15,10 8,10" fill={c.light} opacity="0.65" />
    </svg>
  );
}

export function CrewAvatarGraphic({
  member,
  mood = 'good',
  size = 46,
  showPlumbob = true,
}: {
  member: CrewMember;
  mood?: CrewMood;
  size?: number;
  showPlumbob?: boolean;
}) {
  const { hair, accessory } = member.avatarStyle;
  const bgTint =
    mood === 'great'
      ? '#ECFDF5'
      : mood === 'burnout'
        ? '#FEF2F2'
        : mood === 'tired'
          ? '#FFFBEB'
          : '#F8FAFC';

  return (
    <div
      style={{
        position: 'relative',
        width: size,
        height: size,
        flexShrink: 0,
        display: 'inline-flex',
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
      >
        <rect
          x="1"
          y="1"
          width="46"
          height="46"
          fill={bgTint}
          stroke={member.accentColor}
          strokeWidth="2"
        />
        {/* Shoulders / Team Jersey */}
        <path
          d="M8 46C9 36 16 33 24 33C32 33 39 36 40 46H8Z"
          fill={member.accentColor}
          stroke="#16324F"
          strokeWidth="1.6"
        />
        <path d="M20 33L24 39L28 33" fill="#FFFFFF" />

        {/* Hair Back (for bob / ponytail) */}
        {hair === 'bob' && (
          <path
            d="M12 18C12 10 36 10 36 18V31H12V18Z"
            fill="#1E293B"
          />
        )}
        {hair === 'ponytail' && (
          <path
            d="M32 13C38 14 41 21 38 29"
            stroke="#1E293B"
            strokeWidth="5"
            strokeLinecap="round"
          />
        )}

        {/* Face */}
        <circle
          cx="24"
          cy="22"
          r="10"
          fill="#FDE6C4"
          stroke="#16324F"
          strokeWidth="1.6"
        />

        {/* Hair Top */}
        {hair === 'spiky' && (
          <path
            d="M13 20L15 11L20 14L24 8L28 14L33 11L35 20C32 16 16 16 13 20Z"
            fill="#1E293B"
          />
        )}
        {hair === 'short' && (
          <path
            d="M14 20C14 11 34 11 34 20C30 16 18 16 14 20Z"
            fill="#1E293B"
          />
        )}
        {hair === 'bob' && (
          <path
            d="M14 19C15 11 33 11 34 19C29 15 19 15 14 19Z"
            fill="#1E293B"
          />
        )}
        {hair === 'ponytail' && (
          <path
            d="M14 20C14 11 34 11 34 20C29 15 19 15 14 20Z"
            fill="#1E293B"
          />
        )}
        {hair === 'curly' && (
          <path
            d="M13 19C12 12 18 10 21 12C24 9 28 10 30 12C34 11 36 15 35 19C30 16 18 16 13 19Z"
            fill="#334155"
          />
        )}
        {hair === 'cap' && (
          <g>
            <path d="M14 18C14 11 34 11 34 18H14Z" fill="#DC2626" stroke="#16324F" strokeWidth="1.4" />
            <rect x="13" y="16" width="25" height="3" fill="#16324F" />
          </g>
        )}

        {/* Eyes & Mood Expression */}
        {mood === 'tired' || mood === 'burnout' ? (
          <>
            <line x1="18.5" y1="22" x2="22" y2="22" stroke="#16324F" strokeWidth="1.8" />
            <line x1="26" y1="22" x2="29.5" y2="22" stroke="#16324F" strokeWidth="1.8" />
            <path d="M21 27.5C22.5 26 25.5 26 27 27.5" stroke="#16324F" strokeWidth="1.5" />
          </>
        ) : (
          <>
            <circle cx="20.2" cy="22" r="1.5" fill="#16324F" />
            <circle cx="27.8" cy="22" r="1.5" fill="#16324F" />
            {mood === 'great' ? (
              <path d="M20.5 26C22 28.5 26 28.5 27.5 26" stroke="#16324F" strokeWidth="1.6" />
            ) : (
              <line x1="21.5" y1="26.8" x2="26.5" y2="26.8" stroke="#16324F" strokeWidth="1.5" />
            )}
          </>
        )}

        {/* Accessories */}
        {accessory === 'glasses' && (
          <g stroke="#16324F" strokeWidth="1.3">
            <rect x="17" y="19.5" width="5.8" height="4.5" fill="rgba(255,255,255,0.3)" />
            <rect x="25.2" y="19.5" width="5.8" height="4.5" fill="rgba(255,255,255,0.3)" />
            <line x1="22.8" y1="21.5" x2="25.2" y2="21.5" />
          </g>
        )}
        {accessory === 'goggles' && (
          <g>
            <rect x="15" y="12.5" width="18" height="4.5" fill="#0284C7" stroke="#16324F" strokeWidth="1.2" />
            <line x1="24" y1="12.5" x2="24" y2="17" stroke="#16324F" strokeWidth="1.2" />
          </g>
        )}
        {accessory === 'headset' && (
          <g>
            <path d="M13 22C13 14 35 14 35 22" stroke="#16324F" strokeWidth="1.8" />
            <rect x="11.5" y="19.5" width="3" height="6" fill="#0284C7" />
            <rect x="33.5" y="19.5" width="3" height="6" fill="#0284C7" />
          </g>
        )}

        {/* Sweat drop if burnout */}
        {mood === 'burnout' && (
          <path d="M35 18L37 22C37 23.2 36 24 35 24C34 24 33 23.2 33 22L35 18Z" fill="#38BDF8" />
        )}
      </svg>

      {showPlumbob && (
        <div style={{ position: 'absolute', top: -7, right: -4 }}>
          <PlumbobIcon mood={mood} size={13} />
        </div>
      )}
    </div>
  );
}

export type UiIconName =
  | 'trophy'
  | 'volume-on'
  | 'volume-off'
  | 'warning'
  | 'dice'
  | 'lock'
  | 'bolt'
  | 'chain'
  | 'star'
  | 'check'
  | 'close'
  | 'envelope'
  | 'cup'
  | 'scale'
  | 'clock'
  | 'notebook'
  | 'wrench'
  | 'spark';

export function UiIcon({
  name,
  size = 16,
}: {
  name: UiIconName;
  size?: number;
}) {
  const s = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.1,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
    style: { flexShrink: 0 },
  };

  switch (name) {
    case 'trophy':
      return (
        <svg {...s}>
          <path d="M7 4h10v6a5 5 0 0 1-10 0V4z" />
          <path d="M7 6H4v2a3 3 0 0 0 3 3" />
          <path d="M17 6h3v2a3 3 0 0 1-3 3" />
          <line x1="12" y1="15" x2="12" y2="19" />
          <line x1="8" y1="20" x2="16" y2="20" />
        </svg>
      );
    case 'volume-on':
      return (
        <svg {...s}>
          <polygon points="11 5 6 9 3 9 3 15 6 15 11 19 11 5" />
          <path d="M15.5 8.5a5 5 0 0 1 0 7" />
          <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
        </svg>
      );
    case 'volume-off':
      return (
        <svg {...s}>
          <polygon points="11 5 6 9 3 9 3 15 6 15 11 19 11 5" />
          <line x1="21" y1="9" x2="15" y2="15" />
          <line x1="15" y1="9" x2="21" y2="15" />
        </svg>
      );
    case 'warning':
      return (
        <svg {...s}>
          <path d="M12 3l9 16H3L12 3z" />
          <line x1="12" y1="9" x2="12" y2="13.5" />
          <circle cx="12" cy="16.5" r="0.8" fill="currentColor" />
        </svg>
      );
    case 'dice':
      return (
        <svg {...s}>
          <rect x="3.5" y="3.5" width="17" height="17" rx="3" />
          <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" />
          <circle cx="12" cy="12" r="1.2" fill="currentColor" />
          <circle cx="15.5" cy="15.5" r="1.2" fill="currentColor" />
        </svg>
      );
    case 'lock':
      return (
        <svg {...s}>
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      );
    case 'bolt':
      return (
        <svg {...s}>
          <polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2" />
        </svg>
      );
    case 'chain':
      return (
        <svg {...s}>
          <path d="M10 13a4 4 0 0 0 5.5 0l3-3a4 4 0 0 0-5.5-5.5l-1.5 1.5" />
          <path d="M14 11a4 4 0 0 0-5.5 0l-3 3a4 4 0 0 0 5.5 5.5l1.5-1.5" />
        </svg>
      );
    case 'star':
      return (
        <svg {...s}>
          <polygon points="12 3 14.8 8.8 21 9.6 16.4 14 17.6 20.2 12 17.1 6.4 20.2 7.6 14 3 9.6 9.2 8.8 12 3" />
        </svg>
      );
    case 'check':
      return (
        <svg {...s}>
          <polyline points="4 12.5 9.5 18 20 6.5" />
        </svg>
      );
    case 'close':
      return (
        <svg {...s}>
          <line x1="6" y1="6" x2="18" y2="18" />
          <line x1="18" y1="6" x2="6" y2="18" />
        </svg>
      );
    case 'envelope':
      return (
        <svg {...s}>
          <rect x="3" y="5.5" width="18" height="13" rx="2" />
          <polyline points="4 7 12 13 20 7" />
        </svg>
      );
    case 'cup':
      return (
        <svg {...s}>
          <path d="M4 10h11v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-4z" />
          <path d="M15 11h2.5a2 2 0 0 1 0 4H15" />
          <path d="M8 5c0 1.2 1.2 1.5 1.2 2.8" />
          <path d="M11.5 5c0 1.2 1.2 1.5 1.2 2.8" />
        </svg>
      );
    case 'scale':
      return (
        <svg {...s}>
          <path d="M6 19h12l-1-9H7l-1 9z" />
          <path d="M9 10V7a3 3 0 0 1 6 0v3" />
        </svg>
      );
    case 'clock':
      return (
        <svg {...s}>
          <circle cx="12" cy="12" r="9" />
          <polyline points="12 7 12 12 15.5 14" />
        </svg>
      );
    case 'notebook':
      return (
        <svg {...s}>
          <rect x="5" y="3.5" width="14" height="17" rx="2" />
          <line x1="9" y1="8.5" x2="15" y2="8.5" />
          <line x1="9" y1="12.5" x2="15" y2="12.5" />
          <line x1="9" y1="16.5" x2="13" y2="16.5" />
        </svg>
      );
    case 'wrench':
      return (
        <svg {...s}>
          <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4l-5.6 5.6a1.5 1.5 0 0 0 2.1 2.1l5.6-5.6a4 4 0 0 0 5.4-5.4l-2.3 2.3-2.1-2.1 2.3-2.3z" />
        </svg>
      );
    case 'spark':
      return (
        <svg {...s}>
          <path d="M12 3v5M12 16v5M4.5 12H9M15 12h4.5M6.8 6.8l3.2 3.2M14 14l3.2 3.2M17.2 6.8L14 10M10 14l-3.2 3.2" />
        </svg>
      );
  }
}
