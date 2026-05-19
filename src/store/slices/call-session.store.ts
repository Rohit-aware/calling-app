import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { CallSession, CallStatus, MediaState } from '@typings/call.types';

interface CallSessionState {
  readonly session: CallSession | null;
  readonly media: MediaState;
}

interface CallSessionActions {
  setSession(session: CallSession): void;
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

export const useCallSessionStore = create<CallSessionStore>()(
  immer(set => ({
    session: null,
    media: initialMedia,

    setSession(session) {
      set(state => {
        state.session = session;
      });
    },

    updateStatus(status) {
      set(state => {
        if (state.session) {
          state.session.status = status;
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
    },
  })),
);

export const selectSession = (state: CallSessionStore): CallSession | null => state.session;
export const selectCallStatus = (state: CallSessionStore): CallStatus | null =>
  state.session?.status ?? null;
export const selectMedia = (state: CallSessionStore): MediaState => state.media;
