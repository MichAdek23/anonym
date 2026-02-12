import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Text,
  TouchableOpacity,
  ScrollView,
  Dimensions,
} from 'react-native';
import { Smile, Heart, Star, Zap, ThumbsUp, PartyPopper } from 'lucide-react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface MediaStickerPickerProps {
  onStickerSelect: (sticker: string) => void;
}

const STICKER_CATEGORIES = [
  {
    id: 'smileys',
    label: 'Smileys',
    icon: Smile,
    stickers: ['😀', '😃', '😄', '😁', '😅', '😂', '🤣', '😊', '😇', '🙂', '🙃', '😉', '😌', '😍', '🥰', '😘', '😗', '😙', '😚', '😋', '😛', '😝', '😜', '🤪', '🤨', '🧐', '🤓'],
  },
  {
    id: 'gestures',
    label: 'Gestures',
    icon: ThumbsUp,
    stickers: ['👍', '👎', '👌', '✌️', '🤞', '🤟', '🤘', '🤙', '👈', '👉', '👆', '👇', '☝️', '👋', '🤚', '🖐', '✋', '🖖', '👏', '🙌', '👐', '🤲', '🤝', '🙏', '✍️', '💪'],
  },
  {
    id: 'hearts',
    label: 'Hearts',
    icon: Heart,
    stickers: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❤️‍🔥', '❤️‍🩹', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💟'],
  },
  {
    id: 'celebration',
    label: 'Celebration',
    icon: PartyPopper,
    stickers: ['🎉', '🎊', '🎈', '🎁', '🎂', '🎄', '🎆', '🎇', '✨', '🎃', '🎀', '🎁', '🏆', '🥇', '🥈', '🥉', '🏅', '🎖️'],
  },
  {
    id: 'symbols',
    label: 'Symbols',
    icon: Star,
    stickers: ['⭐', '🌟', '💫', '✨', '🔥', '💥', '💢', '💨', '💦', '💤', '🕳️', '💬', '👁️‍🗨️', '🗨️', '🗯️', '💭', '💡'],
  },
  {
    id: 'weather',
    label: 'Weather',
    icon: Zap,
    stickers: ['☀️', '🌤️', '⛅', '🌥️', '☁️', '🌦️', '🌧️', '⛈️', '🌩️', '🌨️', '❄️', '☃️', '⛄', '🌬️', '💨', '🌪️', '🌫️', '🌈', '☂️'],
  },
];

export function MediaStickerPicker({ onStickerSelect }: MediaStickerPickerProps) {
  const [selectedCategory, setSelectedCategory] = useState(STICKER_CATEGORIES[0].id);

  const currentCategory = STICKER_CATEGORIES.find((cat) => cat.id === selectedCategory);

  return (
    <View style={styles.container}>
      <View style={styles.categories}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesContent}>
          {STICKER_CATEGORIES.map((category) => {
            const Icon = category.icon;
            return (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryButton,
                  selectedCategory === category.id && styles.categoryButtonActive,
                ]}
                onPress={() => setSelectedCategory(category.id)}>
                <Icon
                  size={20}
                  color={selectedCategory === category.id ? '#4CAF50' : '#888'}
                />
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView style={styles.stickersContainer} showsVerticalScrollIndicator={false}>
        <View style={styles.stickersGrid}>
          {currentCategory?.stickers.map((sticker, index) => (
            <TouchableOpacity
              key={index}
              style={styles.stickerButton}
              onPress={() => onStickerSelect(sticker)}>
              <Text style={styles.stickerText}>{sticker}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 300,
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  categories: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  categoriesContent: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  categoryButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  categoryButtonActive: {
    backgroundColor: 'rgba(76, 175, 80, 0.2)',
  },
  stickersContainer: {
    flex: 1,
  },
  stickersGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 8,
  },
  stickerButton: {
    width: (SCREEN_WIDTH - 48) / 6,
    height: (SCREEN_WIDTH - 48) / 6,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 8,
  },
  stickerText: {
    fontSize: 32,
  },
});
