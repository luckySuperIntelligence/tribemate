import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextProps,
  View,
  ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CATEGORIES } from '../data/categories';
import type { Category, Listing, Source, VerificationKind } from '../data/types';
import { F } from '../theme/fonts';
import { tint, useAppTheme } from '../theme/ThemeContext';

/** Removes the browser focus ring inside our own bordered inputs (web preview only). */
export const webNoOutline = (Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) as object;

export type IconName = React.ComponentProps<typeof Ionicons>['name'];

/* ---------------- Text ---------------- */
type Variant = 'display' | 'title' | 'h2' | 'body' | 'muted' | 'small' | 'label';
export function Txt({ v = 'body', style, ...p }: TextProps & { v?: Variant }) {
  const { c } = useAppTheme();
  const base: Record<Variant, object> = {
    display: { fontSize: 28, fontFamily: F.w800, color: c.text, letterSpacing: -0.6 },
    title: { fontSize: 21, fontFamily: F.w800, color: c.text, letterSpacing: -0.3 },
    h2: { fontSize: 17, fontFamily: F.w700, color: c.text, letterSpacing: -0.2 },
    body: { fontSize: 15, fontFamily: F.w400, color: c.text, lineHeight: 22 },
    muted: { fontSize: 14, fontFamily: F.w400, color: c.textMuted, lineHeight: 20 },
    small: { fontSize: 12, fontFamily: F.w500, color: c.textMuted },
    label: { fontSize: 14, fontFamily: F.w700, color: c.text },
  };
  return <Text {...p} style={[base[v], style]} />;
}

/* ---------------- Layout ---------------- */
export function Screen({
  children,
  scroll = true,
  edges = ['top'],
  contentStyle,
}: {
  children: React.ReactNode;
  scroll?: boolean;
  edges?: ('top' | 'bottom')[];
  contentStyle?: ViewStyle;
}) {
  const { c } = useAppTheme();
  return (
    <SafeAreaView edges={edges} style={{ flex: 1, backgroundColor: c.bg }}>
      {scroll ? (
        <ScrollView
          contentContainerStyle={[{ padding: 16, paddingBottom: 40, gap: 16, maxWidth: 720, width: '100%', alignSelf: 'center' }, contentStyle]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1, maxWidth: 720, width: '100%', alignSelf: 'center' }, contentStyle]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

export function Card({ children, style, onPress }: { children: React.ReactNode; style?: ViewStyle; onPress?: () => void }) {
  const { c, isDark } = useAppTheme();
  const s: ViewStyle = {
    backgroundColor: c.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: c.border,
    padding: 14,
    ...(isDark
      ? {}
      : Platform.select({
          android: { elevation: 1 },
          default: { shadowColor: c.shadow, shadowOpacity: 0.05, shadowRadius: 12, shadowOffset: { width: 0, height: 4 } },
        })),
  };
  if (onPress)
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s, style, pressed && { transform: [{ scale: 0.985 }], opacity: 0.92 }]}>
        {children}
      </Pressable>
    );
  return <View style={[s, style]}>{children}</View>;
}

export const Row = ({ children, style, gap = 8 }: { children: React.ReactNode; style?: ViewStyle; gap?: number }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>
);

export function Divider() {
  const { c } = useAppTheme();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.border }} />;
}

/* ---------------- Buttons & chips ---------------- */
export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled,
  loading,
  style,
  small,
}: {
  title: string;
  onPress?: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';
  icon?: IconName;
  disabled?: boolean;
  loading?: boolean;
  style?: ViewStyle;
  small?: boolean;
}) {
  const { c } = useAppTheme();
  const bg = { primary: c.primary, secondary: c.surface, ghost: 'transparent', danger: c.dangerBg, accent: c.accent }[variant];
  const fg = { primary: c.onPrimary, secondary: c.text, ghost: c.link, danger: c.danger, accent: '#FFFFFF' }[variant];
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: bg,
          borderRadius: small ? 12 : 14,
          paddingVertical: small ? 8 : 14,
          paddingHorizontal: small ? 14 : 18,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          borderWidth: variant === 'secondary' ? 1 : 0,
          borderColor: c.border,
          opacity: disabled ? 0.45 : pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={small ? 16 : 18} color={fg} /> : null}
      <Text style={{ color: fg, fontFamily: F.w700, fontSize: small ? 13 : 15 }}>{title}</Text>
    </Pressable>
  );
}

