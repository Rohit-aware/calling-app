import { useEffect, useCallback } from 'react';
import { createLogger } from '@infrastructure/logging/logger';
import { useCallSessionStore } from '@store/slices/call-session.store';
import { navigateTo } from '@app/navigation/navigation.ref';
import { callKeepService } from '@services/callkeep/callkeep.service';
import { signalingService } from '@services/firebase/signaling.service';
import type { CallStatus } from '@typings/call.types';

const logger = createLogger('useCallKeepListeners');

export function useCallKeepListeners(): void {
  const { updateStatus, updateSession, clearSession, session } = useCallSessionStore();

  const handleAnswer = useCallback(
    async (uuid: string) => {
      logger.info('Call answered via CallKeep', { uuid });
      try {
        await signalingService.acceptCall(uuid);
        updateStatus('connecting');
        navigateTo('ActiveCall', { uuid });
      } catch (err) {
        logger.error('Failed to accept call in handleAnswer', err);
      }
    },
    [updateStatus],
  );

  const handleEndCall = useCallback(
    async (uuid: string) => {
      logger.info('Call ended via CallKeep', { uuid });
      try {
        await signalingService.endCall(uuid);
      } catch (err) {
        logger.error('Failed to end call in handleEndCall', err);
      }
      updateStatus('ended');
      clearSession();
    },
    [updateStatus, clearSession],
  );

  useEffect(() => {
    callKeepService.onAnswer(handleAnswer);
    callKeepService.onEndCall(handleEndCall);

    return () => {
      callKeepService.removeAllListeners();
    };
  }, [handleAnswer, handleEndCall]);

  useEffect(() => {
    if (!session?.uuid) return;

    const uuid = session.uuid;

    logger.info('Subscribing to call document updates in Firestore', { uuid });
    const unsubscribe = signalingService.subscribeToCall(uuid, (status, meetingId) => {
      logger.info('Firestore call doc snapshot changed', { status, meetingId });

      const currentSession = useCallSessionStore.getState().session;
      if (!currentSession) return;

      if (status === 'connecting' || status === 'connected') {
        if (currentSession.status === 'ringing') {
          updateSession({ status: status as CallStatus, meetingId });
          navigateTo('ActiveCall', { uuid });
        }
      } else if (status === 'ended') {
        logger.info('Call ended by peer, clearing session and CallKeep');
        callKeepService.endCall(uuid);
        clearSession();
        navigateTo('Home', undefined);
      }
    });

    return () => {
      logger.info('Unsubscribing from call document updates in Firestore', { uuid });
      unsubscribe();
    };
  }, [session?.uuid, updateSession, clearSession]);

  useEffect(() => {
    if (session?.status === 'ringing') {
      navigateTo('IncomingCall', { uuid: session.uuid });
    } else if (session?.status === 'connecting' || session?.status === 'connected') {
      navigateTo('ActiveCall', { uuid: session.uuid });
    }
  }, [session?.status, session?.uuid]);
}
