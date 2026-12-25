import type { CarTuning, LiveryConfig, LiveryPattern } from '../types.ts';

export interface LiveryColorOption {
  hex: string;
  name: string;
}

export interface LiveryPatternOption {
  id: LiveryPattern;
  name: string;
  hint: string;
}

export const LIVERY_PRIMARY_COLORS: LiveryColorOption[] = [
  { hex: '#16324F', name: '深工藍' },
  { hex: '#E05328', name: '烈焰橙' },
  { hex: '#1F5E4B', name: '切割墊綠' },
  { hex: '#ECE4D5', name: '象牙白' },
  { hex: '#23272D', name: '碳黑灰' },
  { hex: '#C89B3C', name: '黃銅金' },
];

export const LIVERY_ACCENT_COLORS: LiveryColorOption[] = [
  { hex: '#C8A45D', name: '工坊金' },
  { hex: '#FFFDF8', name: '純白紙' },
  { hex: '#E05328', name: '賽道橙' },
  { hex: '#38BDF8', name: '氣動藍' },
  { hex: '#16324F', name: '海軍藍' },
  { hex: '#10B981', name: '翡翠綠' },
];

export const LIVERY_PATTERNS: LiveryPatternOption[] = [
  {
    id: 'solid',
    name: '純色烤漆',
    hint: '極簡工程車殼，突顯主體曲面與邊界線條。',
  },
  {
    id: 'stripe',
    name: '縱向雙線',
    hint: '貫穿鼻錐與尾翼的經典賽道雙條紋塗裝。',
  },
  {
    id: 'chevron',
    name: '箭矢氣流',
    hint: '前掠幾何折線，強化側箱高速動感。',
  },
];

export const DEFAULT_LIVERY: LiveryConfig = {
  primaryColor: '#16324F',
  accentColor: '#C8A45D',
  pattern: 'stripe',
  racingNumber: '11',
};

export const DEFAULT_TUNING: CarTuning = {
  noseLength: 0,
  wingAngle: 0,
  ballastShift: 0,
};

export function normalizeRacingNumber(raw: string): string {
  const cleaned = raw.replace(/[^\d-]/g, '');
  const parsed = Number.parseInt(cleaned, 10);
  if (!Number.isFinite(parsed)) {
    return DEFAULT_LIVERY.racingNumber;
  }
  const clamped = Math.max(1, Math.min(99, parsed));
  return String(clamped).padStart(2, '0');
}
