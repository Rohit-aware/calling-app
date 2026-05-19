import { injectable } from 'tsyringe';
import axios, { type AxiosInstance, type AxiosRequestConfig } from 'axios';
import { createLogger } from '@infrastructure/logging/logger';

const RETRY_COUNT = 3;
const RETRY_DELAY_MS = 1000;
const REQUEST_TIMEOUT_MS = 15000;
const logger = createLogger('HttpClient');

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

export interface IHttpClient {
  get<T>(url: string, config?: AxiosRequestConfig): Promise<T>;
  post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T>;
}

@injectable()
export class HttpClient implements IHttpClient {
  private readonly client: AxiosInstance;

  public constructor() {
    this.client = axios.create({ timeout: REQUEST_TIMEOUT_MS });
    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    this.client.interceptors.response.use(
      response => response,
      async error => {
        const config = error.config as AxiosRequestConfig & { _retryCount?: number };
        config._retryCount = (config._retryCount ?? 0) + 1;

        if (config._retryCount > RETRY_COUNT) {
          logger.error('Max retries exceeded', error);
          return Promise.reject(error);
        }

        logger.warn('Retrying request', { attempt: config._retryCount });
        await sleep(RETRY_DELAY_MS * config._retryCount);
        return this.client.request(config);
      },
    );
  }

  public async get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.get<T>(url, config);
    return response.data;
  }

  public async post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
    const response = await this.client.post<T>(url, data, config);
    return response.data;
  }
}
