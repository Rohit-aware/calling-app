import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { useAppStore, selectBootstrapStatus, selectFcmToken } from '@store/slices/app.store';
import { createLogger } from '@infrastructure/logging/logger';

const logger = createLogger('HomeScreen');
function HomeScreen(): React.JSX.Element {
  const bootstrapStatus = useAppStore(selectBootstrapStatus);
  const fcmToken = useAppStore(selectFcmToken);
  logger.info('fcm token', { fcmToken });
  useEffect(() => {
    logger.info('Home screen loaded');
  }, []);

  if (bootstrapStatus === 'idle' || bootstrapStatus === 'bootstrapping') {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Starting up...</Text>
      </View>
    );
  }

  if (bootstrapStatus === 'error') {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Failed to initialise</Text>
        <Text style={styles.errorSub}>Check your .env and network connection</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>VideoCall</Text>
      <Text style={styles.ready}>Ready to receive calls</Text>
      {fcmToken ? (
        <Text style={styles.token} numberOfLines={1} selectable>
          {fcmToken}
        </Text>
      ) : null}
    </View>
  );
}

export default HomeScreen;

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff', gap: 12 },
  title: { fontSize: 32, fontWeight: '700', marginBottom: 8, color: 'black' },
  ready: { fontSize: 15, color: '#2dc653', fontWeight: '600' },
  loadingText: { fontSize: 14, color: '#666' },
  errorText: { fontSize: 18, fontWeight: '700', color: '#e63946' },
  errorSub: { fontSize: 13, color: '#888', textAlign: 'center', paddingHorizontal: 32 },
  token: { fontSize: 11, color: '#aaa', maxWidth: 280, marginTop: 16 },
});
