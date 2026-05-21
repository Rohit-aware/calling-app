import { HttpClient, type IHttpClient } from '@infrastructure/network/http.client';
import { getAppConfig } from '@infrastructure/config/app.config';
import { createLogger } from '@infrastructure/logging/logger';

// ─── Constants ───────────────────────────────────────────────────────────────

const BACKEND_PATHS = {
  INITIATE: '/api/calls/initiate',
  END: '/api/calls/end',
  REJECT: '/api/calls/reject',
  ACCEPT: '/api/calls/accept',
} as const;

const INITIATE_RETRY_COUNT = 1;
const ACTION_RETRY_COUNT = 0;
const BACKEND_TIMEOUT_MS = 5_000;

// ─── Types ───────────────────────────────────────────────────────────────────

export interface InitiateCallParams {
  readonly callId: string;
  readonly callerId: string;
  readonly callerName: string;
  readonly receiverId: string;
  readonly meetingId: string;
  readonly callType: 'audio' | 'video';
}

export interface CallActionParams {
  readonly callId: string;
  readonly callerId: string;
  readonly receiverId: string;
}

export interface IBackendService {
  notifyInitiateCall(params: InitiateCallParams): Promise<void>;
  notifyEndCall(params: CallActionParams): Promise<void>;
  notifyRejectCall(params: CallActionParams): Promise<void>;
  notifyAcceptCall(params: CallActionParams): Promise<void>;
}

// ─── Implementation ─────────────────────────────────────────────────────────

const logger = createLogger('BackendService');

class BackendService implements IBackendService {
  private httpClient: IHttpClient | null = null;

  private getClient(): IHttpClient | null {
    if (this.httpClient) {
      return this.httpClient;
    }

    const config = getAppConfig();
    if (!config.backendUrl) {
      logger.warn('BACKEND_URL not configured, skipping backend notification');
      return null;
    }

    this.httpClient = new HttpClient('http://192.168.1.2:8080');
    return this.httpClient;
  }

  public async notifyInitiateCall(params: InitiateCallParams): Promise<void> {
    const client = this.getClient();
    if (!client) return;

    const result = await client.post(BACKEND_PATHS.INITIATE, params, {
      retries: INITIATE_RETRY_COUNT,
      timeoutMs: BACKEND_TIMEOUT_MS,
    });

    if (!result.success) {
      logger.error('Backend notification failed', result.error, {
        action: 'initiateCall',
        callId: params.callId,
        receiverId: params.receiverId,
        statusCode: result.statusCode,
      });
      return;
    }

    logger.info('Backend notified: initiateCall', { callId: params.callId });
  }

  public async notifyEndCall(params: CallActionParams): Promise<void> {
    const client = this.getClient();
    if (!client) return;

    const result = await client.post(BACKEND_PATHS.END, params, {
      retries: ACTION_RETRY_COUNT,
      timeoutMs: BACKEND_TIMEOUT_MS,
    });

    if (!result.success) {
      logger.error('Backend notification failed', result.error, {
        action: 'endCall',
        callId: params.callId,
        receiverId: params.receiverId,
        statusCode: result.statusCode,
      });
      return;
    }

    logger.info('Backend notified: endCall', { callId: params.callId });
  }

  public async notifyRejectCall(params: CallActionParams): Promise<void> {
    const client = this.getClient();
    if (!client) return;

    const result = await client.post(BACKEND_PATHS.REJECT, params, {
      retries: ACTION_RETRY_COUNT,
      timeoutMs: BACKEND_TIMEOUT_MS,
    });

    if (!result.success) {
      logger.error('Backend notification failed', result.error, {
        action: 'rejectCall',
        callId: params.callId,
        receiverId: params.receiverId,
        statusCode: result.statusCode,
      });
      return;
    }

    logger.info('Backend notified: rejectCall', { callId: params.callId });
  }

  public async notifyAcceptCall(params: CallActionParams): Promise<void> {
    const client = this.getClient();
    if (!client) return;

    const result = await client.post(BACKEND_PATHS.ACCEPT, params, {
      retries: ACTION_RETRY_COUNT,
      timeoutMs: BACKEND_TIMEOUT_MS,
    });

    if (!result.success) {
      logger.error('Backend notification failed', result.error, {
        action: 'acceptCall',
        callId: params.callId,
        receiverId: params.receiverId,
        statusCode: result.statusCode,
      });
      return;
    }

    logger.info('Backend notified: acceptCall', { callId: params.callId });
  }
}

export const backendService: IBackendService = new BackendService();
