export interface ThemeColors {
  background: string;
  surface: string;
  surfaceMuted: string;
  primary: string;
  primaryDark: string;
  primaryLight: string;
  primarySoft: string;
  primaryOnPrimary: string;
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
  background: '#F4F4F6',
  surface: '#FFFFFF',
  surfaceMuted: '#ECECEF',
  primary: '#111114',
  primaryDark: '#09090B',
  primaryLight: '#27272A',
  primarySoft: '#EAEAEF',
  primaryOnPrimary: '#FFFFFF',
  accent: '#3F3F46',
  text: '#09090B',
  textSecondary: '#52525B',
  textMuted: '#8E8E98',
  border: '#E4E4E7',
  borderLight: '#F0F0F3',
  lost: '#E11D48',
  lostSoft: '#FFE4E6',
  lostText: '#BE123C',
  found: '#10B981',
  foundSoft: '#D1FAE5',
  foundText: '#047857',
  resolved: '#F59E0B',
  resolvedSoft: '#FEF3C7',
  resolvedText: '#B45309',
  danger: '#E11D48',
  white: '#FFFFFF',
  shadow: '#000000',
  darkBg: '#09090B',
  rewardBg: '#FFF7ED',
  rewardText: '#C2410C',
};

export const DARK_COLORS: ThemeColors = {
  background: '#050507',
  surface: '#111114',
  surfaceMuted: '#1C1C21',
  primary: '#F4F4F5',
  primaryDark: '#FFFFFF',
  primaryLight: '#D4D4D8',
  primarySoft: 'rgba(255, 255, 255, 0.11)',
  primaryOnPrimary: '#09090B',
  accent: '#A1A1AA',
  text: '#FAFAFA',
  textSecondary: '#A1A1AA',
  textMuted: '#71717A',
  border: '#27272A',
  borderLight: '#1B1B1F',
  lost: '#FB7185',
  lostSoft: 'rgba(225, 29, 72, 0.2)',
  lostText: '#FDA4AF',
  found: '#34D399',
  foundSoft: 'rgba(16, 185, 129, 0.18)',
  foundText: '#6EE7B7',
  resolved: '#FBBF24',
  resolvedSoft: 'rgba(245, 158, 11, 0.18)',
  resolvedText: '#FCD34D',
  danger: '#FB7185',
  white: '#FFFFFF',
  shadow: '#000000',
  darkBg: '#050507',
  rewardBg: 'rgba(249, 115, 22, 0.18)',
  rewardText: '#FDBA74',
};

export const GRADIENTS = {
  splash: ['#050507', '#111115', '#1F1F26'] as readonly [string, string, string],
  hero: ['#070709', '#141418', '#222229'] as readonly [string, string, string],
  primaryBtn: ['#111114', '#27272D'] as readonly [string, string],
  lostCard: ['#FFF1F2', '#FFE4E6'] as readonly [string, string],
  foundCard: ['#ECFDF5', '#D1FAE5'] as readonly [string, string],
  resolvedCard: ['#FFFBEB', '#FEF3C7'] as readonly [string, string],
  profile: ['#070709', '#141418', '#24242B'] as readonly [string, string, string],
};

export const DARK_GRADIENTS: typeof GRADIENTS = {
  splash: ['#000000', '#0D0D10', '#1A1A20'],
  hero: ['#050507', '#101014', '#1C1C22'],
  primaryBtn: ['#27272D', '#3B3B45'],
  lostCard: ['#240F15', '#36151E'],
  foundCard: ['#0A1F1A', '#112E27'],
  resolvedCard: ['#241C0D', '#352812'],
  profile: ['#050507', '#111116', '#1E1E25'],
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