export function IconButton({ icon, onPress, label, badge }: { icon: IconName; onPress: () => void; label: string; badge?: boolean }) {
  const { c } = useAppTheme();
  return (
    <Pressable
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={8}
      style={({ pressed }) => ({ width: 40, height: 40, borderRadius: 20, backgroundColor: c.surfaceAlt, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
    >
      <Ionicons name={icon} size={20} color={c.text} />
      {badge ? <View style={{ position: 'absolute', top: 8, right: 9, width: 8, height: 8, borderRadius: 4, backgroundColor: c.accent }} /> : null}
    </Pressable>
  );
}

export function Chip({ label, selected, onPress, onRemove, icon }: { label: string; selected?: boolean; onPress?: () => void; onRemove?: () => void; icon?: IconName }) {
  const { c } = useAppTheme();
  return (
    <Pressable
      onPress={onPress ?? onRemove}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingVertical: 8,
        paddingHorizontal: 13,
        borderRadius: 999,
        backgroundColor: selected ? c.primarySoft : c.surface,
        borderWidth: 1,
        borderColor: selected ? c.primary : c.border,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {icon ? <Ionicons name={icon} size={14} color={selected ? c.primary : c.textMuted} /> : null}
      <Text style={{ color: selected ? c.primary : c.text, fontSize: 13, fontFamily: F.w600 }}>{label}</Text>
      {onRemove ? <Ionicons name="close" size={14} color={selected ? c.primary : c.textMuted} /> : null}
    </Pressable>
  );
}

export function ChipRow({ children }: { children: React.ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingRight: 8 }}>
      {children}
    </ScrollView>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string; icon?: IconName }[]; value: T; onChange: (v: T) => void }) {
  const { c } = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: c.surfaceAlt, borderRadius: 14, padding: 4, gap: 4 }}>
      {options.map((o) => {
        const sel = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="button"
            accessibilityState={{ selected: sel }}
            style={{
              flex: 1,
              flexDirection: 'row',
              gap: 6,
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: 10,
              borderRadius: 11,
              backgroundColor: sel ? c.surface : 'transparent',
              ...(sel ? { shadowColor: c.shadow, shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 1 }, elevation: 1 } : {}),
            }}
          >
            {o.icon ? <Ionicons name={o.icon} size={16} color={sel ? c.primary : c.textMuted} /> : null}
            <Text style={{ fontFamily: F.w700, fontSize: 13, color: sel ? c.text : c.textMuted }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------------- Inputs ---------------- */
export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  multiline,
  keyboardType,
  error,
  hint,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: 'default' | 'numeric' | 'email-address' | 'phone-pad';
  error?: string;
  hint?: string;
}) {
  const { c } = useAppTheme();
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Txt v="label" style={{ fontSize: 13 }}>{label}</Txt>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.textMuted}
        multiline={multiline}
        keyboardType={keyboardType}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={{
          backgroundColor: c.surface,
          color: c.text,
          borderWidth: 1.5,
          borderColor: error ? c.danger : focus ? c.primary : c.border,
          borderRadius: 14,
          paddingHorizontal: 14,
          paddingVertical: 12,
          fontSize: 15,
          fontFamily: F.w500,
          minHeight: multiline ? 100 : undefined,
          textAlignVertical: multiline ? 'top' : 'center',
          ...webNoOutline,
        }}
      />
      {error ? <Txt v="small" style={{ color: c.danger }}>{error}</Txt> : hint ? <Txt v="small">{hint}</Txt> : null}
    </View>
  );
}

