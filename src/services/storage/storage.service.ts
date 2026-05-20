import { createMMKV, type MMKV } from 'react-native-mmkv';
import { AppError, ErrorCode } from '@typings/errors';
import { createLogger } from '@infrastructure/logging/logger';

export interface IStorageService {
  getString(key: string): string | undefined;
  setString(key: string, value: string): void;
  getBoolean(key: string): boolean | undefined;
  setBoolean(key: string, value: boolean): void;
  delete(key: string): void;
  clearAll(): void;
}

const STORAGE_ID = 'videocall.app.store';
const logger = createLogger('StorageService');

export class StorageService implements IStorageService {
  private readonly storage: MMKV;

  public constructor() {
    this.storage = createMMKV({ id: STORAGE_ID });
  }

  public getString(key: string): string | undefined {
    try {
      return this.storage.getString(key);
    } catch (error) {
      logger.error('getString failed', error, { key });
      throw new AppError(ErrorCode.STORAGE_READ_FAILED, `Failed to read key: ${key}`);
    }
  }

  public setString(key: string, value: string): void {
    try {
      this.storage.set(key, value);
    } catch (error) {
      logger.error('setString failed', error, { key });
      throw new AppError(ErrorCode.STORAGE_WRITE_FAILED, `Failed to write key: ${key}`);
    }
  }

  public getBoolean(key: string): boolean | undefined {
    try {
      return this.storage.getBoolean(key);
    } catch (error) {
      logger.error('getBoolean failed', error, { key });
      throw new AppError(ErrorCode.STORAGE_READ_FAILED, `Failed to read key: ${key}`);
    }
  }

  public setBoolean(key: string, value: boolean): void {
    try {
      this.storage.set(key, value);
    } catch (error) {
      logger.error('setBoolean failed', error, { key });
      throw new AppError(ErrorCode.STORAGE_WRITE_FAILED, `Failed to write key: ${key}`);
    }
  }

  public delete(key: string): void {
    this.storage.remove(key);
  }

  public clearAll(): void {
    this.storage.clearAll();
  }
}

export const storageService = new StorageService();
