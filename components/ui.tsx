import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { usePathname, useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withRepeat, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { SunMark } from '@/lib/icons';
import { font, palette, radii, shadows, type, useResponsive } from '@/lib/theme';

/** Sun arc backdrop: concentric sunrise arcs rising from the top right, editorial and quiet. */
export function SunArcs() {
  return (
    <Svg width="100%" height={340} style={styles.arcs} pointerEvents="none" viewBox="0 0 400 340" preserveAspectRatio="xMaxYMin slice">
      {[150, 118, 86, 54].map((r, i) => (
        <Path key={r} d={'M ' + (400 - r) + ' 40 A ' + r + ' ' + r + ' 0 0 1 400 ' + (40 + r)}
          fill="none" stroke={palette.amber} strokeWidth={2} opacity={0.10 + i * 0.07} />
      ))}
      <Circle cx={400} cy={40} r={26} fill={palette.amber} opacity={0.22} />
    </Svg>
  );
}
/** Two-layer frosted glass: outer view carries background + shadow, inner overflow:hidden view clips the BlurView. A bare BlurView paints a hard plate on Android. */
export function GlassCard({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return (
    <View style={[styles.glassOuter, style]}>
      <View style={styles.glassClip}>
        <BlurView intensity={36} tint="light" style={StyleSheet.absoluteFill} />
        <View style={styles.glassInner}>{children}</View>
      </View>
    </View>
  );
}
/** House card: warm editorial panel with a sunrise notch on the top edge. */
export function SolarCard({ children, style, highlight }: { children: React.ReactNode; style?: ViewStyle; highlight?: boolean }) {
  return (
    <View style={[styles.solarCard, shadows.float, highlight ? styles.solarHighlight : null, style]}>
      <View style={styles.notch} pointerEvents="none" />
      {children}
    </View>
  );
}
/** Horizontal energy bar: amber running share with a sky standby tail. */
export function EnergyBar({ share, standbyShare, label }: { share: number; standbyShare: number; label: string }) {
  const run = Math.max(0, Math.min(1, share));
  const stand = Math.max(0, Math.min(1 - run, standbyShare));
  return (
    <View style={styles.barTrack} accessibilityLabel={label}>
      <View style={[styles.barRun, { width: (Math.max(run * 100, run > 0 ? 2 : 0) + '%') as never }]} />
      {stand > 0 ? <View style={[styles.barStand, { width: (Math.max(stand * 100, 1.5) + '%') as never }]} /> : null}
    </View>
  );
}
export function PrimaryButton({ label, onPress, disabled, tone = 'amber' }: { label: string; onPress: () => void; disabled?: boolean; tone?: 'amber' | 'ink' }) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const colors = tone === 'ink' ? [palette.ink, '#14110C'] as const : [palette.amber, palette.amberDeep] as const;
  return (
    <Animated.View style={[animated, { opacity: disabled ? 0.55 : 1 }]}>
      <Pressable onPress={() => { void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); onPress(); }}
        onPressIn={() => { scale.value = withSpring(0.95, { damping: 12, stiffness: 300 }); }}
        onPressOut={() => { scale.value = withSpring(1, { damping: 10, stiffness: 260 }); }}
        disabled={disabled} accessibilityRole="button">
        <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={[styles.primaryButton, shadows.glow]}>
          <Text style={[styles.primaryButtonText, tone === 'amber' ? styles.primaryButtonTextInk : null]}>{label}</Text>
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}
export function GhostButton({ label, onPress }: { label: string; onPress: () => void }) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Animated.View style={animated}>
      <Pressable onPress={onPress}
        onPressIn={() => { scale.value = withSpring(0.95, { damping: 12, stiffness: 300 }); }}
        onPressOut={() => { scale.value = withSpring(1, { damping: 10, stiffness: 260 }); }}
        accessibilityRole="button" style={styles.ghostButton}>
        <Text style={styles.ghostButtonText}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}
