import { container } from '@infrastructure/di/container';
import { SERVICE_TOKENS } from '@infrastructure/di/tokens';
import type { ICallKeepService } from './callkeep.service';
import type { INotificationService } from '@services/notification/notification.service';
import type { AppNotificationData } from '@typings/call.types';
import { createLogger } from '@infrastructure/logging/logger';
import { useCallSessionStore } from '@store/slices/call-session.store';

const logger = createLogger('BackgroundHandler');

export async function handleIncomingCallFromBackground(
  data: AppNotificationData,
): Promise<void> {
  logger.info('Handling incoming call from background', { uuid: data.uuid });

  const callKeep = container.resolve<ICallKeepService>(SERVICE_TOKENS.CallKeepService);
  const notifications = container.resolve<INotificationService>(
    SERVICE_TOKENS.NotificationService,
  );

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

  callKeep.displayIncomingCall(data.uuid, session.caller, data.callType);

  await notifications.displayIncomingCallNotification(data);
}
