import { AppError, ErrorCode } from '@typings/errors';

export interface IAppConfig {
  readonly appBundleId: string;
  readonly appName: string;
  readonly isProduction: boolean;
  getVideoSdkToken(): string;
}

class AppConfigService implements IAppConfig {
  public readonly appBundleId = 'com.videocall.app';
  public readonly appName = 'VideoCall';
  public readonly isProduction = !__DEV__;

  public getVideoSdkToken(): string {
    const token = process.env['VIDEOSDK_TOKEN'];
    if (!token) {
      throw new AppError(
        ErrorCode.VIDEOSDK_TOKEN_MISSING,
        'VIDEOSDK_TOKEN is not set in .env',
      );
    }
    return token;
  }
}

let instance: AppConfigService | null = null;

export function getAppConfig(): IAppConfig {
  if (!instance) {
    instance = new AppConfigService();
  }
  return instance;
}
