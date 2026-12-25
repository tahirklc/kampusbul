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
  background: '#FFFFFF',
  surface: '#F6F6F7',
  surfaceMuted: '#EFEFF1',
  primary: '#111111',
  primaryDark: '#000000',
  primaryLight: '#2C2C2E',
  primarySoft: '#F2F2F4',
  primaryOnPrimary: '#FFFFFF',
  accent: '#52525B',
  text: '#111111',
  textSecondary: '#636366',
  textMuted: '#8E8E93',
  border: '#E5E5EA',
  borderLight: '#F2F2F7',
  lost: '#E11D48',
  lostSoft: '#FFF1F2',
  lostText: '#BE123C',
  found: '#10B981',
  foundSoft: '#ECFDF5',
  foundText: '#047857',
  resolved: '#D97706',
  resolvedSoft: '#FFFBEB',
  resolvedText: '#B45309',
  danger: '#E11D48',
  white: '#FFFFFF',
  shadow: '#000000',
  darkBg: '#000000',
  rewardBg: '#F6F6F7',
  rewardText: '#111111',
};

export const DARK_COLORS: ThemeColors = {
  background: '#000000',
  surface: '#121214',
  surfaceMuted: '#1C1C1F',
  primary: '#FFFFFF',
  primaryDark: '#FFFFFF',
  primaryLight: '#E4E4E7',
  primarySoft: '#1C1C1F',
  primaryOnPrimary: '#000000',
  accent: '#A1A1AA',
  text: '#FFFFFF',
  textSecondary: '#A1A1AA',
  textMuted: '#636366',
  border: '#232327',
  borderLight: '#18181B',
  lost: '#FB7185',
  lostSoft: 'rgba(225, 29, 72, 0.16)',
  lostText: '#FDA4AF',
  found: '#34D399',
  foundSoft: 'rgba(16, 185, 129, 0.16)',
  foundText: '#6EE7B7',
  resolved: '#FBBF24',
  resolvedSoft: 'rgba(217, 119, 6, 0.16)',
  resolvedText: '#FCD34D',
  danger: '#FB7185',
  white: '#FFFFFF',
  shadow: '#000000',
  darkBg: '#000000',
  rewardBg: '#18181B',
  rewardText: '#F4F4F5',
};

export const GRADIENTS = {
  splash: ['#000000', '#000000', '#0A0A0C'] as readonly [string, string, string],
  hero: ['#000000', '#09090B', '#141417'] as readonly [string, string, string],
  primaryBtn: ['#111111', '#111111'] as readonly [string, string],
  lostCard: ['#F6F6F7', '#EFEFF1'] as readonly [string, string],
  foundCard: ['#F6F6F7', '#EFEFF1'] as readonly [string, string],
  resolvedCard: ['#F6F6F7', '#EFEFF1'] as readonly [string, string],
  profile: ['#000000', '#09090B', '#121214'] as readonly [string, string, string],
};

export const DARK_GRADIENTS: typeof GRADIENTS = {
  splash: ['#000000', '#000000', '#0A0A0C'],
  hero: ['#000000', '#09090B', '#121214'],
  primaryBtn: ['#FFFFFF', '#FFFFFF'],
  lostCard: ['#141416', '#1B1B1F'],
  foundCard: ['#141416', '#1B1B1F'],
  resolvedCard: ['#141416', '#1B1B1F'],
  profile: ['#000000', '#09090B', '#121214'],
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
  xs: 6,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 26,
  full: 999,
} as const;
