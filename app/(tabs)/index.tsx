import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  ScrollView,
} from 'react-native';
import { useState, useEffect } from 'react';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { DatabaseService } from '@/lib/database';
import { SessionManager } from '@/lib/sessionManager';
import { Plus, LogIn, Clock } from 'lucide-react-native';

export default function HomeScreen() {
  const router = useRouter();
  const [roomCode, setRoomCode] = useState('');
  const [expirationHours, setExpirationHours] = useState('24');
  const [loading, setLoading] = useState(false);
  const [lastRoom, setLastRoom] = useState<{ roomId: string; roomCode: string; timestamp: number } | null>(null);

  useEffect(() => {
    const loadLastRoom = async () => {
      const room = await SessionManager.getLastVisitedRoom();
      if (room) {
        const oneDayAgo = Date.now() - 24 * 60 * 60 * 1000;
        if (room.timestamp > oneDayAgo) {
          setLastRoom(room);
        }
      }
    };
    loadLastRoom();
  }, []);

  const handleRejoinLastRoom = () => {
    if (lastRoom) {
      router.push(`/chat/${lastRoom.roomCode}`);
    }
  };

  const handleCreateRoom = async () => {
    setLoading(true);
    const hours = parseInt(expirationHours) || 24;
    const room = await DatabaseService.createChatRoom(hours);

    if (room) {
      router.push(`/chat/${room.id}`);
    } else {
      Alert.alert('Error', 'Failed to create room. Please try again.');
    }
    setLoading(false);
  };

  const handleJoinRoom = async () => {
    if (!roomCode.trim()) {
      Alert.alert('Error', 'Please enter a room code');
      return;
    }

    setLoading(true);
    const room = await DatabaseService.getChatRoomByCode(roomCode.trim());

    if (room) {
      router.push(`/chat/${room.id}`);
    } else {
      Alert.alert('Error', 'Room not found. Please check the code.');
    }
    setLoading(false);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top', 'left', 'right']}>
      <StatusBar style="light" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.title}>Anonymous Chat</Text>
            <Text style={styles.subtitle}>
              Chat freely without identity. Messages disappear automatically.
            </Text>
          </View>

          {lastRoom && (
            <TouchableOpacity
              style={styles.lastRoomCard}
              onPress={handleRejoinLastRoom}>
              <View style={styles.lastRoomHeader}>
                <Clock size={20} color="#4CAF50" />
                <Text style={styles.lastRoomTitle}>Recent Room</Text>
              </View>
              <Text style={styles.lastRoomCode}>{lastRoom.roomCode}</Text>
              <Text style={styles.lastRoomSubtitle}>Tap to rejoin</Text>
            </TouchableOpacity>
          )}

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Create New Room</Text>
            <Text style={styles.label}>Message expiration (hours)</Text>
            <TextInput
              style={styles.input}
              value={expirationHours}
              onChangeText={setExpirationHours}
              keyboardType="numeric"
              placeholder="24"
              placeholderTextColor="#666"
            />
            <TouchableOpacity
              style={[styles.button, styles.primaryButton]}
              onPress={handleCreateRoom}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Plus size={20} color="#fff" />
                  <Text style={styles.buttonText}>Create Room</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.card}>
            <Text style={styles.cardTitle}>Join Existing Room</Text>
            <Text style={styles.label}>Room Code</Text>
            <TextInput
              style={styles.input}
              value={roomCode}
              onChangeText={setRoomCode}
              placeholder="Enter 6-digit code"
              placeholderTextColor="#666"
              autoCapitalize="characters"
              maxLength={6}
            />
            <TouchableOpacity
              style={[styles.button, styles.secondaryButton]}
              onPress={handleJoinRoom}
              disabled={loading}>
              {loading ? (
                <ActivityIndicator color="#4CAF50" />
              ) : (
                <>
                  <LogIn size={20} color="#4CAF50" />
                  <Text style={[styles.buttonText, styles.secondaryButtonText]}>
                    Join Room
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 40,
    justifyContent: 'center',
  },
  header: {
    marginBottom: 40,
    alignItems: 'center',
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#888',
    textAlign: 'center',
    lineHeight: 24,
  },
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#333',
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    color: '#888',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#0a0a0a',
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#fff',
    marginBottom: 16,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 8,
  },
  primaryButton: {
    backgroundColor: '#4CAF50',
  },
  secondaryButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#4CAF50',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  secondaryButtonText: {
    color: '#4CAF50',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#333',
  },
  dividerText: {
    color: '#666',
    marginHorizontal: 16,
    fontSize: 14,
  },
  lastRoomCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    borderColor: '#4CAF50',
    marginBottom: 24,
  },
  lastRoomHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  lastRoomTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4CAF50',
  },
  lastRoomCode: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 4,
    marginBottom: 4,
  },
  lastRoomSubtitle: {
    fontSize: 12,
    color: '#888',
  },
});