export function Chip({ label, icon, selected, onPress, danger }: { label: string; icon?: string; selected: boolean; onPress: () => void; danger?: boolean }) {
  const scale = useSharedValue(1);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const selectedStyle = danger ? styles.chipDanger : styles.chipSelected;
  return (
    <Animated.View style={animated}>
      <Pressable onPress={() => { scale.value = withSpring(1.1, { damping: 8, stiffness: 400 }, () => { scale.value = withSpring(1, { damping: 10, stiffness: 300 }); }); void Haptics.selectionAsync(); onPress(); }}
        accessibilityRole="button" accessibilityState={{ selected }}
        style={[styles.chip, selected ? selectedStyle : styles.chipPlain]}>
        {icon ? <Ionicons name={icon as never} size={17} color={selected ? palette.ink : palette.ink} /> : null}
        <Text style={[styles.chipText, selected ? styles.chipTextSelected : styles.chipTextPlain]}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}
export function Field({ label, ...props }: { label: string } & TextInputProps) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput placeholderTextColor={palette.inkLight} style={styles.fieldInput} {...props} />
    </View>
  );
}
export function Stepper({ label, value, unit, step = 1, min = 0, max = 100, onChange, format }: {
  label: string; value: number; unit: string; step?: number; min?: number; max?: number; onChange: (v: number) => void; format?: (v: number) => string;
}) {
  const bump = (d: number) => { void Haptics.selectionAsync(); onChange(Math.round(Math.max(min, Math.min(max, value + d)) * 100) / 100); };
  return (
    <View style={styles.stepperWrap}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.stepperRow}>
        <Pressable accessibilityRole="button" accessibilityLabel={'Less ' + label} onPress={() => bump(-step)} style={styles.stepBtn}>
          <Ionicons name="remove" size={20} color={palette.ink} />
        </Pressable>
        <Text style={styles.stepValue}>{format ? format(value) : value}<Text style={styles.stepUnit}> {unit}</Text></Text>
        <Pressable accessibilityRole="button" accessibilityLabel={'More ' + label} onPress={() => bump(step)} style={styles.stepBtn}>
          <Ionicons name="add" size={20} color={palette.ink} />
        </Pressable>
      </View>
    </View>
  );
}
export function SectionTitle({ children }: { children: string }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}
export function Badge({ label, tone = 'demo' }: { label: string; tone?: 'demo' | 'live' }) {
  return <View style={[styles.badge, tone === 'live' ? styles.badgeLive : styles.badgeDemo]}><Text style={styles.badgeText}>{label}</Text></View>;
}
export function Rise({ index = 0, children, style }: { index?: number; children: React.ReactNode; style?: ViewStyle }) {
  const t = useSharedValue(0);
  useEffect(() => { t.value = withDelay(index * 70, withSpring(1, { damping: 16, stiffness: 180 })); }, [index, t]);
  const animated = useAnimatedStyle(() => ({ opacity: t.value, transform: [{ translateY: (1 - t.value) * 18 }] }));
  return <Animated.View style={[animated, style]}>{children}</Animated.View>;
}
/**
 * Custom refresh motif: a sun rising with rays charging, scrubbed by
 * the pull on native and by the header button on web. Native pull
 * uses RefreshControl with the same amber tint.
 */
