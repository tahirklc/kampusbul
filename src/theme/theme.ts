export interface ThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  primary: string;
  primaryDark: string;
  primaryLight: string;
  primarySoft: string;
  accent: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderLight: string;
  lost: string;
  lostSoft: string;
  lostText: string;
  found: string;
  foundSoft: string;
  foundText: string;
  resolved: string;
  resolvedSoft: string;
  resolvedText: string;
  danger: string;
  white: string;
  shadow: string;
  darkBg: string;
  rewardBg: string;
  rewardText: string;
}

export const COLORS: ThemeColors = {
  background: '#F5F7FB',
  surface: '#FFFFFF',
  surfaceMuted: '#EFF3F9',
  primary: '#2563EB',
  primaryDark: '#1E40AF',
  primaryLight: '#3B82F6',
  primarySoft: '#E0ECFF',
  accent: '#6366F1',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  lost: '#EF4444',
  lostSoft: '#FEE2E2',
  lostText: '#B91C1C',
  found: '#10B981',
  foundSoft: '#D1FAE5',
  foundText: '#047857',
  resolved: '#F59E0B',
  resolvedSoft: '#FEF3C7',
  resolvedText: '#B45309',
  danger: '#DC2626',
  white: '#FFFFFF',
  shadow: '#0F172A',
  darkBg: '#0F172A',
  rewardBg: '#FFF7ED',
  rewardText: '#C2410C',
};

export const DARK_COLORS: ThemeColors = {
  background: '#090F1E',
  surface: '#111A2E',
  surfaceMuted: '#1B2742',
  primary: '#3B82F6',
  primaryDark: '#93C5FD',
  primaryLight: '#60A5FA',
  primarySoft: 'rgba(59, 130, 246, 0.2)',
  accent: '#818CF8',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#64748B',
  border: '#1E2D4A',
  borderLight: '#17233B',
  lost: '#F87171',
  lostSoft: 'rgba(239, 68, 68, 0.2)',
  lostText: '#FCA5A5',
  found: '#34D399',
  foundSoft: 'rgba(16, 185, 129, 0.2)',
  foundText: '#6EE7B7',
  resolved: '#FBBF24',
  resolvedSoft: 'rgba(245, 158, 11, 0.2)',
  resolvedText: '#FCD34D',
  danger: '#F87171',
  white: '#FFFFFF',
  shadow: '#000000',
  darkBg: '#090F1E',
  rewardBg: 'rgba(249, 115, 22, 0.2)',
  rewardText: '#FDBA74',
};

export const GRADIENTS = {
  splash: ['#0B1120', '#1E3A8A', '#2563EB'] as readonly [string, string, string],
  hero: ['#0F172A', '#1E3A8A', '#2563EB'] as readonly [string, string, string],
  primaryBtn: ['#2563EB', '#4F46E5'] as readonly [string, string],
  lostCard: ['#FFF1F2', '#FFE4E6'] as readonly [string, string],
  foundCard: ['#ECFDF5', '#D1FAE5'] as readonly [string, string],
  resolvedCard: ['#FFFBEB', '#FEF3C7'] as readonly [string, string],
  profile: ['#0F172A', '#1D4ED8', '#3B82F6'] as readonly [string, string, string],
};

export const DARK_GRADIENTS: typeof GRADIENTS = {
  splash: ['#050814', '#172554', '#1D4ED8'],
  hero: ['#050814', '#14224A', '#1D4ED8'],
  primaryBtn: ['#2563EB', '#4F46E5'],
  lostCard: ['#2B1218', '#451A22'],
  foundCard: ['#0A2720', '#113A2F'],
  resolvedCard: ['#2B2110', '#423015'],
  profile: ['#050814', '#172554', '#1E40AF'],
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  xxl: 30,
  full: 999,
} as const;