export function Toggle({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  const { c } = useAppTheme();
  return (
    <Pressable onPress={() => onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value }} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 }}>
      <View style={{ flex: 1 }}>
        <Txt v="label">{label}</Txt>
        {hint ? <Txt v="small" style={{ marginTop: 2 }}>{hint}</Txt> : null}
      </View>
      <View style={{ width: 50, height: 30, borderRadius: 15, padding: 3, backgroundColor: value ? c.primary : c.surfaceAlt, borderWidth: 1, borderColor: value ? c.primary : c.border, alignItems: value ? 'flex-end' : 'flex-start' }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 2, shadowOffset: { width: 0, height: 1 }, elevation: 1 }} />
      </View>
    </Pressable>
  );
}

/* ---------------- Ratings & trust ---------------- */
export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  const { c } = useAppTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 1 }} accessibilityLabel={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Ionicons key={i} size={size} color={c.star} name={value >= i ? 'star' : value >= i - 0.5 ? 'star-half' : 'star-outline'} />
      ))}
    </View>
  );
}

/** Rating pill: green-ish score badge like booking apps, plus count. */
export function RatingInline({ avg, count, ext }: { avg: number; count: number; ext?: { avg: number; count: number } }) {
  const { c } = useAppTheme();
  const shown = count ? { avg, count, src: '' } : ext ? { avg: ext.avg, count: ext.count, src: ' Google' } : null;
  if (!shown) return <Txt v="small" style={{ fontFamily: F.w500 }}>Not yet rated</Txt>;
  return (
    <Row gap={5}>
      <Row gap={3} style={{ backgroundColor: tint(c.star, 0.16), borderRadius: 8, paddingHorizontal: 6, paddingVertical: 2 }}>
        <Ionicons name="star" size={11} color={c.star} />
        <Text style={{ color: c.text, fontFamily: F.w800, fontSize: 12 }}>{shown.avg.toFixed(1)}</Text>
      </Row>
      <Txt v="small">
        {shown.count.toLocaleString()}
        {shown.src} review{shown.count === 1 ? '' : 's'}
      </Txt>
    </Row>
  );
}

export const VERIFY_LABEL: Record<VerificationKind | 'unverified', { label: string; icon: IconName }> = {
  identity: { label: 'Verified Identity', icon: 'person-circle' },
  business: { label: 'Verified Business', icon: 'shield-checkmark' },
  listing: { label: 'Verified Listing', icon: 'home' },
  experience: { label: 'Verified Experience', icon: 'checkmark-done-circle' },
  under_review: { label: 'Under Review', icon: 'time' },
  unverified: { label: 'Unverified', icon: 'help-circle-outline' },
};

export function VerifyBadge({ kind, compact }: { kind: VerificationKind | 'unverified'; compact?: boolean }) {
  const { c } = useAppTheme();
  const m = VERIFY_LABEL[kind];
  const tone = kind === 'under_review' ? { fg: c.warning, bg: c.warningBg } : kind === 'unverified' ? { fg: c.textMuted, bg: c.surfaceAlt } : { fg: c.verified, bg: c.verifiedBg };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: tone.bg, paddingHorizontal: 8, paddingVertical: compact ? 3 : 5, borderRadius: 8, alignSelf: 'flex-start' }}>
      <Ionicons name={m.icon} size={compact ? 11 : 13} color={tone.fg} />
      <Text style={{ color: tone.fg, fontSize: compact ? 11 : 12, fontFamily: F.w700 }}>{m.label}</Text>
    </View>
  );
}

export function primaryBadge(l: Listing): VerificationKind | 'unverified' {
  const kinds = l.verifications.map((v) => v.kind);
  if (kinds.includes('under_review')) return 'under_review';
  for (const k of ['business', 'listing', 'identity'] as VerificationKind[]) if (kinds.includes(k)) return k;
  return 'unverified';
}

export function SampleTag() {
  return <SourceBadge source="sample" />;
}

/* ---------------- Visuals ---------------- */
/** Lighten (amt > 0) or darken (amt < 0) a #rrggbb colour. */
export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1, 7), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt)));
  const r = f(n >> 16),
    g = f((n >> 8) & 255),
    b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export function Gradient({ colors, style, children }: { colors: [string, string, ...string[]]; style?: ViewStyle; children?: React.ReactNode }) {
  return (
    <LinearGradient colors={colors} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={style}>
      {children}
    </LinearGradient>
  );
}

