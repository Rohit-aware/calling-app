import { useEffect } from 'react';
import { createLogger } from '@infrastructure/logging/logger';
import { useCallSessionStore } from '@store/slices/call-session.store';
import { useAppStore, selectUserId } from '@store/slices/app.store';
import { firebaseService } from '@services/firebase/firebase.service';
import { signalingService } from '@services/firebase/signaling.service';
import { callKeepService } from '@services/callkeep/callkeep.service';
import type { AppNotificationData } from '@typings/call.types';

const logger = createLogger('useForegroundNotifications');

export function useForegroundNotifications(): void {
  const { setSession, clearSession } = useCallSessionStore();
  const userId = useAppStore(selectUserId);

  useEffect(() => {
    const unsubscribe = firebaseService.onForegroundMessage((data: AppNotificationData) => {
      logger.info('Foreground FCM message', { type: data.type, uuid: data.uuid });

      if (data.type === 'incoming_call') {
        const currentSession = useCallSessionStore.getState().session;
        if (currentSession?.uuid === data.uuid) {
          logger.info('Session already exists for FCM incoming call, ignoring trigger', { uuid: data.uuid });
          return;
        }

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
          token: data.token,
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
      }
    });

    return unsubscribe;
  }, [setSession, clearSession]);

  useEffect(() => {
    if (!userId) return;

    const unsubscribe = signalingService.subscribeToIncomingCalls(userId, data => {
      logger.info('Foreground Firestore call received', { uuid: data.uuid });

      const currentSession = useCallSessionStore.getState().session;
      if (currentSession?.uuid === data.uuid) {
        logger.info('Session already exists for incoming Firestore call, ignoring trigger', { uuid: data.uuid });
        return;
      }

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
        token: data.token,
      };

      setSession(session);
      callKeepService.displayIncomingCall(data.uuid, session.caller, data.callType);
    });

    return unsubscribe;
  }, [userId, setSession]);
}

