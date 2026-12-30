import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '@/lib/theme';

const OPTIONS = [
  { hours: 1, label: '1h' },
  { hours: 6, label: '6h' },
  { hours: 24, label: '1 day' },
  { hours: 48, label: '2 days' },
  { hours: 72, label: '3 days' },
];

interface HoursPickerProps {
  label: string;
  value: number;
  onChange: (hours: number) => void;
}

export function HoursPicker({ label, value, onChange }: HoursPickerProps) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.row}>
        {OPTIONS.map(({ hours, label: text }) => {
          const selected = hours === value;
          return (
            <Pressable
              key={hours}
              style={[styles.option, selected && styles.selected]}
              onPress={() => onChange(hours)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
            >
              <Text
                style={[styles.text, selected && styles.textSelected]}
                numberOfLines={1}
              >
                {text}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { color: colors.textMuted, fontSize: 14, marginBottom: 8 },
  row: { flexDirection: 'row', gap: 6 },
  option: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  selected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  text: { color: colors.textMuted, fontSize: 14, fontWeight: '600' },
  textSelected: { color: colors.text },
});
