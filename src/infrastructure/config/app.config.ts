import { AppError, ErrorCode } from '@typings/errors';
import { VIDEOSDK_TOKEN } from '@env';

export interface IAppConfig {
  readonly videoSdkToken: string;
  readonly appBundleId: string;
  readonly appName: string;
  readonly isProduction: boolean;
}

class AppConfigService implements IAppConfig {
  public readonly videoSdkToken: string;
  public readonly appBundleId = 'com.videocall.app';
  public readonly appName = 'VideoCall';
  public readonly isProduction = !__DEV__;

  public constructor() {
    if (!VIDEOSDK_TOKEN) {
      throw new AppError(
        ErrorCode.FIREBASE_INIT_FAILED,
        'Missing required environment variable: VIDEOSDK_TOKEN',
      );
    }
    this.videoSdkToken = VIDEOSDK_TOKEN;
  }
}

let instance: AppConfigService | null = null;

export function getAppConfig(): IAppConfig {
  if (!instance) {
    instance = new AppConfigService();
  }
  return instance;
}
