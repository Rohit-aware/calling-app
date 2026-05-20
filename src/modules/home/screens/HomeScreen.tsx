import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ActivityIndicator,
  FlatList,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import {
  useAppStore,
  selectBootstrapStatus,
  selectFcmToken,
  selectUserId,
  selectUserName,
  selectBootstrapError,
} from '@store/slices/app.store';
import { useCallSessionStore } from '@store/slices/call-session.store';
import { signalingService } from '@services/firebase/signaling.service';
import { storageService } from '@services/storage/storage.service';
import { getVideoSdkToken } from '@services/videosdk/videosdk.adapter';
import { navigateTo } from '@app/navigation/navigation.ref';
import { createLogger } from '@infrastructure/logging/logger';

const logger = createLogger('HomeScreen');

interface UserItem {
  id: string;
  name: string;
  fcmToken: string;
  platform: string;
}

function HomeScreen(): React.JSX.Element {
  const bootstrapStatus = useAppStore(selectBootstrapStatus);
  const bootstrapError = useAppStore(selectBootstrapError);
  const fcmToken = useAppStore(selectFcmToken);
  const myUserId = useAppStore(selectUserId);
  const myUserName = useAppStore(selectUserName);

  const { setSession } = useCallSessionStore();
  const { setUserName } = useAppStore.getState();

  const [users, setUsers] = useState<UserItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [editedName, setEditedName] = useState(myUserName || '');
  const [isCalling, setIsCalling] = useState(false);

  const fetchUsers = async () => {
    try {
      const allUsers = await signalingService.getUsers();
      const otherUsers = allUsers.filter(u => u.id !== myUserId && u.fcmToken);
      setUsers(otherUsers);
    } catch (err) {
      logger.error('Error fetching users', err);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchUsers();
    setRefreshing(false);
  };

  useEffect(() => {
    if (bootstrapStatus === 'ready') {
      fetchUsers();
    }
  }, [bootstrapStatus]);

  useEffect(() => {
    if (myUserName) {
      setEditedName(myUserName);
    }
  }, [myUserName]);

  const handleSaveName = async () => {
    if (!editedName.trim() || !myUserId || !fcmToken) {
      Alert.alert('Error', 'Name cannot be empty');
      return;
    }
    try {
      await signalingService.registerUser(myUserId, editedName.trim(), fcmToken);
      storageService.setString('userName', editedName.trim());
      setUserName(editedName.trim());
      Alert.alert('Success', 'Profile updated successfully!');
    } catch (err) {
      Alert.alert('Error', 'Failed to update profile');
    }
  };

  const handleDeleteAllUsers = () => {
    Alert.alert(
      'Confirm Wipe',
      'Are you sure you want to delete all users from the database? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: async () => {
            try {
              await signalingService.deleteAllUsers();
              if (myUserId && myUserName && fcmToken) {
                await signalingService.registerUser(myUserId, myUserName, fcmToken);
              }
              Alert.alert('Success', 'All other users cleared.');
              await fetchUsers();
            } catch (err: any) {
              logger.error('Failed to delete all users', err);
              Alert.alert('Error', 'Failed to delete users: ' + err.message);
            }
          },
        },
      ],
    );
  };

  const startCall = async (user: UserItem, callType: 'audio' | 'video') => {
    if (!myUserId || !myUserName) return;
    setIsCalling(true);
    try {
      logger.info(`Initiating ${callType} call to user`, { receiverId: user.id });
      const { callId, meetingId } = await signalingService.initiateCall(
        myUserId,
        myUserName,
        user.id,
        callType,
      );

      const session = {
        uuid: callId,
        meetingId,
        callType,
        direction: 'outbound' as const,
        status: 'ringing' as const,
        caller: {
          id: user.id,
          name: user.name,
        },
        startedAt: Date.now(),
        token: getVideoSdkToken(),
      };

      setSession(session);
      navigateTo('IncomingCall', { uuid: callId });
    } catch (err: any) {
      logger.error('Failed to initiate call', err);
      Alert.alert('Error', 'Failed to start call: ' + err.message);
    } finally {
      setIsCalling(false);
    }
  };

  if (bootstrapStatus === 'idle' || bootstrapStatus === 'bootstrapping') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Starting up...</Text>
      </View>
    );
  }

  if (bootstrapStatus === 'error') {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Failed to initialise</Text>
        <Text style={[styles.errorSub, { paddingHorizontal: 20, textAlign: 'center' }]}>
          {bootstrapError || 'Check your .env and network connection'}
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>VideoCall</Text>

      <View style={styles.profileCard}>
        <Text style={styles.cardTitle}>My Profile</Text>
        <View style={styles.profileRow}>
          <TextInput
            style={styles.nameInput}
            value={editedName}
            onChangeText={setEditedName}
            placeholder="Enter your name"
            placeholderTextColor="#888"
          />
          <TouchableOpacity style={styles.saveBtn} onPress={handleSaveName}>
            <Text style={styles.saveBtnText}>Save</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.profileFooter}>
          <Text style={styles.myIdText}>ID: {myUserId}</Text>
          <TouchableOpacity style={styles.deleteBtn} onPress={handleDeleteAllUsers}>
            <Text style={styles.deleteBtnText}>Delete All Users</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.listHeaderRow}>
        <Text style={styles.sectionTitle}>Available Users</Text>
        <Text style={styles.readyText}>● Active</Text>
      </View>

      <FlatList
        data={users}
        keyExtractor={item => item.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#007AFF" />
        }
        renderItem={({ item }) => (
          <View style={styles.userRow}>
            <View style={styles.userInfo}>
              <View style={styles.avatarPlaceholder}>
                <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View>
                <Text style={styles.userName}>{item.name}</Text>
                <Text style={styles.userSub}>Platform: {item.platform || 'unknown'}</Text>
              </View>
            </View>
            <View style={styles.callActions}>
              <TouchableOpacity
                style={[styles.callBtn, styles.audioBtn, isCalling && styles.callBtnDisabled]}
                disabled={isCalling}
                onPress={() => startCall(item, 'audio')}
              >
                <Text style={styles.callBtnText}>Audio</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.callBtn, styles.videoBtn, isCalling && styles.callBtnDisabled]}
                disabled={isCalling}
                onPress={() => startCall(item, 'video')}
              >
                <Text style={styles.callBtnText}>Video</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No other active users found</Text>
            <Text style={styles.emptySub}>Pull down to refresh user list</Text>
          </View>
        }
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

