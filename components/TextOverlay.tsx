import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Text,
  ScrollView,
} from 'react-native';
import { Type, AlignLeft, AlignCenter, AlignRight } from 'lucide-react-native';

interface TextOverlayProps {
  onAddText: (text: string, style: TextStyle) => void;
  onClose: () => void;
}

export interface TextStyle {
  color: string;
  backgroundColor: string;
  fontSize: number;
  align: 'left' | 'center' | 'right';
  fontWeight: 'normal' | 'bold';
}

const COLORS = [
  '#FFFFFF',
  '#000000',
  '#FF3B30',
  '#FF9500',
  '#FFCC00',
  '#34C759',
  '#00C7BE',
  '#30B0C7',
  '#007AFF',
  '#5856D6',
  '#AF52DE',
  '#FF2D55',
];

const BG_COLORS = [
  'transparent',
  '#FFFFFF',
  '#000000',
  '#FF3B30',
  '#FF9500',
  '#FFCC00',
  '#34C759',
  '#00C7BE',
  '#30B0C7',
  '#007AFF',
  '#5856D6',
  '#AF52DE',
];

export function TextOverlay({ onAddText, onClose }: TextOverlayProps) {
  const [text, setText] = useState('');
  const [textStyle, setTextStyle] = useState<TextStyle>({
    color: '#FFFFFF',
    backgroundColor: 'transparent',
    fontSize: 24,
    align: 'center',
    fontWeight: 'bold',
  });

  const handleDone = () => {
    if (text.trim()) {
      onAddText(text, textStyle);
      onClose();
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onClose}>
          <Text style={styles.cancelButton}>Cancel</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Add Text</Text>
        <TouchableOpacity onPress={handleDone}>
          <Text style={styles.doneButton}>Done</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.inputContainer}>
        <TextInput
          style={[
            styles.input,
            {
              color: textStyle.color,
              backgroundColor: textStyle.backgroundColor,
              fontSize: textStyle.fontSize,
              textAlign: textStyle.align,
              fontWeight: textStyle.fontWeight,
            },
          ]}
          value={text}
          onChangeText={setText}
          placeholder="Type something..."
          placeholderTextColor="rgba(255, 255, 255, 0.5)"
          multiline
          autoFocus
        />
      </View>

      <View style={styles.controls}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Text Color</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.colorRow}>
              {COLORS.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorButton,
                    { backgroundColor: color },
                    textStyle.color === color && styles.colorButtonActive,
                  ]}
                  onPress={() => setTextStyle({ ...textStyle, color })}
                />
              ))}
            </View>
          </ScrollView>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Background</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.colorRow}>
              {BG_COLORS.map((color) => (
                <TouchableOpacity
                  key={color}
                  style={[
                    styles.colorButton,
                    { backgroundColor: color === 'transparent' ? '#333' : color },
                    textStyle.backgroundColor === color && styles.colorButtonActive,
                    color === 'transparent' && styles.transparentButton,
                  ]}
                  onPress={() => setTextStyle({ ...textStyle, backgroundColor: color })}
                />
              ))}
            </View>
          </ScrollView>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alignment</Text>
          <View style={styles.alignmentRow}>
            <TouchableOpacity
              style={[
                styles.alignButton,
                textStyle.align === 'left' && styles.alignButtonActive,
              ]}
              onPress={() => setTextStyle({ ...textStyle, align: 'left' })}>
              <AlignLeft size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.alignButton,
                textStyle.align === 'center' && styles.alignButtonActive,
              ]}
              onPress={() => setTextStyle({ ...textStyle, align: 'center' })}>
              <AlignCenter size={20} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.alignButton,
                textStyle.align === 'right' && styles.alignButtonActive,
              ]}
              onPress={() => setTextStyle({ ...textStyle, align: 'right' })}>
              <AlignRight size={20} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Font Size</Text>
          <View style={styles.sizeRow}>
            {[18, 24, 32, 40, 48].map((size) => (
              <TouchableOpacity
                key={size}
                style={[
                  styles.sizeButton,
                  textStyle.fontSize === size && styles.sizeButtonActive,
                ]}
                onPress={() => setTextStyle({ ...textStyle, fontSize: size })}>
                <Text style={styles.sizeButtonText}>{size}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.95)',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  cancelButton: {
    color: '#888',
    fontSize: 16,
  },
  title: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  doneButton: {
    color: '#4CAF50',
    fontSize: 16,
    fontWeight: '600',
  },
  inputContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  input: {
    width: '100%',
    minHeight: 100,
    padding: 16,
    borderRadius: 12,
  },
  controls: {
    padding: 20,
    gap: 20,
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  colorRow: {
    flexDirection: 'row',
    gap: 12,
  },
  colorButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  colorButtonActive: {
    borderColor: '#4CAF50',
    borderWidth: 3,
  },
  transparentButton: {
    borderWidth: 1,
    borderColor: '#666',
  },
  alignmentRow: {
    flexDirection: 'row',
    gap: 12,
  },
  alignButton: {
    width: 50,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
  },
  alignButtonActive: {
    backgroundColor: '#4CAF50',
  },
  sizeRow: {
    flexDirection: 'row',
    gap: 12,
  },
  sizeButton: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
  },
  sizeButtonActive: {
    backgroundColor: '#4CAF50',
  },
  sizeButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
});
