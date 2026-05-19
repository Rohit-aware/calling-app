import { injectable } from 'tsyringe';
import { createLogger } from '@infrastructure/logging/logger';
import { AppError, ErrorCode } from '@typings/errors';

export interface MeetingConfig {
  readonly meetingId: string;
  readonly token: string;
  readonly name: string;
  readonly micEnabled: boolean;
  readonly webcamEnabled: boolean;
  readonly mode: 'SEND_AND_RECV';
}

export interface IVideoSdkAdapter {
  createRoom(token: string): Promise<string>;
  getMeetingConfig(meetingId: string, token: string, participantName: string): MeetingConfig;
}

const VIDEOSDK_ROOMS_API = 'https://api.videosdk.live/v2/rooms';
const logger = createLogger('VideoSdkAdapter');

interface RoomsApiResponse {
  readonly roomId: string;
}

@injectable()
export class VideoSdkAdapter implements IVideoSdkAdapter {
  public async createRoom(token: string): Promise<string> {
    if (!token) {
      throw new AppError(ErrorCode.VIDEOSDK_TOKEN_MISSING, 'Token required to create a room');
    }

    const response = await fetch(VIDEOSDK_ROOMS_API, {
      method: 'POST',
      headers: {
        Authorization: token,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({}),
    });

    if (!response.ok) {
      logger.error('Room creation failed', undefined, { status: response.status });
      throw new AppError(
        ErrorCode.VIDEOSDK_JOIN_FAILED,
        `VideoSDK room creation failed with status: ${response.status}`,
      );
    }

    const data = (await response.json()) as RoomsApiResponse;

    if (!data.roomId) {
      throw new AppError(ErrorCode.VIDEOSDK_JOIN_FAILED, 'VideoSDK returned no roomId');
    }

    logger.info('Room created', { roomId: data.roomId });
    return data.roomId;
  }

  public getMeetingConfig(
    meetingId: string,
    token: string,
    participantName: string,
  ): MeetingConfig {
    if (!token) {
      throw new AppError(ErrorCode.VIDEOSDK_TOKEN_MISSING, 'VideoSDK token is missing');
    }

    return {
      meetingId,
      token,
      name: participantName,
      micEnabled: true,
      webcamEnabled: true,
      mode: 'SEND_AND_RECV',
    };
  }
}

export function getVideoSdkToken(): string {
  const token = process.env['VIDEOSDK_TOKEN'];
  if (!token) {
    throw new AppError(ErrorCode.VIDEOSDK_TOKEN_MISSING, 'VIDEOSDK_TOKEN not set in .env');
  }
  return token;
}