export function SunRefresh({ active, onPress }: { active: boolean; onPress?: () => void }) {
  const t = useSharedValue(0.2);
  useEffect(() => {
    if (active) t.value = withRepeat(withTiming(1, { duration: 700 }), -1, true);
    else t.value = withSpring(0.2, { damping: 14, stiffness: 160 });
  }, [active, t]);
  const rise = useAnimatedStyle(() => ({
    opacity: 0.45 + t.value * 0.55,
    transform: [{ translateY: (1 - t.value) * 7 }, { scale: 0.9 + t.value * 0.18 }],
  }));
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel="Refresh your energy numbers" style={styles.refreshBtn}>
      <View style={styles.refreshWell}>
        <Animated.View style={rise}>
          <Ionicons name="sunny-outline" size={26} color={palette.amberDeep} />
        </Animated.View>
      </View>
    </Pressable>
  );
}
const TABS: { href: string; label: string; icon: string }[] = [
  { href: '/', label: 'Home', icon: 'sunny-outline' },
  { href: '/appliances', label: 'Appliances', icon: 'flash-outline' },
  { href: '/actions', label: 'Actions', icon: 'checkmark-circle-outline' },
  { href: '/coach', label: 'Coach', icon: 'chatbubbles-outline' },
  { href: '/settings', label: 'Profile', icon: 'person-circle-outline' },
];
function isActive(pathname: string, href: string): boolean {
  return pathname === href || (href === '/' && pathname === '/index');
}
/** Phone bottom bar: warm ivory editorial bar, active tab marked by a rising amber sun dot. */
export function BottomBar() {
  const router = useRouter(); const pathname = usePathname(); const insets = useSafeAreaInsets();
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 10) }]} accessibilityRole="tablist">
      {TABS.map((t) => {
        const active = isActive(pathname, t.href);
        return (
          <Pressable key={t.href} accessibilityRole="tab" accessibilityState={{ selected: active }}
            onPress={() => { void Haptics.selectionAsync(); router.replace(t.href as never); }}
            style={styles.barItem}>
            <View style={[styles.sunDot, active ? styles.sunDotActive : null]} />
            <Ionicons name={t.icon as never} size={21} color={active ? palette.amberDeep : palette.inkLight} />
            <Text style={[styles.barText, active ? styles.barTextActive : null]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
/** Left rail nav on wide screens: vertical editorial nav with the sun mark. */
export function SideRail() {
  const router = useRouter(); const pathname = usePathname(); const insets = useSafeAreaInsets();
  return (
    <View style={[styles.rail, { paddingTop: insets.top + 20 }]} accessibilityRole="tablist">
      <SunMark size={52} fill={0.7} />
      <Text style={styles.railBrand}>WATT{'\n'}WATCH</Text>
      {TABS.map((t) => {
        const active = isActive(pathname, t.href);
        return (
          <Pressable key={t.href} accessibilityRole="tab" accessibilityState={{ selected: active }}
            onPress={() => { void Haptics.selectionAsync(); router.replace(t.href as never); }}
            style={[styles.railItem, active ? styles.railItemActive : null]}>
            <Ionicons name={t.icon as never} size={21} color={active ? palette.ink : palette.inkSoft} />
            <Text style={[styles.railText, active ? styles.railTextActive : null]}>{t.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
/** WattWatch screen: ivory solar ground, header, bottom bar on phone, left rail on wide. */
export function Screen({ eyebrow, title, sub, children, refreshing, onRefresh, hideTabs }: {
  eyebrow: string; title: string; sub?: string; children: React.ReactNode;
  refreshing?: boolean; onRefresh?: () => void; hideTabs?: boolean;
}) {
  const insets = useSafeAreaInsets(); const r = useResponsive();
  const showRail = r.rail && !hideTabs;
  return (
    <LinearGradient colors={['#FFF9EE', '#FFF3D9', '#FFF9EE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.screen}>
      <SunArcs />
      <View style={{ flex: 1, flexDirection: 'row' }}>
        {showRail ? <SideRail /> : null}
        <View style={{ flex: 1 }}>
          <View style={[styles.header, { paddingTop: insets.top + 14, paddingHorizontal: r.pad }]}>
            <View style={[styles.headerInner, { maxWidth: r.contentMaxWidth }]}>
              <View style={styles.headerRow}>
                {showRail ? null : <SunMark size={46} fill={0.7} />}
                <View style={{ flex: 1 }}>
                  <Text style={styles.eyebrow}>{eyebrow}</Text>
                  <Text style={[r.display, styles.headerTitle]}>{title}</Text>
                </View>
                {onRefresh ? <SunRefresh active={!!refreshing} onPress={onRefresh} /> : null}
              </View>
              {sub ? <Text style={styles.headerSub}>{sub}</Text> : null}
            </View>
          </View>
          <ScrollView contentContainerStyle={[styles.body, { paddingHorizontal: r.pad, paddingBottom: showRail || hideTabs ? 34 : 118 }]}
            showsVerticalScrollIndicator={false}
            refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={palette.amberDeep} colors={[palette.amber, palette.sky]} /> : undefined}>
            <View style={{ maxWidth: r.contentMaxWidth, width: '100%', alignSelf: 'center', gap: 16 }}>{children}</View>
          </ScrollView>
        </View>
      </View>
      {hideTabs || showRail ? null : <BottomBar />}
    </LinearGradient>
  );
}
export function ScreenShell({ children }: { children: React.ReactNode }) {
  return (
    <LinearGradient colors={['#FFF9EE', '#FFF3D9', '#FFF9EE']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.screen}>
      <SunArcs />
      <View style={{ flex: 1 }}>{children}</View>
    </LinearGradient>
  );
}
export function BouncingDots() {
  const t = useSharedValue(0);
  useEffect(() => { t.value = withRepeat(withTiming(1, { duration: 600 }), -1, true); }, [t]);
  const animated = useAnimatedStyle(() => ({ opacity: 0.35 + t.value * 0.65, transform: [{ translateY: -t.value * 4 }] }));
  return (
    <View style={styles.dots}>
      {[0, 1, 2].map((i) => <Animated.View key={i} style={[styles.dot, animated]} />)}
    </View>
  );
}
const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: palette.ivory },
  arcs: { position: 'absolute', top: 0, right: 0 },
  header: { paddingBottom: 6 },
  headerInner: { width: '100%', alignSelf: 'center' },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  eyebrow: { ...type.label, color: palette.amberDeep, marginBottom: 4 },
  headerTitle: { color: palette.ink },
  headerSub: { ...type.body, color: palette.inkSoft, marginTop: 8, maxWidth: 640 },
  body: { paddingTop: 14 },
  bar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', backgroundColor: 'rgba(255,249,238,0.97)', paddingTop: 8, paddingHorizontal: 8, borderTopWidth: 1.5, borderTopColor: palette.line },
  barItem: { flex: 1, alignItems: 'center', gap: 2, minHeight: 54, justifyContent: 'center' },
  sunDot: { width: 22, height: 11, borderTopLeftRadius: 11, borderTopRightRadius: 11, backgroundColor: 'transparent', marginBottom: 2 },
  sunDotActive: { backgroundColor: palette.amber },
  barText: { fontSize: 11, fontWeight: '700', color: palette.inkLight },
  barTextActive: { color: palette.ink },
  rail: { width: 188, paddingHorizontal: 16, gap: 8, borderRightWidth: 1.5, borderRightColor: palette.line, backgroundColor: 'rgba(255,253,247,0.7)' },
  railBrand: { fontFamily: font.display, fontSize: 20, lineHeight: 23, color: palette.ink, marginVertical: 12 },
  railItem: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, borderRadius: 16, paddingHorizontal: 14 },
  railItemActive: { backgroundColor: palette.amber, ...shadows.glow },
  railText: { fontSize: 14, fontWeight: '700', color: palette.inkSoft },
  railTextActive: { color: palette.ink },
  glassOuter: { borderRadius: radii.card, backgroundColor: palette.glass, ...shadows.card },
  glassClip: { borderRadius: radii.card, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(255,255,255,0.85)' },
  glassInner: { padding: 20, gap: 10 },
  solarCard: { backgroundColor: palette.surface, borderRadius: radii.card, borderWidth: 1.5, borderColor: palette.line, padding: 20, gap: 8, overflow: 'hidden' },
  solarHighlight: { borderColor: palette.amber, borderWidth: 3 },
  notch: { position: 'absolute', top: -11, left: 28, width: 44, height: 22, borderRadius: 22, backgroundColor: palette.amberSoft, borderWidth: 1.5, borderColor: palette.line },
  barTrack: { height: 14, borderRadius: 999, backgroundColor: palette.ivoryDeep, overflow: 'hidden', flexDirection: 'row' },
  barRun: { height: 14, backgroundColor: palette.amber },
  barStand: { height: 14, backgroundColor: palette.sky },
  primaryButton: { minHeight: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 24, borderWidth: 1, borderColor: 'rgba(255,255,255,0.5)' },
  primaryButtonText: { fontFamily: font.bold, fontSize: 16, color: '#FFFFFF' },
  primaryButtonTextInk: { color: palette.ink },
  ghostButton: { minHeight: 52, borderRadius: 999, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22, backgroundColor: palette.glassStrong, borderWidth: 1.5, borderColor: palette.line },
  ghostButtonText: { fontWeight: '700', fontSize: 15, color: palette.ink },
  chip: { minHeight: 46, borderRadius: 999, paddingHorizontal: 16, flexDirection: 'row', gap: 7, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  chipPlain: { backgroundColor: palette.surface, borderColor: palette.line },
  chipSelected: { backgroundColor: palette.amber, borderColor: palette.amber },
  chipDanger: { backgroundColor: palette.error, borderColor: palette.error },
  chipText: { fontWeight: '700', fontSize: 14 },
  chipTextPlain: { color: palette.ink },
  chipTextSelected: { color: palette.ink },
  fieldWrap: { gap: 6 },
  fieldLabel: { ...type.label, color: palette.inkSoft },
  fieldInput: { minHeight: 54, borderRadius: radii.input, borderWidth: 1.5, borderColor: palette.line, backgroundColor: palette.surface, paddingHorizontal: 14, fontSize: 16, color: palette.ink },
  stepperWrap: { gap: 6, flex: 1, minWidth: 150 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: palette.surface, borderWidth: 1.5, borderColor: palette.line, borderRadius: radii.input, paddingHorizontal: 8, minHeight: 54 },
  stepBtn: { width: 44, height: 44, borderRadius: 999, backgroundColor: palette.amberSoft, alignItems: 'center', justifyContent: 'center' },
  stepValue: { fontFamily: font.display, fontSize: 20, color: palette.ink },
  stepUnit: { fontFamily: font.bold, fontSize: 12, color: palette.inkSoft },
  sectionTitle: { ...type.title, color: palette.ink, marginTop: 8 },
  badge: { alignSelf: 'flex-start', borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4 },
  badgeDemo: { backgroundColor: palette.warnSoft },
  badgeLive: { backgroundColor: palette.okSoft },
  badgeText: { fontSize: 11, fontWeight: '800', letterSpacing: 1, color: palette.ink },
  refreshBtn: { minWidth: 52, minHeight: 44, alignItems: 'center', justifyContent: 'center' },
  refreshWell: { width: 48, height: 48, borderRadius: 999, backgroundColor: 'rgba(255,253,247,0.9)', borderWidth: 1, borderColor: palette.line, alignItems: 'center', justifyContent: 'center' },
  dots: { flexDirection: 'row', gap: 6, alignItems: 'center', justifyContent: 'center', paddingVertical: 8 },
  dot: { width: 9, height: 9, borderRadius: 5, backgroundColor: palette.amber },
});
