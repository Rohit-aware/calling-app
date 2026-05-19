import { useEffect } from 'react';
import { container } from '@infrastructure/di/container';
import { SERVICE_TOKENS } from '@infrastructure/di/tokens';
import { createLogger } from '@infrastructure/logging/logger';
import { useCallSessionStore } from '@store/slices/call-session.store';
import type { IFirebaseService } from '@services/firebase/firebase.service';
import type { ICallKeepService } from '@services/callkeep/callkeep.service';
import { AppNotificationData } from '@typings/call.types';

const logger = createLogger('useForegroundNotifications');

export function useForegroundNotifications(): void {
  const { setSession } = useCallSessionStore();

  useEffect(() => {
    const firebase = container.resolve<IFirebaseService>(SERVICE_TOKENS.FirebaseService);
    const callKeep = container.resolve<ICallKeepService>(SERVICE_TOKENS.CallKeepService);

    const unsubscribe = firebase.onForegroundMessage((data: AppNotificationData) => {
      logger.info('Foreground FCM message', { type: data.type, uuid: data.uuid });

      if (data.type !== 'incoming_call') return;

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
      callKeep.displayIncomingCall(data.uuid, session.caller, data.callType);
    });

    return unsubscribe;
  }, [setSession]);
}
