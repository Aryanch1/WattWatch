import { useWindowDimensions } from 'react-native';
/**
 * WattWatch design tokens. Identity: "warm solar editorial". Ivory
 * ground #FFF9EE, sunflower amber #F2A007 as the one strong theme
 * color, charcoal ink, sky accent for standby/phantom data.
 * Bricolage Grotesque display type, a typographic hero with a huge
 * monthly cost number under a sun arc, horizontal energy bars as the
 * recurring motif, left rail nav on wide screens and a warm ivory
 * bottom bar with a rising sun marker on phones.
 */
export const palette = {
  amber: '#F2A007', amberDeep: '#B96F00', amberSoft: '#FDEBC8', amberPale: '#FFF3D9',
  ivory: '#FFF9EE', ivoryDeep: '#F7ECD4',
  surface: '#FFFDF7', surfaceSoft: '#FBF1DC',
  ink: '#26221C', inkSoft: '#5C554A', inkLight: '#978C7A',
  body: '#3E382E', line: 'rgba(38, 34, 28, 0.16)',
  sky: '#2E7FA8', skySoft: '#DCEEF6',
  ok: '#3E7C3A', okSoft: '#E2EFD9',
  warn: '#9A6206', warnSoft: '#FDEBC8',
  error: '#B3261E', errorSoft: '#FBE3E0',
  glass: 'rgba(255, 253, 247, 0.88)', glassStrong: 'rgba(255, 253, 247, 0.97)',
} as const;
export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 } as const;
export const radii = { sm: 10, md: 16, card: 28, sheet: 36, pill: 999, input: 16 } as const;
export const font = { display: 'BricolageGrotesque_800ExtraBold', displayHeavy: 'BricolageGrotesque_800ExtraBold', bold: 'BricolageGrotesque_600SemiBold' } as const;
export const type = {
  display: { fontFamily: font.display, fontSize: 36, lineHeight: 40, letterSpacing: -0.5 },
  displayWide: { fontFamily: font.display, fontSize: 50, lineHeight: 54, letterSpacing: -0.8 },
  heroNumber: { fontFamily: font.display, fontSize: 64, lineHeight: 66, letterSpacing: -1.4 },
  title: { fontFamily: font.display, fontSize: 23, lineHeight: 28, letterSpacing: -0.3 },
  subtitle: { fontSize: 17, lineHeight: 24, fontWeight: '700' as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  bodyStrong: { fontSize: 15, lineHeight: 22, fontWeight: '700' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '600' as const, letterSpacing: 0.6 },
  label: { fontSize: 11, lineHeight: 14, fontWeight: '700' as const, letterSpacing: 1.2 },
} as const;
export const shadows = {
  card: { shadowColor: '#8A5A00', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.14, shadowRadius: 22, elevation: 6 },
  glow: { shadowColor: '#F2A007', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.45, shadowRadius: 18, elevation: 8 },
  float: { shadowColor: '#8A5A00', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.11, shadowRadius: 12, elevation: 3 },
} as const;
export type Breakpoint = 'compact' | 'medium' | 'wide' | 'desktop';
export interface Responsive { breakpoint: Breakpoint; width: number; contentMaxWidth: number; pad: number; columns: number; twoPane: boolean; rail: boolean; display: typeof type.display | typeof type.displayWide; }
/** Breakpoints: <600 phones (360/390/430), 600 foldable folded, 840 tablet/unfolded (left rail + two pane), 1280 desktop (1024/1440 covered). Bottom bar below 840. */
export function useResponsive(): Responsive {
  const { width } = useWindowDimensions();
  if (width < 600) return { breakpoint: 'compact', width, contentMaxWidth: width, pad: 18, columns: 2, twoPane: false, rail: false, display: type.display };
  if (width < 840) return { breakpoint: 'medium', width, contentMaxWidth: 680, pad: 24, columns: 4, twoPane: false, rail: false, display: type.displayWide };
  if (width < 1280) return { breakpoint: 'wide', width, contentMaxWidth: 1020, pad: 30, columns: 4, twoPane: true, rail: true, display: type.displayWide };
  return { breakpoint: 'desktop', width, contentMaxWidth: 1160, pad: 36, columns: 4, twoPane: true, rail: true, display: type.displayWide };
}
