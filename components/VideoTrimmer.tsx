import React, { useState, useRef } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  Text,
  PanResponder,
  Animated,
} from 'react-native';
import { Scissors } from 'lucide-react-native';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const TRIMMER_WIDTH = SCREEN_WIDTH - 40;
const HANDLE_WIDTH = 20;

interface VideoTrimmerProps {
  duration: number;
  onTrimChange: (start: number, end: number) => void;
}

export function VideoTrimmer({ duration, onTrimChange }: VideoTrimmerProps) {
  const [startPosition, setStartPosition] = useState(0);
  const [endPosition, setEndPosition] = useState(TRIMMER_WIDTH - HANDLE_WIDTH);
  const startAnim = useRef(new Animated.Value(0)).current;
  const endAnim = useRef(new Animated.Value(TRIMMER_WIDTH - HANDLE_WIDTH)).current;

  const startPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        const newPosition = Math.max(
          0,
          Math.min(endPosition - 30, startPosition + gestureState.dx)
        );
        startAnim.setValue(newPosition);
      },
      onPanResponderRelease: (_, gestureState) => {
        const newPosition = Math.max(
          0,
          Math.min(endPosition - 30, startPosition + gestureState.dx)
        );
        setStartPosition(newPosition);
        startAnim.setValue(newPosition);

        const startTime = (newPosition / (TRIMMER_WIDTH - HANDLE_WIDTH)) * duration;
        const endTime = (endPosition / (TRIMMER_WIDTH - HANDLE_WIDTH)) * duration;
        onTrimChange(startTime, endTime);
      },
    })
  ).current;

  const endPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gestureState) => {
        const newPosition = Math.max(
          startPosition + 30,
          Math.min(TRIMMER_WIDTH - HANDLE_WIDTH, endPosition + gestureState.dx)
        );
        endAnim.setValue(newPosition);
      },
      onPanResponderRelease: (_, gestureState) => {
        const newPosition = Math.max(
          startPosition + 30,
          Math.min(TRIMMER_WIDTH - HANDLE_WIDTH, endPosition + gestureState.dx)
        );
        setEndPosition(newPosition);
        endAnim.setValue(newPosition);

        const startTime = (startPosition / (TRIMMER_WIDTH - HANDLE_WIDTH)) * duration;
        const endTime = (newPosition / (TRIMMER_WIDTH - HANDLE_WIDTH)) * duration;
        onTrimChange(startTime, endTime);
      },
    })
  ).current;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const startTime = (startPosition / (TRIMMER_WIDTH - HANDLE_WIDTH)) * duration;
  const endTime = (endPosition / (TRIMMER_WIDTH - HANDLE_WIDTH)) * duration;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Scissors size={20} color="#fff" />
        <Text style={styles.title}>Trim Video</Text>
      </View>

      <View style={styles.timeDisplay}>
        <Text style={styles.timeText}>{formatTime(startTime)}</Text>
        <Text style={styles.timeText}>-</Text>
        <Text style={styles.timeText}>{formatTime(endTime)}</Text>
        <Text style={styles.durationText}>({formatTime(endTime - startTime)})</Text>
      </View>

      <View style={styles.trimmerContainer}>
        <View style={styles.timeline}>
          <View
            style={[
              styles.selectedRegion,
              {
                left: startPosition + HANDLE_WIDTH / 2,
                width: endPosition - startPosition,
              },
            ]}
          />

          <Animated.View
            {...startPanResponder.panHandlers}
            style={[
              styles.handle,
              styles.startHandle,
              {
                transform: [{ translateX: startAnim }],
              },
            ]}>
            <View style={styles.handleBar} />
          </Animated.View>

          <Animated.View
            {...endPanResponder.panHandlers}
            style={[
              styles.handle,
              styles.endHandle,
              {
                transform: [{ translateX: endAnim }],
              },
            ]}>
            <View style={styles.handleBar} />
          </Animated.View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  timeDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  timeText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  durationText: {
    color: '#888',
    fontSize: 14,
  },
  trimmerContainer: {
    height: 60,
    justifyContent: 'center',
  },
  timeline: {
    height: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
    position: 'relative',
  },
  selectedRegion: {
    position: 'absolute',
    height: 50,
    backgroundColor: 'rgba(76, 175, 80, 0.3)',
    borderRadius: 4,
  },
  handle: {
    position: 'absolute',
    width: HANDLE_WIDTH,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  startHandle: {
    backgroundColor: '#4CAF50',
    borderTopLeftRadius: 8,
    borderBottomLeftRadius: 8,
  },
  endHandle: {
    backgroundColor: '#4CAF50',
    borderTopRightRadius: 8,
    borderBottomRightRadius: 8,
  },
  handleBar: {
    width: 3,
    height: 24,
    backgroundColor: '#fff',
    borderRadius: 2,
  },
});
