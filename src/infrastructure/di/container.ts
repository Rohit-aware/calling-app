import 'reflect-metadata';
import { container } from 'tsyringe';
import { SERVICE_TOKENS } from './tokens';
import { createLogger } from '@infrastructure/logging/logger';
import { getAppConfig } from '@infrastructure/config/app.config';
import { StorageService } from '@services/storage/storage.service';
import { HttpClient } from '@services/network/http.client';
import { FirebaseService } from '@services/firebase/firebase.service';
import { NotificationService } from '@services/notification/notification.service';
import { CallKeepService } from '@services/callkeep/callkeep.service';
import { VideoSdkAdapter } from '@services/videosdk/videosdk.adapter';
import { CallStateMachine } from '@services/callkeep/call.state-machine';
import { NetworkMonitor } from '@services/network/network.monitor';

export function registerDependencies(): void {
  container.registerInstance(SERVICE_TOKENS.Logger, createLogger('App'));
  container.registerInstance(SERVICE_TOKENS.AppConfig, getAppConfig());
  container.registerSingleton(SERVICE_TOKENS.StorageService, StorageService);
  container.registerSingleton(SERVICE_TOKENS.HttpClient, HttpClient);
  container.registerSingleton(SERVICE_TOKENS.NetworkMonitor, NetworkMonitor);
  container.registerSingleton(SERVICE_TOKENS.FirebaseService, FirebaseService);
  container.registerSingleton(SERVICE_TOKENS.NotificationService, NotificationService);
  container.registerSingleton(SERVICE_TOKENS.CallKeepService, CallKeepService);
  container.registerSingleton(SERVICE_TOKENS.VideoSdkAdapter, VideoSdkAdapter);
  container.registerSingleton(SERVICE_TOKENS.CallStateMachine, CallStateMachine);
}

export { container };
