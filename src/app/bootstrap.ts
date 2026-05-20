import { createLogger } from '@infrastructure/logging/logger';
import { useAppStore } from '@store/slices/app.store';
import { useCallSessionStore } from '@store/slices/call-session.store';
import { firebaseService } from '@services/firebase/firebase.service';
import { signalingService } from '@services/firebase/signaling.service';
import { callKeepService } from '@services/callkeep/callkeep.service';
import { notificationService } from '@services/notification/notification.service';
import { storageService } from '@services/storage/storage.service';
import { Platform } from 'react-native';
import NativeDevice from '../../specs/NativeDevice';

const logger = createLogger('Bootstrap');

async function initializeServices(): Promise<void> {
  await notificationService.initialize();
  await firebaseService.initialize();
  await callKeepService.initialize();

  let userId = storageService.getString('userId');
  if (Platform.OS === 'android') {
    try {
      if (NativeDevice) {
        const deviceId = await NativeDevice.getUniqueId();
        if (deviceId) {
          userId = deviceId;
          storageService.setString('userId', deviceId);
        }
      }
    } catch (e) {
      logger.error('Failed to get Android hardware device ID, falling back to MMKV', e);
    }
  }

  if (!userId) {
    userId = `user_${Math.random().toString(36).substring(2, 9)}`;
    storageService.setString('userId', userId);
  }

  let userName = storageService.getString('userName');
  if (!userName) {
    const existingUser = await signalingService.getUser(userId);
    if (existingUser && existingUser.name) {
      userName = existingUser.name;
    } else {
      userName = `Guest_${Math.random().toString(36).substring(2, 6).toUpperCase()}`;
    }
    storageService.setString('userName', userName);
  }

  const { setUserId, setUserName, setFcmToken } = useAppStore.getState();
  setUserId(userId);
  setUserName(userName);

  const token = await firebaseService.getFCMToken();
  setFcmToken(token);

  await signalingService.registerUser(userId, userName, token);

  const cachedSessionStr = storageService.getString('active_session');
  if (cachedSessionStr) {
    try {
      const cachedSession = JSON.parse(cachedSessionStr);
      useCallSessionStore.getState().setSession(cachedSession);
      logger.info('Restored call session from MMKV storage', { uuid: cachedSession.uuid });
    } catch (err) {
      logger.error('Failed to parse cached call session from storage', err);
    }
  }

  logger.info('All services initialized', {
    userId,
    userName,
    fcmToken: token.slice(0, 10) + '...',
  });
}

export async function bootstrapApp(): Promise<void> {
  const { setBootstrapStatus, setBootstrapError } = useAppStore.getState();

  setBootstrapStatus('bootstrapping');
  logger.info('App bootstrap started');

  try {
    await initializeServices();
    setBootstrapStatus('ready');
    logger.info('App bootstrap complete');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown bootstrap error';
    logger.error('App bootstrap failed', error);
    setBootstrapError(message);
  }
}

