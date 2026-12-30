import React, {
  useState,
  useRef,
  useEffect,
  useMemo,
  useCallback,
} from 'react';
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  Modal,
  Platform,
  Dimensions,
  Animated,
  PanResponder,
  Alert,
} from 'react-native';

import {
  CameraView,
  CameraType,
  useCameraPermissions,
  useMicrophonePermissions,
} from 'expo-camera';
import {
  X,
  Camera as CameraIcon,
  RefreshCw,
  Image as ImageIcon,
  Video as VideoIcon,
  Circle,
  StopCircle,
  Lock,
  ChevronRight,
} from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface InlineCameraViewProps {
  visible: boolean;
  onClose: () => void;
  onPhotoCapture: (uri: string) => void;
  onVideoCapture: (uri: string) => void;
  onOpenGallery: () => void;
}

export function InlineCameraView({
  visible,
  onClose,
  onPhotoCapture,
  onVideoCapture,
  onOpenGallery,
}: InlineCameraViewProps) {
  const [facing, setFacing] = useState<CameraType>('back');
  const [permission, requestPermission] = useCameraPermissions();
  const [micPermission, requestMicPermission] = useMicrophonePermissions();
  const [isRecording, setIsRecording] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const cameraRef = useRef<any>(null);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const slideAnim = useRef(new Animated.Value(0)).current;
  const lockOpacity = useRef(new Animated.Value(0)).current;
  const stopRecordingRef = useRef<(() => void) | null>(null);
  const recordingActiveRef = useRef(false);
  const cancelledEarlyRef = useRef(false);
  const isLockedRef = useRef(false);
  const recordingDurationRef = useRef(0);
  const [cameraMode, setCameraMode] = useState<'picture' | 'video'>('picture');
  const pendingRecordRef = useRef(false);

  useEffect(() => {
    if (!visible) {
      if (isRecording && cameraRef.current) {
        if (stopRecordingRef.current) {
          stopRecordingRef.current();
        }
      }
      setRecordingDuration(0);
      setIsLocked(false);
      setCameraMode('picture');
      pendingRecordRef.current = false;
      slideAnim.setValue(0);
      lockOpacity.setValue(0);
    }
  }, [visible, isRecording, slideAnim, lockOpacity]);

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      if (longPressTimerRef.current) {
        clearTimeout(longPressTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (cameraMode === 'video' && pendingRecordRef.current) {
      const timer = setTimeout(() => {
        if (pendingRecordRef.current) {
          pendingRecordRef.current = false;
          startRecordingRef.current();
        }
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [cameraMode]);

  const takePicture = useCallback(async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
        });
        onPhotoCapture(photo.uri);
        onClose();
      } catch (error) {
        console.error('Error taking picture:', error);
        Alert.alert('Couldn’t take the photo', 'Please try again.');
      }
    }
  }, [onPhotoCapture, onClose]);

  const resetRecordingState = useCallback(() => {
    setIsRecording(false);
    setIsLocked(false);
    isLockedRef.current = false;
    recordingDurationRef.current = 0;
    pendingRecordRef.current = false;
    setCameraMode('picture');
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    setRecordingDuration(0);
    slideAnim.setValue(0);
    lockOpacity.setValue(0);
  }, [slideAnim, lockOpacity]);

  const stopRecording = useCallback(() => {
    if (!recordingActiveRef.current) {
      return;
    }

    if (recordingDurationRef.current < 0) {
      cancelledEarlyRef.current = true;
    }

    if (cameraRef.current) {
      try {
        cameraRef.current.stopRecording();
      } catch (_) {}
    }
    resetRecordingState();
  }, [resetRecordingState]);

  stopRecordingRef.current = stopRecording;

  const startRecording = useCallback(async () => {
    if (cameraRef.current && !isRecording) {
      try {
        let shouldMute = false;
        if (!micPermission?.granted) {
          try {
            const result = await requestMicPermission();
            if (!result.granted) {
              shouldMute = true;
            }
          } catch (_) {
            shouldMute = true;
          }
        }

        cancelledEarlyRef.current = false;
        recordingActiveRef.current = true;
        setIsRecording(true);
        setRecordingDuration(0);

        recordingTimerRef.current = setInterval(() => {
          setRecordingDuration((prev) => {
            const next = Math.min(prev + 1, 60);
            recordingDurationRef.current = next;
            return next;
          });
        }, 1000);

        const video = await cameraRef.current.recordAsync({
          maxDuration: 60,
          mute: shouldMute,
        });

        recordingActiveRef.current = false;
        resetRecordingState();

        if (video && video.uri && !cancelledEarlyRef.current) {
          onVideoCapture(video.uri);
          onClose();
        }
      } catch (error: any) {
        recordingActiveRef.current = false;
        const msg = error?.message || '';
        if (!msg.includes('stopped before any data')) {
          console.error('Error recording video:', error);
        }
        resetRecordingState();
      }
    }
  }, [
    isRecording,
    micPermission,
    requestMicPermission,
    onVideoCapture,
    onClose,
    resetRecordingState,
  ]);

  const takePictureRef = useRef(takePicture);
  takePictureRef.current = takePicture;
  const startRecordingRef = useRef(startRecording);
  startRecordingRef.current = startRecording;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          longPressTimerRef.current = setTimeout(() => {
            pendingRecordRef.current = true;
            setCameraMode('video');
            Animated.timing(lockOpacity, {
              toValue: 1,
              duration: 200,
              useNativeDriver: true,
            }).start();
          }, 300);
        },
        onPanResponderMove: (_, gestureState) => {
          if (recordingActiveRef.current && !isLockedRef.current) {
            const slideDistance = Math.min(Math.max(gestureState.dx, 0), 100);
            slideAnim.setValue(slideDistance);

            if (gestureState.dx > 80) {
              setIsLocked(true);
              isLockedRef.current = true;
              Animated.parallel([
                Animated.spring(slideAnim, {
                  toValue: 100,
                  useNativeDriver: true,
                }),
                Animated.timing(lockOpacity, {
                  toValue: 0,
                  duration: 200,
                  useNativeDriver: true,
                }),
              ]).start();
            }
          }
        },
        onPanResponderRelease: () => {
          if (longPressTimerRef.current) {
            clearTimeout(longPressTimerRef.current);
          }

          if (pendingRecordRef.current && !recordingActiveRef.current) {
            pendingRecordRef.current = false;
            setCameraMode('picture');
            Animated.parallel([
              Animated.timing(slideAnim, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
              }),
              Animated.timing(lockOpacity, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
              }),
            ]).start();
            return;
          }

          if (!recordingActiveRef.current) {
            takePictureRef.current();
          } else if (isLockedRef.current) {
            stopRecordingRef.current?.();
          } else {
            stopRecordingRef.current?.();
            Animated.parallel([
              Animated.timing(slideAnim, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
              }),
              Animated.timing(lockOpacity, {
                toValue: 0,
                duration: 200,
                useNativeDriver: true,
              }),
            ]).start();
          }
        },
      }),
    [slideAnim, lockOpacity],
  );

  if (!permission) {
    return null;
  }

  if (!permission.granted) {
    return (
      <Modal
        visible={visible}
        animationType="slide"
        transparent={false}
        onRequestClose={onClose}
      >
        <View style={styles.permissionContainer}>
          <Text style={styles.permissionText}>
            Camera permission is required
          </Text>
          <TouchableOpacity
            style={styles.permissionButton}
            onPress={requestPermission}
          >
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Text style={styles.closeButtonText}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    );
  }

  const toggleCameraFacing = () => {
    setFacing((current) => (current === 'back' ? 'front' : 'back'));
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing={facing}
          mode={cameraMode}
        >
          <View style={styles.header}>
            <TouchableOpacity style={styles.headerButton} onPress={onClose}>
              <X size={28} color="#fff" />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerButton}
              onPress={toggleCameraFacing}
            >
              <RefreshCw size={28} color="#fff" />
            </TouchableOpacity>
          </View>

          {isRecording && (
            <View style={styles.recordingIndicator}>
              <View style={styles.recordingDot} />
              <Text style={styles.recordingText}>
                {formatDuration(recordingDuration)}
              </Text>
            </View>
          )}

          <View style={styles.controls}>
            <TouchableOpacity
              style={styles.galleryButton}
              onPress={onOpenGallery}
            >
              <ImageIcon size={32} color="#fff" />
            </TouchableOpacity>

            <View style={styles.captureContainer}>
              {isRecording && !isLocked && (
                <Animated.View
                  style={[
                    styles.lockIndicator,
                    {
                      opacity: lockOpacity,
                      transform: [{ translateX: slideAnim }],
                    },
                  ]}
                >
                  <ChevronRight size={24} color="#fff" />
                  <Lock size={24} color="#fff" />
                </Animated.View>
              )}

              <Animated.View
                {...panResponder.panHandlers}
                style={[
                  styles.captureButton,
                  isRecording && styles.captureButtonRecording,
                  isRecording &&
                    !isLocked && {
                      transform: [{ translateX: slideAnim }],
                    },
                ]}
              >
                {isRecording ? (
                  isLocked ? (
                    <TouchableOpacity
                      onPress={stopRecording}
                      style={styles.stopButton}
                    >
                      <StopCircle size={60} color="#ff3b30" fill="#ff3b30" />
                    </TouchableOpacity>
                  ) : (
                    <StopCircle size={60} color="#ff3b30" fill="#ff3b30" />
                  )
                ) : (
                  <Circle size={70} color="#fff" strokeWidth={4} />
                )}
              </Animated.View>
            </View>

            <View style={styles.galleryButton} />
          </View>

          {isLocked && (
            <View style={styles.lockedIndicator}>
              <Lock size={20} color="#fff" />
              <Text style={styles.lockedText}>Recording locked</Text>
            </View>
          )}

          <View style={styles.instructions}>
            <Text style={styles.instructionsText}>
              {isRecording
                ? isLocked
                  ? 'Tap button to stop'
                  : 'Slide right to lock'
                : 'Tap for photo, hold for video'}
            </Text>
          </View>
        </CameraView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: '#0a0a0a',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  permissionText: {
    color: '#fff',
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 24,
  },
  permissionButton: {
    backgroundColor: '#4CAF50',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  permissionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  closeButton: {
    padding: 12,
  },
  closeButtonText: {
    color: '#888',
    fontSize: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: Platform.OS === 'ios' ? 50 : 20,
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  headerButton: {
    width: 44,
    height: 44,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 22,
  },
  recordingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  recordingDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#ff3b30',
  },
  recordingText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  controls: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 50 : 30,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  galleryButton: {
    width: 60,
    height: 60,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    borderRadius: 30,
  },
  captureContainer: {
    position: 'relative',
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButton: {
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  captureButtonRecording: {
    backgroundColor: 'transparent',
  },
  stopButton: {
    width: 80,
    height: 80,
    justifyContent: 'center',
    alignItems: 'center',
  },
  lockIndicator: {
    position: 'absolute',
    left: -120,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
  },
  lockedIndicator: {
    position: 'absolute',
    top: Platform.OS === 'ios' ? 110 : 90,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(76, 175, 80, 0.9)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  lockedText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  instructions: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 150 : 130,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  instructionsText: {
    color: '#fff',
    fontSize: 14,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
  },
});
