import { getVideoSdkToken } from './videosdk.token';

// ─── Interface ───────────────────────────────────────────────────────────────

/**
 * Abstraction for VideoSDK token generation.
 * Allows future migration to backend-issued tokens without rewriting handlers.
 */
export interface IVideoSdkTokenProvider {
  getToken(): string;
}

// ─── Local Implementation ───────────────────────────────────────────────────

/**
 * Generates tokens locally using environment variables (VIDEOSDK_API_KEY + VIDEOSDK_SECRET).
 * This is the current default implementation.
 */
export class LocalEnvTokenProvider implements IVideoSdkTokenProvider {
  public getToken(): string {
    return getVideoSdkToken();
  }
}

// ─── Future Placeholder ─────────────────────────────────────────────────────
// export class BackendTokenProvider implements IVideoSdkTokenProvider {
//   public getToken(): string {
//     // Fetch token from backend server
//   }
// }

// ─── Singleton ───────────────────────────────────────────────────────────────

export const videoSdkTokenProvider: IVideoSdkTokenProvider = new LocalEnvTokenProvider();
