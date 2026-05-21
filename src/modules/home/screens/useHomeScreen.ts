/* eslint-disable max-lines-per-function */
/* eslint-disable react-hooks/set-state-in-effect */

import { useEffect, useState, useCallback } from 'react';
import { Alert } from 'react-native';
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

const logger = createLogger('useHomeScreen');

export interface UserItem {
  id: string;
  name: string;
  fcmToken: string;
  platform: string;
}

export interface UseHomeScreenReturn {
  bootstrapStatus: 'idle' | 'bootstrapping' | 'ready' | 'error';
  bootstrapError: string | null;
  myUserId: string | null;
  users: UserItem[];
  refreshing: boolean;
  editedName: string;
  isCalling: boolean;
  setEditedName: (text: string) => void;
  handleRefresh: () => Promise<void>;
  handleSaveName: () => Promise<void>;
  handleDeleteAllUsers: () => void;
  startCall: (user: UserItem, callType: 'audio' | 'video') => Promise<void>;
}

export function useHomeScreen(): UseHomeScreenReturn {
  const bootstrapStatus = useAppStore(selectBootstrapStatus);
  const bootstrapError = useAppStore(selectBootstrapError);
  const fcmToken = useAppStore(selectFcmToken);
  const myUserId = useAppStore(selectUserId);
  const myUserName = useAppStore(selectUserName);

  const callSessionStore = useCallSessionStore();
  const appStore = useAppStore();

  const [users, setUsers] = useState<UserItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [editedName, setEditedName] = useState(myUserName || '');
  const [isCalling, setIsCalling] = useState(false);

  const fetchUsers = useCallback(async (): Promise<void> => {
    try {
      const allUsers = await signalingService.getUsers();
      const otherUsers = allUsers.filter(u => u.id !== myUserId && u.fcmToken);
      setUsers(otherUsers);
    } catch (err) {
      logger.error('Error fetching users', err);
    }
  }, [myUserId]);

  const handleRefresh = async (): Promise<void> => {
    setRefreshing(true);
    await fetchUsers();
    setRefreshing(false);
  };

  useEffect(() => {
    if (bootstrapStatus === 'ready') {
      void fetchUsers();
    }
  }, [bootstrapStatus, fetchUsers]);

  useEffect(() => {
    if (myUserName) {
      setEditedName(myUserName);
    }
  }, [myUserName]);

  const handleSaveName = async (): Promise<void> => {
    if (!editedName.trim() || !myUserId || !fcmToken) {
      Alert.alert('Error', 'Name cannot be empty');
      return;
    }
    try {
      await signalingService.registerUser(myUserId, editedName.trim(), fcmToken);
      storageService.setString('userName', editedName.trim());
      appStore.setUserName(editedName.trim());
      Alert.alert('Success', 'Profile updated successfully!');
    } catch {
      Alert.alert('Error', 'Failed to update profile');
    }
  };

  const handleDeleteAllUsers = (): void => {
    Alert.alert(
      'Confirm Wipe',
      'Are you sure you want to delete all users from the database? This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: (): void => {
            void (async (): Promise<void> => {
              try {
                await signalingService.deleteAllUsers();
                if (myUserId && myUserName && fcmToken) {
                  await signalingService.registerUser(myUserId, myUserName, fcmToken);
                }
                Alert.alert('Success', 'All other users cleared.');
                await fetchUsers();
              } catch (err: unknown) {
                const errorMessage = err instanceof Error ? err.message : String(err);
                logger.error('Failed to delete all users', err);
                Alert.alert('Error', 'Failed to delete users: ' + errorMessage);
              }
            })();
          },
        },
      ],
    );
  };

  const startCall = async (user: UserItem, callType: 'audio' | 'video'): Promise<void> => {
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

      callSessionStore.setSession(session);
      navigateTo('IncomingCall', { uuid: callId });
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      logger.error('Failed to initiate call', err);
      Alert.alert('Error', 'Failed to start call: ' + errorMessage);
    } finally {
      setIsCalling(false);
    }
  };

  return {
    bootstrapStatus,
    bootstrapError,
    myUserId,
    users,
    refreshing,
    editedName,
    isCalling,
    setEditedName,
    handleRefresh,
    handleSaveName,
    handleDeleteAllUsers,
    startCall,
  };
}