/** Tinted icon tile — the app's signature icon style (soft colour background, strong glyph). */
export function Blob({ icon, color, size = 46, solid }: { icon: string; color: string; size?: number; solid?: boolean }) {
  const { isDark } = useAppTheme();
  return (
    <View style={{ width: size, height: size, borderRadius: size * 0.32, backgroundColor: solid ? color : tint(color, isDark ? 0.2 : 0.13), alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon as IconName} size={size * 0.48} color={solid ? '#fff' : color} />
    </View>
  );
}

/** Cover for a listing: its first photo when there is one (Google), otherwise a soft illustrated tile. */
export function ListingArt({ category, height = 110, radius = 14, iconSize = 34, photo }: { category: Category; height?: number; radius?: number; iconSize?: number; photo?: string }) {
  const { isDark } = useAppTheme();
  const meta = CATEGORIES[category];
  const col = isDark ? meta.colorDark : meta.color;
  if (photo) return <Image source={{ uri: photo }} style={{ height, borderRadius: radius, backgroundColor: tint(col, 0.2) }} contentFit="cover" transition={200} />;
  return (
    <View style={{ height, borderRadius: radius, backgroundColor: tint(col, isDark ? 0.18 : 0.12), alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      <View style={{ position: 'absolute', right: -height * 0.18, top: -height * 0.18, width: height * 0.75, height: height * 0.75, borderRadius: height, backgroundColor: tint(col, 0.1) }} />
      <View style={{ position: 'absolute', left: -height * 0.12, bottom: -height * 0.25, width: height * 0.55, height: height * 0.55, borderRadius: height, backgroundColor: tint(col, 0.08) }} />
      <View style={{ width: iconSize * 1.7, height: iconSize * 1.7, borderRadius: iconSize, backgroundColor: isDark ? tint(col, 0.25) : '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={meta.icon as IconName} size={iconSize} color={col} />
      </View>
    </View>
  );
}

const SOURCE_META: Record<Source, { label: string; icon: IconName }> = {
  homecircle: { label: 'TribeMate', icon: 'people-circle' },
  sample: { label: 'Sample data', icon: 'flask' },
  osm: { label: 'OpenStreetMap', icon: 'map' },
  google: { label: 'Google', icon: 'logo-google' },
};

/** Where a listing came from — shown on every card and page. */
export function SourceBadge({ source }: { source: Source }) {
  const { c } = useAppTheme();
  const m = SOURCE_META[source];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: c.surfaceAlt, borderRadius: 8, paddingHorizontal: 7, paddingVertical: 3, alignSelf: 'flex-start' }}>
      <Ionicons name={m.icon} size={10} color={c.textMuted} />
      <Text style={{ color: c.textMuted, fontSize: 10, fontFamily: F.w700, letterSpacing: 0.2 }}>{source === 'sample' ? 'Sample data' : m.label}</Text>
    </View>
  );
}

export function SectionHeader({ title, action, onAction, subtitle }: { title: string; action?: string; onAction?: () => void; subtitle?: string }) {
  const { c } = useAppTheme();
  return (
    <View style={{ gap: 2 }}>
      <Row style={{ justifyContent: 'space-between' }}>
        <Txt v="h2" style={{ fontSize: 18 }}>{title}</Txt>
        {action ? (
          <Pressable onPress={onAction} hitSlop={8}>
            <Row gap={2}>
              <Text style={{ color: c.link, fontFamily: F.w700, fontSize: 14 }}>{action}</Text>
              <Ionicons name="chevron-forward" size={14} color={c.link} />
            </Row>
          </Pressable>
        ) : null}
      </Row>
      {subtitle ? <Txt v="small">{subtitle}</Txt> : null}
    </View>
  );
}

export function EmptyState({ icon, title, body, action, onAction }: { icon: IconName; title: string; body?: string; action?: string; onAction?: () => void }) {
  const { c } = useAppTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 28, paddingHorizontal: 16, gap: 8 }}>
      <View style={{ width: 68, height: 68, borderRadius: 24, backgroundColor: c.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icon} size={30} color={c.primary} />
      </View>
      <Txt v="h2" style={{ textAlign: 'center' }}>{title}</Txt>
      {body ? <Txt v="muted" style={{ textAlign: 'center' }}>{body}</Txt> : null}
      {action ? <Button title={action} onPress={onAction} small style={{ marginTop: 6 }} /> : null}
    </View>
  );
}

