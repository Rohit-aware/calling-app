export const ErrorCode = {
  FIREBASE_INIT_FAILED: 'FIREBASE_INIT_FAILED',
  FCM_TOKEN_FAILED: 'FCM_TOKEN_FAILED',
  NOTIFICATION_PERMISSION_DENIED: 'NOTIFICATION_PERMISSION_DENIED',
  CALLKEEP_INIT_FAILED: 'CALLKEEP_INIT_FAILED',
  VIDEOSDK_JOIN_FAILED: 'VIDEOSDK_JOIN_FAILED',
  VIDEOSDK_TOKEN_MISSING: 'VIDEOSDK_TOKEN_MISSING',
  INVALID_NOTIFICATION_PAYLOAD: 'INVALID_NOTIFICATION_PAYLOAD',
  SESSION_NOT_FOUND: 'SESSION_NOT_FOUND',
  NETWORK_UNAVAILABLE: 'NETWORK_UNAVAILABLE',
  STORAGE_READ_FAILED: 'STORAGE_READ_FAILED',
  STORAGE_WRITE_FAILED: 'STORAGE_WRITE_FAILED',
  BACKEND_NOTIFICATION_FAILED: 'BACKEND_NOTIFICATION_FAILED',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly context?: Readonly<Record<string, unknown>> | undefined;

  public constructor(
    code: ErrorCode,
    message: string,
    context?: Readonly<Record<string, unknown>> | undefined,
  ) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.context = context;
  }
}

export class NetworkError extends AppError {}
export class StorageError extends AppError {}
export class CallError extends AppError {}
export class NotificationError extends AppError {}
