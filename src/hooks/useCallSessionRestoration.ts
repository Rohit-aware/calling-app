import { useEffect, useState } from 'react';
import { useCallSessionStore } from '@store/slices/call-session.store';
import { useAppStore } from '@store/slices/app.store';
import { getVideoSdkToken } from '@services/videosdk/videosdk.token';
import { signalingService } from '@services/firebase/signaling.service';

export function useCallSessionRestoration(uuid: string): boolean {
  const [isLoading, setIsLoading] = useState(() => !useCallSessionStore.getState().session);

  useEffect(() => {
    const currentSession = useCallSessionStore.getState().session;
    if (currentSession) {
      setIsLoading(false);
      return;
    }

    let active = true;
    const restoreSession = async () => {
      try {
        const callData = await signalingService.getCall(uuid);
        if (callData && active) {
          if (callData.status === 'ended') {
            return;
          }

          const myUserId = useAppStore.getState().userId;
          const direction: 'outbound' | 'inbound' = callData.callerId === myUserId ? 'outbound' : 'inbound';

          const reconstructedSession = {
            uuid: callData.id,
            meetingId: callData.meetingId,
            callType: callData.callType,
            direction,
            status: callData.status,
            caller: {
              id: callData.callerId,
              name: callData.callerName,
            },
            startedAt: callData.createdAt ? callData.createdAt.seconds * 1000 : Date.now(),
            token: callData.token || getVideoSdkToken(),
          };
          useCallSessionStore.getState().setSession(reconstructedSession);
        }
      } catch (err) {
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    restoreSession();
    return () => {
      active = false;
    };
  }, [uuid]);

  return isLoading;
}
