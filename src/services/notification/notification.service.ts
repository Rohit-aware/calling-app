import notifee, {
  AndroidImportance,
  AndroidCategory,
  AndroidVisibility,
  EventType,
  type EventDetail,
} from '@notifee/react-native';
import { Platform } from 'react-native';
import { createLogger } from '@infrastructure/logging/logger';
import type { IncomingCallNotificationData } from '@typings/call.types';

const INCOMING_CALL_CHANNEL_ID = 'incoming_call_channel';
const INCOMING_CALL_CHANNEL_NAME = 'Incoming Calls';

export type NotifeeActionHandler = (actionId: string, notificationId: string) => void;

export interface INotificationService {
  initialize(): Promise<void>;
  displayIncomingCallNotification(data: IncomingCallNotificationData): Promise<void>;
  cancelNotification(notificationId: string): Promise<void>;
  onForegroundEvent(handler: NotifeeActionHandler): () => void;
}

const logger = createLogger('NotificationService');

export class NotificationService implements INotificationService {
  public async initialize(): Promise<void> {
    if (Platform.OS !== 'android') return;

    await notifee.createChannel({
      id: INCOMING_CALL_CHANNEL_ID,
      name: INCOMING_CALL_CHANNEL_NAME,
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibration: true,
    });

    await notifee.createChannel({
      id: 'com.videocall.app.call',
      name: 'Ongoing Call Service',
      importance: AndroidImportance.HIGH,
      sound: 'default',
      vibration: false,
    });

    logger.info('Notifee channels created');
  }

  public async displayIncomingCallNotification(data: IncomingCallNotificationData): Promise<void> {
    await notifee.displayNotification({
      id: data.uuid,
      title: 'Incoming Call',
      body: data.callerName,
      android: {
        channelId: INCOMING_CALL_CHANNEL_ID,
        category: AndroidCategory.CALL,
        importance: AndroidImportance.HIGH,
        visibility: AndroidVisibility.PUBLIC,
        ongoing: true,
        autoCancel: false,
        pressAction: {
          id: 'default',
          launchActivity: 'default',
        },
        fullScreenAction: {
          id: 'default',
          launchActivity: 'default',
        },
        actions: [
          { title: 'Decline', pressAction: { id: 'decline' } },
          { title: 'Answer', pressAction: { id: 'answer', launchActivity: 'default' } },
        ],
      },
    });

    logger.info('Incoming call notification displayed', { uuid: data.uuid });
  }

  public async cancelNotification(notificationId: string): Promise<void> {
    await notifee.cancelNotification(notificationId);
  }

  public onForegroundEvent(handler: NotifeeActionHandler): () => void {
    return notifee.onForegroundEvent(({ type, detail }: { type: EventType; detail: EventDetail }) => {
      const isPress = type === EventType.PRESS;
      const isAction = type === EventType.ACTION_PRESS;
      if (!isPress && !isAction) return;

      const id = detail.notification?.id;
      const actionId = isPress ? 'default' : detail.pressAction?.id;
      if (id && actionId) {
        handler(actionId, id);
      }
    });
  }
}

export const notificationService = new NotificationService();
