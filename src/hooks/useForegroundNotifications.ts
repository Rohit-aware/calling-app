import { useEffect } from 'react';
import { createLogger } from '@infrastructure/logging/logger';
import { useCallSessionStore } from '@store/slices/call-session.store';
import { useAppStore, selectUserId } from '@store/slices/app.store';
import { firebaseService } from '@services/firebase/firebase.service';
import { signalingService } from '@services/firebase/signaling.service';
import { callKeepService } from '@services/callkeep/callkeep.service';
import { notificationService } from '@services/notification/notification.service';
import { videoSdkTokenProvider } from '@services/videosdk/videosdk-token.provider';
import { isAlreadyHandled, markAsHandled } from '@shared/utils/notification-dedup';
import { navigateTo } from '@app/navigation/navigation.ref';
import type { AppNotificationData } from '@typings/call.types';

const logger = createLogger('useForegroundNotifications');

export function useForegroundNotifications(): void {
  const { setSession, clearSession } = useCallSessionStore();
  const userId = useAppStore(selectUserId);

  // ─── Notifee Foreground Listener ──────────────────────────────────────────
  useEffect(() => {
    const unsubscribe = notificationService.onForegroundEvent(async (actionId, notificationId) => {
      logger.info('Foreground Notifee action received', { actionId, notificationId });
      try {
        if (actionId === 'answer') {
          logger.info('Answering call from foreground notification', { notificationId });
          await signalingService.acceptCall(notificationId);
          callKeepService.setCallActive(notificationId);

          useCallSessionStore.getState().updateStatus('connecting');
          navigateTo('ActiveCall', { uuid: notificationId });
          await notificationService.cancelNotification(notificationId);
        } else if (actionId === 'decline') {
          logger.info('Declining call from foreground notification', { notificationId });
          await signalingService.rejectCall(notificationId);
          callKeepService.endCall(notificationId);

          useCallSessionStore.getState().clearSession();
          await notificationService.cancelNotification(notificationId);
        } else if (actionId === 'default') {
          logger.info('Tapped foreground notification itself', { notificationId });
          const currentSession = useCallSessionStore.getState().session;
          if (currentSession?.uuid === notificationId && currentSession.status === 'ringing') {
            navigateTo('IncomingCall', { uuid: notificationId });
          }
        }
      } catch (err) {
        logger.error('Failed to process foreground notification action', err, { actionId, notificationId });
      }
    });

    return unsubscribe;
  }, []);

  // ─── FCM Listener ────────────────────────────────────────────────────────
  useEffect(() => {
    const unsubscribe = firebaseService.onForegroundMessage((data: AppNotificationData) => {
      logger.info('Foreground FCM message', { type: data.type, uuid: data.uuid });

      if (data.type === 'incoming_call') {
        if (isAlreadyHandled(data.uuid)) {
          logger.info('Duplicate incoming call suppressed (FCM)', { uuid: data.uuid });
          return;
        }

        const currentSession = useCallSessionStore.getState().session;
        if (currentSession?.uuid === data.uuid) {
          logger.info('Session already exists for FCM incoming call, ignoring trigger', { uuid: data.uuid });
          return;
        }

        markAsHandled(data.uuid);

        const resolvedToken = data.token || videoSdkTokenProvider.getToken();

        const session = {
          uuid: data.uuid,
          meetingId: data.meetingId,
          callType: data.callType,
          direction: 'inbound' as const,
          status: 'ringing' as const,
          caller: {
            id: data.callerId,
            name: data.callerName,
            avatarUrl: data.callerAvatarUrl,
          },
          startedAt: Date.now(),
          token: resolvedToken,
        };

        setSession(session);
        callKeepService.displayIncomingCall(data.uuid, session.caller, data.callType);

      } else if (data.type === 'cancel_call') {
        logger.info('Call cancelled via FCM', { uuid: data.uuid });
        const currentSession = useCallSessionStore.getState().session;
        if (currentSession?.uuid === data.uuid) {
          callKeepService.endCall(data.uuid);
          clearSession();
        }
        void notificationService.cancelNotification(data.uuid);

      } else if (data.type === 'call_accepted') {
        logger.info('Call accepted via FCM', { uuid: data.uuid });
        const currentSession = useCallSessionStore.getState().session;
        if (currentSession?.uuid === data.uuid && currentSession.direction === 'outbound') {
          useCallSessionStore.getState().updateStatus('connecting');
          navigateTo('ActiveCall', { uuid: data.uuid });
        }

      } else if (data.type === 'call_rejected') {
        logger.info('Call rejected via FCM', { uuid: data.uuid });
        const currentSession = useCallSessionStore.getState().session;
        if (currentSession?.uuid === data.uuid && currentSession.direction === 'outbound') {
          callKeepService.endCall(data.uuid);
          clearSession();
          navigateTo('Home', undefined);
        }
      }
    });

    return unsubscribe;
  }, [setSession, clearSession]);

  // ─── Firestore Listener ──────────────────────────────────────────────────
  useEffect(() => {
    if (!userId) return;

    const unsubscribe = signalingService.subscribeToIncomingCalls(userId, data => {
      logger.info('Foreground Firestore call received', { uuid: data.uuid });

      if (isAlreadyHandled(data.uuid)) {
        logger.info('Duplicate incoming call suppressed (Firestore)', { uuid: data.uuid });
        return;
      }

      const currentSession = useCallSessionStore.getState().session;
      if (currentSession?.uuid === data.uuid) {
        logger.info('Session already exists for incoming Firestore call, ignoring trigger', { uuid: data.uuid });
        return;
      }

      markAsHandled(data.uuid);

      const resolvedToken = data.token || videoSdkTokenProvider.getToken();

      const session = {
        uuid: data.uuid,
        meetingId: data.meetingId,
        callType: data.callType,
        direction: 'inbound' as const,
        status: 'ringing' as const,
        caller: {
          id: data.callerId,
          name: data.callerName,
        },
        startedAt: Date.now(),
        token: resolvedToken,
      };

      setSession(session);
      callKeepService.displayIncomingCall(data.uuid, session.caller, data.callType);
    });

    return unsubscribe;
  }, [userId, setSession]);
}
