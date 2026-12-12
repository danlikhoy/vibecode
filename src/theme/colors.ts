export type Palette = {
  surface: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  error: string;
  errorContainer: string;
  onErrorContainer: string;
  outline: string;
  outlineVariant: string;
  onSurface: string;
  onSurfaceVariant: string;
  glass: string;
  glassStroke: string;
  glassLens: string;
  bg: string;
  elevated: string;
  sunken: string;
  border: string;
  text: string;
  muted: string;
  faint: string;
  accent: string;
  accentSoft: string;
  onAccent: string;
  good: string;
  goodSoft: string;
  warn: string;
  warnSoft: string;
  bad: string;
  badSoft: string;
  codeKey: string;
  codeStr: string;
  codeNum: string;
  codeCom: string;
  codeTag: string;
};

type Seed = Omit<Palette, 'bg' | 'elevated' | 'sunken' | 'border' | 'text' | 'muted' | 'faint' | 'accent' | 'accentSoft' | 'onAccent' | 'warn' | 'warnSoft'>;

function palette(tokens: Seed): Palette {
  return {
    ...tokens,
    bg: tokens.surface,
    elevated: tokens.surfaceContainerHigh,
    sunken: tokens.surfaceContainerLow,
    border: tokens.outlineVariant,
    text: tokens.onSurface,
    muted: tokens.onSurfaceVariant,
    faint: tokens.outline,
    accent: tokens.primary,
    accentSoft: tokens.glassLens,
    onAccent: tokens.onPrimary,
    warn: tokens.tertiary,
    warnSoft: tokens.tertiaryContainer,
  };
}

export const lightPalette: Palette = palette({
  surface: '#F2F2F7',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#FFFFFF',
  surfaceContainer: 'rgba(118,118,128,0.12)',
  surfaceContainerHigh: '#FFFFFF',
  surfaceContainerHighest: '#E5E5EA',
  primary: '#007AFF',
  onPrimary: '#FFFFFF',
  primaryContainer: '#007AFF',
  onPrimaryContainer: '#FFFFFF',
  secondaryContainer: '#FFFFFF',
  onSecondaryContainer: '#000000',
  tertiary: '#5856D6',
  tertiaryContainer: 'rgba(88,86,214,0.14)',
  onTertiaryContainer: '#5856D6',
  error: '#FF3B30',
  errorContainer: 'rgba(255,59,48,0.12)',
  onErrorContainer: '#FF3B30',
  outline: 'rgba(60,60,67,0.3)',
  outlineVariant: 'rgba(60,60,67,0.14)',
  onSurface: '#000000',
  onSurfaceVariant: 'rgba(60,60,67,0.6)',
  glass: 'rgba(255,255,255,0.72)',
  glassStroke: 'rgba(255,255,255,0.55)',
  glassLens: 'rgba(0,122,255,0.12)',
  good: '#34C759',
  goodSoft: 'rgba(52,199,89,0.14)',
  bad: '#FF3B30',
  badSoft: 'rgba(255,59,48,0.10)',
  codeKey: '#5856D6',
  codeStr: '#248A3D',
  codeNum: '#B25000',
  codeCom: 'rgba(60,60,67,0.45)',
  codeTag: '#007AFF',
});

export const darkPalette: Palette = palette({
  surface: '#000000',
  surfaceContainerLowest: '#1C1C1E',
  surfaceContainerLow: '#1C1C1E',
  surfaceContainer: 'rgba(118,118,128,0.24)',
  surfaceContainerHigh: '#1C1C1E',
  surfaceContainerHighest: '#2C2C2E',
  primary: '#0A84FF',
  onPrimary: '#FFFFFF',
  primaryContainer: '#0A84FF',
  onPrimaryContainer: '#FFFFFF',
  secondaryContainer: '#3A3A3C',
  onSecondaryContainer: '#FFFFFF',
  tertiary: '#5E5CE6',
  tertiaryContainer: 'rgba(94,92,230,0.28)',
  onTertiaryContainer: '#FFFFFF',
  error: '#FF453A',
  errorContainer: 'rgba(255,69,58,0.18)',
  onErrorContainer: '#FF453A',
  outline: 'rgba(235,235,245,0.3)',
  outlineVariant: 'rgba(84,84,88,0.65)',
  onSurface: '#FFFFFF',
  onSurfaceVariant: 'rgba(235,235,245,0.6)',
  glass: 'rgba(28,28,30,0.76)',
  glassStroke: 'rgba(255,255,255,0.14)',
  glassLens: 'rgba(10,132,255,0.18)',
  good: '#30D158',
  goodSoft: 'rgba(48,209,88,0.16)',
  bad: '#FF453A',
  badSoft: 'rgba(255,69,58,0.14)',
  codeKey: '#B8B6FF',
  codeStr: '#30D158',
  codeNum: '#FFB340',
  codeCom: 'rgba(235,235,245,0.4)',
  codeTag: '#64B5FF',
});
