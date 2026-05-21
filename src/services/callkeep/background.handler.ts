import { callKeepService } from './callkeep.service';
import { notificationService } from '@services/notification/notification.service';
import { videoSdkTokenProvider } from '@services/videosdk/videosdk-token.provider';
import type { IncomingCallNotificationData } from '@typings/call.types';
import { createLogger } from '@infrastructure/logging/logger';
import { useCallSessionStore } from '@store/slices/call-session.store';
import { navigateTo } from '@app/navigation/navigation.ref';

const logger = createLogger('BackgroundHandler');

export async function handleIncomingCallFromBackground(
  data: IncomingCallNotificationData,
): Promise<void> {
  logger.info('Handling incoming call from background', { uuid: data.uuid });

  await notificationService.initialize();
  await callKeepService.initialize();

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

export async function handleCallAcceptedFromBackground(uuid: string): Promise<void> {
  logger.info('Handling call accepted from background', { uuid });

  const currentSession = useCallSessionStore.getState().session;
  if (currentSession?.uuid === uuid && currentSession.direction === 'outbound') {
    useCallSessionStore.getState().updateStatus('connecting');
    navigateTo('ActiveCall', { uuid });
  } else {
    logger.warn('No matching outbound session for call_accepted', { uuid });
  }
}

export async function handleCallRejectedFromBackground(uuid: string): Promise<void> {
  logger.info('Handling call rejected from background', { uuid });

  await notificationService.initialize();
  await callKeepService.initialize();

  const currentSession = useCallSessionStore.getState().session;
  if (currentSession?.uuid === uuid && currentSession.direction === 'outbound') {
    callKeepService.endCall(uuid);
    useCallSessionStore.getState().clearSession();
    navigateTo('Home', undefined);
  } else {
    logger.warn('No matching outbound session for call_rejected', { uuid });
  }
}
