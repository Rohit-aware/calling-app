import { useEffect, useCallback } from 'react';
import { container } from '@infrastructure/di/container';
import { SERVICE_TOKENS } from '@infrastructure/di/tokens';
import { createLogger } from '@infrastructure/logging/logger';
import { useCallSessionStore } from '@store/slices/call-session.store';
import { navigateTo } from '@app/navigation/navigation.ref';
import type { ICallKeepService } from '@services/callkeep/callkeep.service';

const logger = createLogger('useCallKeepListeners');

export function useCallKeepListeners(): void {
  const { updateStatus, clearSession, session } = useCallSessionStore();

  const handleAnswer = useCallback((uuid: string) => {
    logger.info('Call answered via CallKeep', { uuid });
    updateStatus('connecting');
    navigateTo('ActiveCall', { uuid });
  }, [updateStatus]);

  const handleEndCall = useCallback((uuid: string) => {
    logger.info('Call ended via CallKeep', { uuid });
    updateStatus('ended');
    clearSession();
  }, [updateStatus, clearSession]);

  useEffect(() => {
    const callKeep = container.resolve<ICallKeepService>(SERVICE_TOKENS.CallKeepService);
    callKeep.onAnswer(handleAnswer);
    callKeep.onEndCall(handleEndCall);

    return () => {
      callKeep.removeAllListeners();
    };
  }, [handleAnswer, handleEndCall]);

  useEffect(() => {
    if (session?.status === 'ringing') {
      navigateTo('IncomingCall', { uuid: session.uuid });
    }
  }, [session?.status, session?.uuid]);
}
