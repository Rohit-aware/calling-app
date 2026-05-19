import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

type AppBootstrapStatus = 'idle' | 'bootstrapping' | 'ready' | 'error';

interface AppState {
  readonly bootstrapStatus: AppBootstrapStatus;
  readonly fcmToken: string | null;
  readonly bootstrapError: string | null;
}

interface AppActions {
  setBootstrapStatus(status: AppBootstrapStatus): void;
  setFcmToken(token: string): void;
  setBootstrapError(error: string): void;
}

type AppStore = AppState & AppActions;

export const useAppStore = create<AppStore>()(
  immer(set => ({
    bootstrapStatus: 'idle',
    fcmToken: null,
    bootstrapError: null,

    setBootstrapStatus(status) {
      set(state => {
        state.bootstrapStatus = status;
        if (status !== 'error') {
          state.bootstrapError = null;
        }
      });
    },

    setFcmToken(token) {
      set(state => {
        state.fcmToken = token;
      });
    },

    setBootstrapError(error) {
      set(state => {
        state.bootstrapError = error;
        state.bootstrapStatus = 'error';
      });
    },
  })),
);

export const selectBootstrapStatus = (s: AppStore): AppBootstrapStatus => s.bootstrapStatus;
export const selectFcmToken = (s: AppStore): string | null => s.fcmToken;
