import { container } from '@infrastructure/di/container';
import { SERVICE_TOKENS } from '@infrastructure/di/tokens';
import { createLogger } from '@infrastructure/logging/logger';
import { useAppStore } from '@store/slices/app.store';
import type { IFirebaseService } from '@services/firebase/firebase.service';
import type { ICallKeepService } from '@services/callkeep/callkeep.service';
import type { INotificationService } from '@services/notification/notification.service';

const logger = createLogger('Bootstrap');

async function initializeServices(): Promise<void> {
  const firebase = container.resolve<IFirebaseService>(SERVICE_TOKENS.FirebaseService);
  const callKeep = container.resolve<ICallKeepService>(SERVICE_TOKENS.CallKeepService);
  const notifications = container.resolve<INotificationService>(
    SERVICE_TOKENS.NotificationService,
  );

  await notifications.initialize();
  await firebase.initialize();
  await callKeep.initialize();

  const token = await firebase.getFCMToken();
  useAppStore.getState().setFcmToken(token);

  logger.info('All services initialized', { fcmToken: token.slice(0, 10) + '...' });
}

export async function bootstrapApp(): Promise<void> {
  const { setBootstrapStatus, setBootstrapError } = useAppStore.getState();

  setBootstrapStatus('bootstrapping');
  logger.info('App bootstrap started');

  try {
    await initializeServices();
    setBootstrapStatus('ready');
    logger.info('App bootstrap complete');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown bootstrap error';
    logger.error('App bootstrap failed', error);
    setBootstrapError(message);
  }
}
