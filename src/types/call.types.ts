export type CallType = 'audio' | 'video';

export type CallDirection = 'inbound' | 'outbound';

export type CallStatus =
  | 'idle'
  | 'ringing'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'ended'
  | 'failed'
  | 'missed';

export interface CallerInfo {
  readonly id: string;
  readonly name: string;
  readonly avatarUrl?: string | undefined;
}

export interface CallSession {
  readonly uuid: string;
  readonly meetingId: string;
  readonly callType: CallType;
  readonly direction: CallDirection;
  readonly status: CallStatus;
  readonly caller: CallerInfo;
  readonly startedAt: number;
  readonly token: string;
}

export type CallEvent =
  | { readonly type: 'INCOMING_CALL'; readonly session: CallSession }
  | { readonly type: 'CALL_ANSWERED' }
  | { readonly type: 'CALL_REJECTED' }
  | { readonly type: 'CALL_ENDED' }
  | { readonly type: 'CALL_FAILED'; readonly reason: string }
  | { readonly type: 'CALL_RECONNECTING' }
  | { readonly type: 'CALL_RECONNECTED' }
  | { readonly type: 'CALL_MISSED' };

export interface MediaState {
  readonly isMicOn: boolean;
  readonly isCameraOn: boolean;
  readonly isSpeakerOn: boolean;
}

export interface IncomingCallNotificationData {
  readonly type: 'incoming_call';
  readonly uuid: string;
  readonly meetingId: string;
  readonly callType: CallType;
  readonly callerId: string;
  readonly callerName: string;
  readonly callerAvatarUrl?: string | undefined;
  readonly token?: string | undefined;
}

export interface CancelCallNotificationData {
  readonly type: 'cancel_call';
  readonly uuid: string;
}

export interface CallAcceptedNotificationData {
  readonly type: 'call_accepted';
  readonly uuid: string;
}

export interface CallRejectedNotificationData {
  readonly type: 'call_rejected';
  readonly uuid: string;
}

export type AppNotificationData =
  | IncomingCallNotificationData
  | CancelCallNotificationData
  | CallAcceptedNotificationData
  | CallRejectedNotificationData;

