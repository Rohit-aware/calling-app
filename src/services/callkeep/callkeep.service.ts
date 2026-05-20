import CallKeep from 'react-native-callkeep';
import { Platform } from 'react-native';
import { createLogger } from '@infrastructure/logging/logger';
import { AppError, ErrorCode } from '@typings/errors';
import type { CallerInfo, CallType } from '@typings/call.types';

export type CallKeepEventType = 'answer' | 'end' | 'didLoadWithEvents';

export interface ICallKeepService {
  initialize(): Promise<void>;
  displayIncomingCall(uuid: string, caller: CallerInfo, callType: CallType): void;
  endCall(uuid: string): void;
  setCallActive(uuid: string): void;
  onAnswer(handler: (uuid: string) => void): void;
  onEndCall(handler: (uuid: string) => void): void;
  removeAllListeners(): void;
}

const APP_NAME = 'VideoCall';
const logger = createLogger('CallKeepService');

export class CallKeepService implements ICallKeepService {
  private initialized = false;

  public async initialize(): Promise<void> {
    if (this.initialized) return;

    try {
      await CallKeep.setup({
        ios: {
          appName: APP_NAME,
          supportsVideo: true,
          maximumCallGroups: '1',
          maximumCallsPerCallGroup: '1',
        },
        android: {
          selfManaged: true,
          alertTitle: 'Permissions required',
          alertDescription: 'Allow VideoCall to manage calls',
          cancelButton: 'Cancel',
          okButton: 'OK',
          imageName: 'ic_launcher',
          additionalPermissions: [],
          foregroundService: {
            channelId: 'com.videocall.app.call',
            channelName: 'Active Call',
            notificationTitle: 'Call in progress',
          },
        },
      });

      if (Platform.OS === 'android') {
        CallKeep.setAvailable(true);
      }

      this.initialized = true;
      logger.info('CallKeep initialized');
    } catch (error) {
      logger.error('CallKeep init failed', error);
      throw new AppError(ErrorCode.CALLKEEP_INIT_FAILED, 'CallKeep setup failed');
    }
  }

  public displayIncomingCall(uuid: string, caller: CallerInfo, callType: CallType): void {
    CallKeep.displayIncomingCall(
      uuid,
      caller.id,
      caller.name,
      'generic',
      callType === 'video',
    );
    logger.info('Displaying incoming call', { uuid, callType });
  }

  public endCall(uuid: string): void {
    CallKeep.endCall(uuid);
    logger.info('Call ended via CallKeep', { uuid });
  }

  public setCallActive(uuid: string): void {
    CallKeep.setCurrentCallActive(uuid);
  }

  public onAnswer(handler: (uuid: string) => void): void {
    CallKeep.addEventListener('answerCall', ({ callUUID }) => handler(callUUID));
  }

  public onEndCall(handler: (uuid: string) => void): void {
    CallKeep.addEventListener('endCall', ({ callUUID }) => handler(callUUID));
  }

  public removeAllListeners(): void {
    CallKeep.removeEventListener('answerCall');
    CallKeep.removeEventListener('endCall');
  }
}

export const callKeepService = new CallKeepService();
