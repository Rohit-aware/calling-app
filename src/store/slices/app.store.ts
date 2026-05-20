import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';

type AppBootstrapStatus = 'idle' | 'bootstrapping' | 'ready' | 'error';

interface AppState {
  readonly bootstrapStatus: AppBootstrapStatus;
  readonly fcmToken: string | null;
  readonly bootstrapError: string | null;
  readonly userId: string | null;
  readonly userName: string | null;
}

interface AppActions {
  setBootstrapStatus(status: AppBootstrapStatus): void;
  setFcmToken(token: string): void;
  setBootstrapError(error: string): void;
  setUserId(id: string): void;
  setUserName(name: string): void;
}

type AppStore = AppState & AppActions;

export const useAppStore = create<AppStore>()(
  immer(set => ({
    bootstrapStatus: 'idle',
    fcmToken: null,
    bootstrapError: null,
    userId: null,
    userName: null,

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

    setUserId(id) {
      set(state => {
        state.userId = id;
      });
    },

    setUserName(name) {
      set(state => {
        state.userName = name;
      });
    },
  })),
);

export const selectBootstrapStatus = (s: AppStore): AppBootstrapStatus => s.bootstrapStatus;
export const selectFcmToken = (s: AppStore): string | null => s.fcmToken;
export const selectUserId = (s: AppStore): string | null => s.userId;
export const selectUserName = (s: AppStore): string | null => s.userName;
export const selectBootstrapError = (s: AppStore): string | null => s.bootstrapError;
