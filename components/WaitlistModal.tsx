import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Pressable,
  ActivityIndicator,
  useWindowDimensions,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { X, Bell, CheckCircle } from 'lucide-react-native';
import { supabase } from '@/lib/supabase';

interface WaitlistModalProps {
  visible: boolean;
  onClose: () => void;
}

export function WaitlistModal({ visible, onClose }: WaitlistModalProps) {
  const { width } = useWindowDimensions();
  const isDesktop = width >= 640;
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleSubmit = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedName) {
      setError('Please enter your name');
      return;
    }
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email');
      return;
    }

    setLoading(true);
    setError('');

    const { error: dbError } = await supabase
      .from('waitlist')
      .insert({ name: trimmedName, email: trimmedEmail });

    setLoading(false);

    if (dbError) {
      if (dbError.code === '23505') {
        setError('This email is already on the waitlist!');
      } else {
        setError('Something went wrong. Please try again.');
      }
      return;
    }

    setSuccess(true);
  };

  const handleClose = () => {
    setName('');
    setEmail('');
    setError('');
    setSuccess(false);
    setLoading(false);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <Pressable style={styles.overlay} onPress={handleClose}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.keyboardView}
        >
          <Pressable
            style={[styles.card, isDesktop && styles.cardDesktop]}
            onPress={() => {}}
          >
            <TouchableOpacity style={styles.closeBtn} onPress={handleClose}>
              <X size={20} color="#666" />
            </TouchableOpacity>

            {success ? (
              <View style={styles.successContainer}>
                <View style={styles.successIconWrap}>
                  <CheckCircle size={48} color="#4CAF50" />
                </View>
                <Text style={styles.successTitle}>You're on the list!</Text>
                <Text style={styles.successText}>
                  We'll notify you as soon as Manonym launches. Stay tuned.
                </Text>
                <TouchableOpacity
                  style={styles.successBtn}
                  onPress={handleClose}
                  activeOpacity={0.8}
                >
                  <Text style={styles.successBtnText}>Got it</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <>
                <View style={styles.iconWrap}>
                  <Bell size={28} color="#4CAF50" />
                </View>
                <Text style={styles.title}>Join the Waitlist</Text>
                <Text style={styles.subtitle}>
                  Be the first to know when Manonym launches. We'll send you a
                  notification straight to your inbox.
                </Text>

                <View style={styles.form}>
                  <View style={styles.inputWrap}>
                    <Text style={styles.label}>Name</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="Your name"
                      placeholderTextColor="#555"
                      value={name}
                      onChangeText={(t) => {
                        setName(t);
                        setError('');
                      }}
                      autoCapitalize="words"
                    />
                  </View>

                  <View style={styles.inputWrap}>
                    <Text style={styles.label}>Email</Text>
                    <TextInput
                      style={styles.input}
                      placeholder="you@example.com"
                      placeholderTextColor="#555"
                      value={email}
                      onChangeText={(t) => {
                        setEmail(t);
                        setError('');
                      }}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                    />
                  </View>

                  {error ? (
                    <Text style={styles.error}>{error}</Text>
                  ) : null}

                  <TouchableOpacity
                    style={[styles.submitBtn, loading && styles.submitBtnDisabled]}
                    onPress={handleSubmit}
                    activeOpacity={0.8}
                    disabled={loading}
                  >
                    {loading ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Text style={styles.submitBtnText}>Join Waitlist</Text>
                    )}
                  </TouchableOpacity>
                </View>

                <Text style={styles.privacy}>
                  We respect your privacy. No spam, ever.
                </Text>
              </>
            )}
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  keyboardView: {
    width: '100%',
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#111',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#222',
    padding: 32,
    width: '100%',
    maxWidth: 420,
    position: 'relative',
  },
  cardDesktop: {
    padding: 40,
  },
  closeBtn: {
    position: 'absolute',
    top: 16,
    right: 16,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    alignSelf: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    color: '#888',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
  },
  form: {
    gap: 16,
  },
  inputWrap: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#aaa',
    letterSpacing: 0.3,
  },
  input: {
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: '#2a2a2a',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: '#fff',
  },
  error: {
    fontSize: 13,
    color: '#ef4444',
    textAlign: 'center',
  },
  submitBtn: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitBtnDisabled: {
    opacity: 0.7,
  },
  submitBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  privacy: {
    fontSize: 12,
    color: '#555',
    textAlign: 'center',
    marginTop: 16,
  },
  successContainer: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  successIconWrap: {
    marginBottom: 20,
  },
  successTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#fff',
    textAlign: 'center',
    marginBottom: 8,
  },
  successText: {
    fontSize: 15,
    color: '#888',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 28,
    maxWidth: 300,
  },
  successBtn: {
    backgroundColor: '#4CAF50',
    borderRadius: 12,
    paddingHorizontal: 40,
    paddingVertical: 14,
  },
  successBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});
