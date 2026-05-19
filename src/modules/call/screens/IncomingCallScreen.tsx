import React, { memo, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { container } from '@infrastructure/di/container';
import { SERVICE_TOKENS } from '@infrastructure/di/tokens';
import { useCallSessionStore, selectSession } from '@store/slices/call-session.store';
import { createLogger } from '@infrastructure/logging/logger';
import type { IncomingCallScreenProps } from '@app/navigation/navigation.types';
import type { ICallKeepService } from '@services/callkeep/callkeep.service';

const logger = createLogger('IncomingCallScreen');

function IncomingCallScreen({ navigation, route }: IncomingCallScreenProps): React.JSX.Element {
  const session = useCallSessionStore(selectSession);
  const { uuid } = route.params;

  const handleAnswer = useCallback(() => {
    logger.info('User tapped answer', { uuid });
    const callKeep = container.resolve<ICallKeepService>(SERVICE_TOKENS.CallKeepService);
    callKeep.setCallActive(uuid);
    navigation.replace('ActiveCall', { uuid });
  }, [uuid, navigation]);

  const handleDecline = useCallback(() => {
    logger.info('User tapped decline', { uuid });
    const callKeep = container.resolve<ICallKeepService>(SERVICE_TOKENS.CallKeepService);
    callKeep.endCall(uuid);
    useCallSessionStore.getState().clearSession();
    navigation.goBack();
  }, [uuid, navigation]);

  if (!session) return <View style={styles.container} />;

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Incoming {session.callType} call</Text>
      <Text style={styles.name}>{session.caller.name}</Text>
      <View style={styles.actions}>
        <TouchableOpacity style={[styles.btn, styles.decline]} onPress={handleDecline}>
          <Text style={styles.btnText}>Decline</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.btn, styles.answer]} onPress={handleAnswer}>
          <Text style={styles.btnText}>Answer</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default memo(IncomingCallScreen);

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#1a1a2e' },
  label: { color: '#aaa', fontSize: 14, marginBottom: 8 },
  name: { color: '#fff', fontSize: 28, fontWeight: '700', marginBottom: 48 },
  actions: { flexDirection: 'row', gap: 32 },
  btn: { width: 80, height: 80, borderRadius: 40, justifyContent: 'center', alignItems: 'center' },
  decline: { backgroundColor: '#e63946' },
  answer: { backgroundColor: '#2dc653' },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 13 },
});
