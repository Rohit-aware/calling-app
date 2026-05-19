
import notifee, { EventType, type Event } from '@notifee/react-native';
import { createLogger } from '@infrastructure/logging/logger';
import { useCallSessionStore } from '@store/slices/call-session.store';
import { navigateTo } from '@app/navigation/navigation.ref';

const logger = createLogger('NotifeeBackground');

/**
 * Handles Notifee notification action presses when the app is in the background
 * or was killed. This covers the "Answer" / "Decline" buttons on the incoming
 * call notification displayed by NotificationService.
 */
export function registerNotifeeBackgroundHandler(): void {
  notifee.onBackgroundEvent(async ({ type, detail }: Event) => {
    if (type !== EventType.ACTION_PRESS) return;

    const actionId = detail.pressAction?.id;
    const notificationId = detail.notification?.id;

    if (!actionId || !notificationId) return;

    logger.info('Notifee background action', { actionId, notificationId });

    if (actionId === 'answer') {
      useCallSessionStore.getState().updateStatus('connecting');
      navigateTo('ActiveCall', { uuid: notificationId });
      await notifee.cancelNotification(notificationId);
    } else if (actionId === 'decline') {
      useCallSessionStore.getState().clearSession();
      await notifee.cancelNotification(notificationId);
    }
  });
}
