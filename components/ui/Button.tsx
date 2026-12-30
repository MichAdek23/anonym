import { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import { colors } from '@/lib/theme';

interface ButtonProps {
  label: string;
  onPress: () => void;
  icon?: (color: string) => ReactNode;
  secondary?: boolean;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  icon,
  secondary,
  loading,
  disabled,
  style,
}: ButtonProps) {
  const color = secondary ? colors.text : colors.onPrimary;
  return (
    <Pressable
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
    >
      {loading ? <ActivityIndicator color={color} /> : icon?.(color)}
      <Text style={[styles.text, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    minHeight: 50,
    paddingHorizontal: 18,
    borderRadius: 14,
    backgroundColor: colors.primary,
  },
  secondary: { backgroundColor: colors.surfaceRaised },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.8 },
  text: { fontSize: 16, fontWeight: '700' },
});