export function Notice({ icon = 'information-circle', children, tone = 'info' }: { icon?: IconName; children: React.ReactNode; tone?: 'info' | 'warn' }) {
  const { c } = useAppTheme();
  const bg = tone === 'warn' ? c.warningBg : c.surfaceAlt;
  const fg = tone === 'warn' ? c.warning : c.textMuted;
  return (
    <View style={{ flexDirection: 'row', gap: 10, backgroundColor: bg, borderRadius: 14, padding: 12 }}>
      <Ionicons name={icon} size={18} color={fg} />
      <Text style={{ flex: 1, color: fg, fontSize: 13, lineHeight: 19, fontFamily: F.w500 }}>{children}</Text>
    </View>
  );
}

/* ---------------- Toast, sheet & confirm ---------------- */
type ToastCtx = (msg: string) => void;
const ToastContext = createContext<ToastCtx>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const { c } = useAppTheme();
  const [msg, setMsg] = useState<string | null>(null);
  const opacity = useRef(new Animated.Value(0)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback(
    (m: string) => {
      setMsg(m);
      if (timer.current) clearTimeout(timer.current);
      Animated.timing(opacity, { toValue: 1, duration: 160, useNativeDriver: Platform.OS !== 'web' }).start();
      timer.current = setTimeout(() => {
        Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: Platform.OS !== 'web' }).start(() => setMsg(null));
      }, 2600);
    },
    [opacity],
  );
  return (
    <ToastContext.Provider value={show}>
      {children}
      {msg ? (
        <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, bottom: 100, alignItems: 'center', opacity }}>
          <View style={{ backgroundColor: c.text, borderRadius: 14, paddingVertical: 12, paddingHorizontal: 16, maxWidth: 480, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Ionicons name="checkmark-circle" size={18} color={c.bg} />
            <Text style={{ color: c.bg, fontFamily: F.w600, fontSize: 14, flexShrink: 1 }}>{msg}</Text>
          </View>
        </Animated.View>
      ) : null}
    </ToastContext.Provider>
  );
}

export function Sheet({ visible, onClose, title, children }: { visible: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const { c } = useAppTheme();
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable onPress={onClose} style={{ flex: 1, backgroundColor: c.overlay, justifyContent: 'flex-end' }}>
        <Pressable onPress={() => {}} style={{ backgroundColor: c.bg, borderTopLeftRadius: 26, borderTopRightRadius: 26, maxHeight: '88%', width: '100%', maxWidth: 640, alignSelf: 'center' }}>
          <View style={{ alignItems: 'center', paddingTop: 8 }}>
            <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: c.border }} />
          </View>
          <Row style={{ justifyContent: 'space-between', padding: 16, paddingBottom: 8 }}>
            <Txt v="title">{title}</Txt>
            <IconButton icon="close" label="Close" onPress={onClose} />
          </Row>
          <ScrollView contentContainerStyle={{ padding: 16, paddingTop: 4, gap: 14, paddingBottom: 36 }}>{children}</ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function ConfirmDialog({ visible, title, body, confirm, danger, onConfirm, onCancel }: { visible: boolean; title: string; body: string; confirm: string; danger?: boolean; onConfirm: () => void; onCancel: () => void }) {
  const { c } = useAppTheme();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={{ flex: 1, backgroundColor: c.overlay, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <View style={{ backgroundColor: c.surface, borderRadius: 22, padding: 20, gap: 12, width: '100%', maxWidth: 400 }}>
          <Txt v="title">{title}</Txt>
          <Txt v="muted">{body}</Txt>
          <Row style={{ justifyContent: 'flex-end', marginTop: 6 }}>
            <Button title="Cancel" variant="secondary" small onPress={onCancel} />
            <Button title={confirm} variant={danger ? 'danger' : 'primary'} small onPress={onConfirm} />
          </Row>
        </View>
      </View>
    </Modal>
  );
}
