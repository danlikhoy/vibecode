import Ionicons from '@expo/vector-icons/Ionicons';
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react';
import { Animated, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../state/AppState';
import type { Palette } from '../theme/colors';

export const sans = Platform.select({
  ios: 'System',
  android: 'sans-serif',
  default: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui',
}) as string;

export const mono = Platform.select({
  ios: 'Menlo',
  android: 'monospace',
  default: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace',
}) as string;

export const type = {
  headlineLargeEmphasized: { fontFamily: sans, fontSize: 32, lineHeight: 35, fontWeight: '700' as const, letterSpacing: -0.7 },
  titleLargeEmphasized: { fontFamily: sans, fontSize: 22, lineHeight: 26, fontWeight: '700' as const, letterSpacing: -0.4 },
  titleMediumEmphasized: { fontFamily: sans, fontSize: 17, lineHeight: 22, fontWeight: '600' as const, letterSpacing: -0.3 },
  labelLargeEmphasized: { fontFamily: sans, fontSize: 17, lineHeight: 22, fontWeight: '600' as const, letterSpacing: -0.2 },
  bodyLarge: { fontFamily: sans, fontSize: 16, lineHeight: 22, fontWeight: '400' as const, letterSpacing: 0 },
  bodyMedium: { fontFamily: sans, fontSize: 14, lineHeight: 20, fontWeight: '400' as const, letterSpacing: 0 },
};

type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, color, size = 18 }: { name: IconName; color: string; size?: number }) {
  return <Ionicons name={name} size={size} color={color} />;
}

export function useWideLayout(): boolean {
  const { width } = useWindowDimensions();
  return width >= 600;
}

export function useApplePrefs() {
  const [reduceTransparency, setReduceTransparency] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const transparency = window.matchMedia('(prefers-reduced-transparency: reduce)');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setReduceTransparency(transparency.matches);
      setReduceMotion(motion.matches);
    };
    sync();
    transparency.addEventListener('change', sync);
    motion.addEventListener('change', sync);
    return () => {
      transparency.removeEventListener('change', sync);
      motion.removeEventListener('change', sync);
    };
  }, []);
  return { reduceTransparency, reduceMotion };
}

/** True while the soft keyboard is open (native only; web has no keyboard events). */
export function useKeyboardVisible(): boolean {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return undefined;
    const show = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
}

export function useTabInset(): number {
  const insets = useSafeAreaInsets();
  const wide = useWideLayout();
  if (wide) return Math.max(insets.bottom, 12);
  return 96 + Math.max(insets.bottom, 8);
}

export function glassSurface(colors: Palette, reduceTransparency: boolean): ViewStyle {
  return {
    backgroundColor: reduceTransparency ? colors.surfaceContainerLow : colors.glass,
    borderWidth: 0.5,
    borderColor: colors.glassStroke,
    ...(Platform.OS === 'web' && !reduceTransparency
      ? ({ backdropFilter: 'blur(24px) saturate(180%)' } as ViewStyle)
      : null),
  };
}

export function AgentMark() {
  const { colors } = useApp();
  return (
    <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: colors.tertiary, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="sparkles" color="#FFFFFF" size={18} />
    </View>
  );
}

export function SpringPressable({
  children,
  onPress,
  disabled,
  style,
  testID,
  accessibilityLabel,
}: {
  children: ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  accessibilityLabel?: string;
}) {
  const { reduceMotion } = useApplePrefs();
  const scale = useRef(new Animated.Value(1)).current;
  const press = (toValue: number) => {
    if (reduceMotion) {
      scale.setValue(toValue);
      return;
    }
    Animated.spring(scale, { toValue, useNativeDriver: true, bounciness: 0, speed: 28 }).start();
  };
  return (
    <Pressable
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => press(0.97)}
      onPressOut={() => press(1)}
      style={style}
    >
      <Animated.View style={{ transform: [{ scale }], alignItems: 'center', justifyContent: 'center' }}>{children}</Animated.View>
    </Pressable>
  );
}

export function HeroButton({
  label,
  onPress,
  testID,
  disabled,
}: {
  label: string;
  onPress?: () => void;
  testID?: string;
  disabled?: boolean;
}) {
  const { colors } = useApp();
  return (
    <SpringPressable testID={testID} onPress={onPress} disabled={disabled} style={{ borderRadius: 14, overflow: 'hidden' }}>
      <View
        style={{
          minHeight: 50,
          borderRadius: 14,
          backgroundColor: disabled ? colors.surfaceContainerHighest : colors.primary,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: 24,
        }}
      >
        <Text style={[type.labelLargeEmphasized, { color: disabled ? colors.onSurfaceVariant : colors.onPrimary }]}>{label}</Text>
      </View>
    </SpringPressable>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const { colors } = useApp();
  return (
    <View style={[styles.segment, { backgroundColor: colors.surfaceContainer }]}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(option.value)}
            style={{
              flex: 1,
              minHeight: 32,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: 8,
              borderRadius: 8,
              backgroundColor: active ? colors.secondaryContainer : 'transparent',
              shadowColor: active ? '#000000' : 'transparent',
              shadowOpacity: active ? 0.12 : 0,
              shadowRadius: 4,
              shadowOffset: { width: 0, height: 1 },
              elevation: active ? 2 : 0,
            }}
          >
            <Text
              numberOfLines={1}
              style={{
                color: active ? colors.onSecondaryContainer : colors.onSurface,
                fontWeight: active ? '600' : '400',
                fontSize: 13,
                letterSpacing: -0.1,
                fontFamily: sans,
              }}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Sheet({
  visible,
  title,
  onClose,
  children,
}: {
  visible: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const { colors, t } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.sheetRoot} behavior="padding">
        <Pressable accessibilityLabel={t.close} style={styles.backdrop} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: colors.surfaceContainerHigh, paddingBottom: Math.max(insets.bottom, 16) }]}>
          <View style={styles.sheetHead}>
            <Text style={[type.titleLargeEmphasized, { color: colors.onSurface }]}>{title}</Text>
            <Pressable accessibilityLabel={t.close} onPress={onClose} hitSlop={8}>
              <Icon name="close" color={colors.onSurfaceVariant} />
            </Pressable>
          </View>
          {children}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  segment: { flexDirection: 'row', borderRadius: 9, padding: 2 },
  sheetRoot: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0, 0, 0, 0.4)' },
  sheet: { borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, paddingTop: 16, maxHeight: '78%', gap: 8 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 },
});
