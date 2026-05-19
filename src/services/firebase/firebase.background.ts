import { getMessaging, setBackgroundMessageHandler } from '@react-native-firebase/messaging';
import { parseNotificationData } from '@typings/schemas';
import { createLogger } from '@infrastructure/logging/logger';
import { handleIncomingCallFromBackground } from '@services/callkeep/background.handler';

const logger = createLogger('FirebaseBackground');

export function registerFirebaseBackgroundHandler(): void {
  const messaging = getMessaging();
  setBackgroundMessageHandler(messaging, async remoteMessage => {
    logger.info('Background message received', { messageId: remoteMessage.messageId });

    const raw = remoteMessage.data
      ? Object.fromEntries(Object.entries(remoteMessage.data).map(([k, v]) => [k, String(v)]))
      : {};

    const data = parseNotificationData(raw);
    if (!data) {
      logger.warn('Invalid background message payload');
      return;
    }

    if (data.type === 'incoming_call') {
      await handleIncomingCallFromBackground(data);
    }
  });
}
