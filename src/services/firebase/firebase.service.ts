import { getApp } from '@react-native-firebase/app';
import {
  getMessaging,
  requestPermission,
  getToken,
  onMessage,
  AuthorizationStatus,
  type RemoteMessage,
} from '@react-native-firebase/messaging';
import { AppError, ErrorCode } from '@typings/errors';
import { createLogger } from '@infrastructure/logging/logger';
import { parseNotificationData } from '@typings/schemas';
import { Platform, PermissionsAndroid, Permission } from 'react-native';
import type { AppNotificationData } from '@typings/call.types';

export type FCMMessageHandler = (data: AppNotificationData) => void;

export interface IFirebaseService {
  initialize(): Promise<void>;
  getFCMToken(): Promise<string>;
  onForegroundMessage(handler: FCMMessageHandler): () => void;
}

const logger = createLogger('FirebaseService');

function extractNotificationData(
  message: RemoteMessage,
): AppNotificationData | null {
  if (!message.data) return null;
  const raw = Object.fromEntries(
    Object.entries(message.data).map(([k, v]) => [k, String(v)]),
  );
  return parseNotificationData(raw);
}

export class FirebaseService implements IFirebaseService {
  private readonly messaging = getMessaging(getApp());

  public async initialize(): Promise<void> {
    try {
      if (Platform.OS === 'android') {
        const permissions: Permission[] = [];
        if (Number(Platform.Version) >= 33) {
          permissions.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
        }
        if (Number(Platform.Version) >= 31) {
          permissions.push(PermissionsAndroid.PERMISSIONS.BLUETOOTH_CONNECT);
        }
        if (Number(Platform.Version) >= 30) {
          permissions.push(PermissionsAndroid.PERMISSIONS.READ_PHONE_NUMBERS);
        }
        permissions.push(PermissionsAndroid.PERMISSIONS.READ_PHONE_STATE);
        permissions.push(PermissionsAndroid.PERMISSIONS.CAMERA);
        permissions.push(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);

        const toRequest: Permission[] = [];
        for (const p of permissions) {
          const has = await PermissionsAndroid.check(p);
          if (!has) {
            toRequest.push(p);
          }
        }

        if (toRequest.length > 0) {
          const results = await PermissionsAndroid.requestMultiple(toRequest);
          logger.info('Permissions requested', { results });
        }
      }

      const authStatus = await requestPermission(this.messaging);
      const granted =
        authStatus === AuthorizationStatus.AUTHORIZED ||
        authStatus === AuthorizationStatus.PROVISIONAL;

      if (!granted) {
        throw new AppError(
          ErrorCode.NOTIFICATION_PERMISSION_DENIED,
          'FCM permission not granted',
        );
      }

      logger.info('Firebase messaging initialized');
    } catch (error) {
      logger.error('Firebase init failed', error);
      throw error instanceof AppError
        ? error
        : new AppError(ErrorCode.FIREBASE_INIT_FAILED, 'Firebase init failed');
    }
  }

  public async getFCMToken(): Promise<string> {
    try {
      const token = await getToken(this.messaging);
      logger.info('FCM token retrieved');
      return token;
    } catch (error) {
      logger.error('FCM token retrieval failed', error);
      throw new AppError(ErrorCode.FCM_TOKEN_FAILED, 'Failed to get FCM token');
    }
  }

  public onForegroundMessage(handler: FCMMessageHandler): () => void {
    return onMessage(this.messaging, message => {
      const data = extractNotificationData(message);
      if (data) {
        handler(data);
      } else {
        logger.warn('Invalid foreground message payload', { messageId: message.messageId });
      }
    });
  }
}

export const firebaseService = new FirebaseService();
