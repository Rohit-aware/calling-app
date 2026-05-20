import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { CallSession, CallStatus, MediaState } from '@typings/call.types';

interface CallSessionState {
  readonly session: CallSession | null;
  readonly media: MediaState;
}

interface CallSessionActions {
  setSession(session: CallSession): void;
  updateSession(patch: Partial<CallSession>): void;
  updateStatus(status: CallStatus): void;
  updateMedia(patch: Partial<MediaState>): void;
  clearSession(): void;
}

type CallSessionStore = CallSessionState & CallSessionActions;

const initialMedia: MediaState = {
  isMicOn: true,
  isCameraOn: true,
  isSpeakerOn: false,
};

import { createLogger } from '@infrastructure/logging/logger';
import { storageService } from '@services/storage/storage.service';

const logger = createLogger('CallSessionStore');

export const useCallSessionStore = create<CallSessionStore>()(
  immer(set => ({
    session: null,
    media: initialMedia,

    setSession(session) {
      set(state => {
        state.session = session;
      });
      try {
        storageService.setString('active_session', JSON.stringify(session));
      } catch (err) {
        logger.error('Failed to persist session to MMKV', err);
      }
    },

    updateSession(patch) {
      set(state => {
        if (state.session) {
          Object.assign(state.session, patch);
          try {
            storageService.setString('active_session', JSON.stringify(state.session));
          } catch (err) {
            logger.error('Failed to update session in MMKV', err);
          }
        }
      });
    },

    updateStatus(status) {
      set(state => {
        if (state.session) {
          state.session.status = status;
          try {
            storageService.setString('active_session', JSON.stringify(state.session));
          } catch (err) {
            logger.error('Failed to update session status in MMKV', err);
          }
        }
      });
    },

    updateMedia(patch) {
      set(state => {
        Object.assign(state.media, patch);
      });
    },

    clearSession() {
      set(state => {
        state.session = null;
        state.media = initialMedia;
      });
      try {
        storageService.delete('active_session');
      } catch (err) {
        logger.error('Failed to clear session from MMKV', err);
      }
    },
  })),
);

export const selectSession = (state: CallSessionStore): CallSession | null => state.session;
export const selectCallStatus = (state: CallSessionStore): CallStatus | null =>
  state.session?.status ?? null;
export const selectMedia = (state: CallSessionStore): MediaState => state.media;
