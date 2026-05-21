import notifee, { EventType, type Event } from '@notifee/react-native';
import { createLogger } from '@infrastructure/logging/logger';
import { useCallSessionStore } from '@store/slices/call-session.store';
import { navigateTo } from '@app/navigation/navigation.ref';
import { signalingService } from '@services/firebase/signaling.service';
import { callKeepService } from '@services/callkeep/callkeep.service';

const logger = createLogger('NotifeeBackground');

export function registerNotifeeBackgroundHandler(): void {
  notifee.onBackgroundEvent(async ({ type, detail }: Event) => {
    const isPress = type === EventType.PRESS;
    const isAction = type === EventType.ACTION_PRESS;
    if (!isPress && !isAction) return;

    const notificationId = detail.notification?.id;
    const actionId = isPress ? 'default' : detail.pressAction?.id;

    if (!actionId || !notificationId) return;

    logger.info('Notifee background action', { actionId, notificationId, type });

    try {
      if (actionId === 'answer') {
        logger.info('Answering call from background notification', { notificationId });
        await signalingService.acceptCall(notificationId);
        callKeepService.setCallActive(notificationId);

        useCallSessionStore.getState().updateStatus('connecting');
        navigateTo('ActiveCall', { uuid: notificationId });
        await notifee.cancelNotification(notificationId);
      } else if (actionId === 'decline') {
        logger.info('Declining call from background notification', { notificationId });
        await signalingService.rejectCall(notificationId);
        callKeepService.endCall(notificationId);

        useCallSessionStore.getState().clearSession();
        await notifee.cancelNotification(notificationId);
      } else if (actionId === 'default') {
        logger.info('Default tap on background notification, routing to IncomingCall', { notificationId });
        navigateTo('IncomingCall', { uuid: notificationId });
      }
    } catch (error) {
      logger.error('Failed to process background notification action', error, { actionId, notificationId });
      if (actionId === 'decline') {
        useCallSessionStore.getState().clearSession();
        await notifee.cancelNotification(notificationId);
      }
    }
  });
}
