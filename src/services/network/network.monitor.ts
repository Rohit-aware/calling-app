import { injectable } from 'tsyringe';
import NetInfo, { type NetInfoState } from '@react-native-community/netinfo';
import { createLogger } from '@infrastructure/logging/logger';

export interface INetworkMonitor {
  isConnected(): boolean;
  subscribe(listener: (isConnected: boolean) => void): () => void;
}

const logger = createLogger('NetworkMonitor');

@injectable()
export class NetworkMonitor implements INetworkMonitor {
  private connected = true;

  public constructor() {
    void NetInfo.fetch().then(state => {
      this.connected = this.resolveConnected(state);
    });

    NetInfo.addEventListener(state => {
      const prev = this.connected;
      this.connected = this.resolveConnected(state);
      if (prev !== this.connected) {
        logger.info('Network state changed', { connected: this.connected });
      }
    });
  }

  private resolveConnected(state: NetInfoState): boolean {
    return state.isConnected === true && state.isInternetReachable !== false;
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public subscribe(listener: (isConnected: boolean) => void): () => void {
    return NetInfo.addEventListener(state => {
      listener(this.resolveConnected(state));
    });
  }
}
