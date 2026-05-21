import { AppError, ErrorCode } from '@typings/errors';
import { VIDEOSDK_TOKEN, VIDEOSDK_API_KEY, VIDEOSDK_SECRET, BACKEND_URL } from '@env';

export interface IAppConfig {
  readonly videoSdkToken: string;
  readonly videoSdkApiKey: string | undefined;
  readonly videoSdkSecret: string | undefined;
  readonly backendUrl: string;
  readonly appBundleId: string;
  readonly appName: string;
  readonly isProduction: boolean;
}

class AppConfigService implements IAppConfig {
  public readonly videoSdkToken: string;
  public readonly videoSdkApiKey: string | undefined;
  public readonly videoSdkSecret: string | undefined;
  public readonly backendUrl: string;
  public readonly appBundleId = 'com.videocall.app';
  public readonly appName = 'VideoCall';
  public readonly isProduction = !__DEV__;

  public constructor() {
    if (!VIDEOSDK_TOKEN && (!VIDEOSDK_API_KEY || !VIDEOSDK_SECRET)) {
      throw new AppError(
        ErrorCode.FIREBASE_INIT_FAILED,
        'Missing required environment variables: Provide either VIDEOSDK_TOKEN or both VIDEOSDK_API_KEY and VIDEOSDK_SECRET in .env',
      );
    }
    this.videoSdkToken = VIDEOSDK_TOKEN || '';
    this.videoSdkApiKey = VIDEOSDK_API_KEY;
    this.videoSdkSecret = VIDEOSDK_SECRET;
    this.backendUrl = BACKEND_URL || '';
  }
}

let instance: AppConfigService | null = null;

export function getAppConfig(): IAppConfig {
  if (!instance) {
    instance = new AppConfigService();
  }
  return instance;
}