export default HomeScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f7fb', paddingTop: 60, paddingHorizontal: 20 },
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f7fb',
    gap: 12,
  },
  title: { fontSize: 28, fontWeight: '800', color: '#1a1a1a', marginBottom: 20 },
  loadingText: { fontSize: 14, color: '#666' },
  errorText: { fontSize: 18, fontWeight: '700', color: '#e63946' },
  errorSub: { fontSize: 13, color: '#888', textAlign: 'center', paddingHorizontal: 32 },
  profileCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTitle: { fontSize: 14, fontWeight: '600', color: '#666', marginBottom: 8 },
  profileRow: { flexDirection: 'row', gap: 10, alignItems: 'center' },
  nameInput: {
    flex: 1,
    height: 44,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 16,
    color: '#333',
    backgroundColor: '#fafafa',
  },
  saveBtn: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    height: 44,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveBtnText: { color: '#fff', fontWeight: '600', fontSize: 15 },
  myIdText: { fontSize: 11, color: '#94a3b8' },
  profileFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  deleteBtn: {
    backgroundColor: '#fee2e2',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
  },
  deleteBtnText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '600',
  },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700', color: '#1a1a1a' },
  readyText: { fontSize: 12, color: '#2dc653', fontWeight: '600' },
  listContent: { flexGrow: 1, paddingBottom: 40 },
  userRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 12,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  userInfo: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#e0f2fe',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 16, fontWeight: '700', color: '#0284c7' },
  userName: { fontSize: 16, fontWeight: '600', color: '#1a1a1a' },
  userSub: { fontSize: 12, color: '#64748b' },
  callActions: {
    flexDirection: 'row',
    gap: 8,
  },
  callBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
  },
  audioBtn: {
    backgroundColor: '#007AFF',
  },
  videoBtn: {
    backgroundColor: '#10b981',
  },
  callBtnDisabled: { opacity: 0.5 },
  callBtnText: { color: '#fff', fontWeight: '600', fontSize: 14 },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 40,
    gap: 8,
  },
  emptyText: { fontSize: 16, fontWeight: '600', color: '#64748b' },
  emptySub: { fontSize: 13, color: '#94a3b8' },
});
