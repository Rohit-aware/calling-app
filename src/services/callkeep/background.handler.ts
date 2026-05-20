import { callKeepService } from './callkeep.service';
import { notificationService } from '@services/notification/notification.service';
import type { IncomingCallNotificationData } from '@typings/call.types';
import { createLogger } from '@infrastructure/logging/logger';
import { useCallSessionStore } from '@store/slices/call-session.store';

const logger = createLogger('BackgroundHandler');

export async function handleIncomingCallFromBackground(
  data: IncomingCallNotificationData,
): Promise<void> {
  logger.info('Handling incoming call from background', { uuid: data.uuid });

  await notificationService.initialize();
  await callKeepService.initialize();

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

  useCallSessionStore.getState().setSession(session);

  callKeepService.displayIncomingCall(data.uuid, session.caller, data.callType);

  await notificationService.displayIncomingCallNotification(data);
}

export async function handleCancelCallFromBackground(uuid: string): Promise<void> {
  logger.info('Handling cancel call from background', { uuid });

  await notificationService.initialize();
  await callKeepService.initialize();

  useCallSessionStore.getState().clearSession();
  callKeepService.endCall(uuid);
  await notificationService.cancelNotification(uuid);
}
