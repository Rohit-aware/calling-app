import axios, {
  type AxiosInstance,
  type AxiosRequestConfig,
  type AxiosError,
} from 'axios';
import { createLogger } from '@infrastructure/logging/logger';

// ─── Types ───────────────────────────────────────────────────────────────────

export interface RequestOptions {
  readonly timeoutMs?: number;
  readonly retries?: number;
  readonly signal?: AbortSignal;
}

export interface HttpResult<T> {
  readonly success: boolean;
  readonly data: T | null;
  readonly error: string | null;
  readonly statusCode: number | null;
}

export interface IHttpClient {
  post<TBody, TResponse = unknown>(
    path: string,
    body: TBody,
    options?: RequestOptions,
  ): Promise<HttpResult<TResponse>>;
}

// ─── Constants ───────────────────────────────────────────────────────────────

const DEFAULT_TIMEOUT_MS = 5_000;
const DEFAULT_RETRIES = 0;
const RETRY_BASE_DELAY_MS = 500;

// ─── Implementation ─────────────────────────────────────────────────────────

const logger = createLogger('HttpClient');

function buildErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

function getRetryDelay(attempt: number): number {
  return RETRY_BASE_DELAY_MS * Math.pow(2, attempt);
}

function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export class HttpClient implements IHttpClient {
  private readonly client: AxiosInstance;

  public constructor(baseURL: string) {
    this.client = axios.create({
      baseURL,
      timeout: DEFAULT_TIMEOUT_MS,
      headers: { 'Content-Type': 'application/json' },
    });

    this.client.interceptors.request.use(config => {
      logger.debug('HTTP request', {
        method: config.method?.toUpperCase(),
        url: config.url,
      });
      return config;
    });

    this.client.interceptors.response.use(
      response => {
        logger.debug('HTTP response', {
          status: response.status,
          url: response.config.url,
        });
        return response;
      },
      (error: AxiosError) => {
        logger.warn('HTTP response error', {
          status: error.response?.status ?? null,
          url: error.config?.url,
          message: error.message,
        });
        return Promise.reject(error);
      },
    );
  }

  public async post<TBody, TResponse = unknown>(
    path: string,
    body: TBody,
    options?: RequestOptions,
  ): Promise<HttpResult<TResponse>> {
    const retries = options?.retries ?? DEFAULT_RETRIES;
    const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;

    let lastError: string | null = null;
    let lastStatusCode: number | null = null;

    for (let attempt = 0; attempt <= retries; attempt++) {
      if (attempt > 0) {
        const retryDelay = getRetryDelay(attempt - 1);
        logger.info('Retrying HTTP request', {
          path,
          attempt,
          delayMs: retryDelay,
        });
        await delay(retryDelay);
      }

      try {
        const config: AxiosRequestConfig = {
          timeout: timeoutMs,
          ...(options?.signal ? { signal: options.signal } : {}),
        };

        const response = await this.client.post<TResponse>(path, body, config);

        return {
          success: true,
          data: response.data,
          error: null,
          statusCode: response.status,
        };
      } catch (error) {
        const axiosError = error as AxiosError;
        lastError = buildErrorMessage(error);
        lastStatusCode = axiosError.response?.status ?? null;

        if (axiosError.code === 'ERR_CANCELED') {
          break;
        }
      }
    }

    return {
      success: false,
      data: null,
      error: lastError,
      statusCode: lastStatusCode,
    };
  }
}
