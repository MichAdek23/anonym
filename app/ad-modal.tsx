import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  Platform,
} from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { AdService } from '@/lib/adService';
import { BlurView } from 'expo-blur';
import { X } from 'lucide-react-native';

const BANNER_AD_UNIT = 'ca-app-pub-9427942116395472/4625761125';

export default function AdModal() {
  const router = useRouter();
  const { roomId } = useLocalSearchParams<{ roomId: string }>();
  const [loading, setLoading] = useState(true);
  const [countdown, setCountdown] = useState(5);
  const [canClose, setCanClose] = useState(false);
  const [adLoaded, setAdLoaded] = useState(false);
  const [BannerAd, setBannerAd] = useState<any>(null);
  const [BannerAdSize, setBannerAdSize] = useState<any>(null);

  useEffect(() => {
    loadAdModule();
  }, []);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanClose(true);
    }
  }, [countdown]);

  const loadAdModule = async () => {
    if (Platform.OS === 'web') {
      setLoading(false);
      setAdLoaded(true);
      return;
    }

    try {
      const { BannerAd: Ad, BannerAdSize: Size } = await import(
        'react-native-google-mobile-ads'
      );
      setBannerAd(() => Ad);
      setBannerAdSize(Size);
      setAdLoaded(true);
    } catch (error) {
      console.log('AdMob not available:', error);
    }
    setLoading(false);
  };

  const handleClose = async () => {
    if (!canClose) return;

    if (roomId) {
      await AdService.onAdShown(roomId);
    }
    router.back();
  };

  return (
    <Modal visible transparent animationType="fade">
      <BlurView intensity={100} style={styles.container}>
        <View style={styles.content}>
          {loading ? (
            <>
              <ActivityIndicator size="large" color="#4CAF50" />
              <Text style={styles.loadingText}>Loading ad...</Text>
            </>
          ) : (
            <>
              <View style={styles.adContainer}>
                {adLoaded && BannerAd && BannerAdSize && Platform.OS !== 'web' ? (
                  <View style={styles.realAdContainer}>
                    <BannerAd
                      unitId={BANNER_AD_UNIT}
                      size={BannerAdSize.LARGE_BANNER}
                      requestOptions={{
                        requestNonPersonalizedAdsOnly: true,
                      }}
                    />
                  </View>
                ) : (
                  <View style={styles.adPlaceholder}>
                    <Text style={styles.adText}>Advertisement</Text>
                    <Text style={styles.adSubtext}>
                      This space displays ads to support the app
                    </Text>
                    <Text style={styles.adSubtext}>
                      Upgrade to Premium for ad-free experience
                    </Text>
                    {Platform.OS === 'web' && (
                      <Text style={[styles.adSubtext, { marginTop: 16 }]}>
                        Ads are only shown on mobile devices
                      </Text>
                    )}
                  </View>
                )}
              </View>

              {canClose ? (
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={handleClose}>
                  <X size={24} color="#fff" />
                  <Text style={styles.closeButtonText}>Close</Text>
                </TouchableOpacity>
              ) : (
                <View style={styles.countdownContainer}>
                  <Text style={styles.countdownText}>
                    You can close in {countdown}s
                  </Text>
                </View>
              )}

              <Text style={styles.disclaimer}>
                Ads help keep this app free for everyone
              </Text>
            </>
          )}
        </View>
      </BlurView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.9)',
  },
  content: {
    width: '90%',
    maxWidth: 400,
    alignItems: 'center',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 16,
  },
  adContainer: {
    width: '100%',
    marginBottom: 24,
  },
  realAdContainer: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#333',
    overflow: 'hidden',
  },
  adPlaceholder: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 40,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#333',
    minHeight: 300,
    justifyContent: 'center',
  },
  adText: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#4CAF50',
    marginBottom: 16,
  },
  adSubtext: {
    fontSize: 14,
    color: '#888',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  closeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4CAF50',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 8,
    gap: 8,
  },
  closeButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
  },
  countdownContainer: {
    padding: 16,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333',
  },
  countdownText: {
    color: '#888',
    fontSize: 16,
  },
  disclaimer: {
    color: '#666',
    fontSize: 12,
    marginTop: 16,
    textAlign: 'center',
  },
});
