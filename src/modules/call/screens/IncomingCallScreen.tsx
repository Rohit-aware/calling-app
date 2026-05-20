import React, { memo, useCallback, useEffect, useRef } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Animated } from 'react-native';
import { useCallSessionStore, selectSession } from '@store/slices/call-session.store';
import { useCallSessionRestoration } from '@hooks/useCallSessionRestoration';
import { createLogger } from '@infrastructure/logging/logger';
import { callKeepService } from '@services/callkeep/callkeep.service';
import { signalingService } from '@services/firebase/signaling.service';
import type { IncomingCallScreenProps } from '@app/navigation/navigation.types';

const logger = createLogger('IncomingCallScreen');

function IncomingCallScreen({ navigation, route }: IncomingCallScreenProps): React.JSX.Element {
  const session = useCallSessionStore(selectSession);
  const { uuid } = route.params;
  const isLoading = useCallSessionRestoration(uuid);
  const pulseAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (isLoading || !session) return;

    const runPulse = () => {
      pulseAnim.setValue(0);
      Animated.timing(pulseAnim, {
        toValue: 1,
        duration: 2000,
        useNativeDriver: true,
      }).start(() => runPulse());
    };

    runPulse();

    return () => {
      pulseAnim.stopAnimation();
    };
  }, [pulseAnim, isLoading, session]);

  const handleAnswer = useCallback(async () => {
    logger.info('User tapped answer', { uuid });
    try {
      await signalingService.acceptCall(uuid);
      callKeepService.setCallActive(uuid);
      navigation.replace('ActiveCall', { uuid });
    } catch (error) {
      logger.error('Failed to answer call', error);
    }
  }, [uuid, navigation]);

  const handleDecline = useCallback(async () => {
    logger.info('User tapped decline/cancel', { uuid });
    try {
      await signalingService.rejectCall(uuid);
      callKeepService.endCall(uuid);
      useCallSessionStore.getState().clearSession();
      if (navigation.canGoBack()) {
        navigation.goBack();
      } else {
        navigation.replace('Home');
      }
    } catch (error) {
      logger.error('Failed to decline/cancel call', error);
    }
  }, [uuid, navigation]);

  if (isLoading || !session) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator size="large" color="#007aff" />
        <Text style={styles.loadingText}>Configuring call session...</Text>
      </View>
    );
  }

  const isOutbound = session.direction === 'outbound';

  const scaleOuter = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 2.4],
  });
  const opacityOuter = pulseAnim.interpolate({
    inputRange: [0, 0.4, 1],
    outputRange: [0.5, 0.2, 0],
  });

  const scaleInner = pulseAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.7],
  });
  const opacityInner = pulseAnim.interpolate({
    inputRange: [0, 0.4, 1],
    outputRange: [0.7, 0.35, 0],
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.callTypeLabel}>
          {session.callType.toUpperCase()} CALL
        </Text>
        <Text style={styles.statusLabel}>
          {isOutbound ? 'Calling...' : 'Incoming Call'}
        </Text>
      </View>

      <View style={styles.avatarContainer}>
        {!isOutbound && (
          <>
            <Animated.View
              style={[
                styles.pulseRing,
                {
                  transform: [{ scale: scaleOuter }],
                  opacity: opacityOuter,
                },
              ]}
            />
            <Animated.View
              style={[
                styles.pulseRing,
                {
                  transform: [{ scale: scaleInner }],
                  opacity: opacityInner,
                },
              ]}
            />
          </>
        )}
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {session.caller.name ? session.caller.name.charAt(0).toUpperCase() : '?'}
          </Text>
        </View>
      </View>

      <View style={styles.nameContainer}>
        <Text style={styles.peerName}>{session.caller.name}</Text>
      </View>

      <View style={styles.actions}>
        <View style={styles.buttonWrapper}>
          <TouchableOpacity style={[styles.btn, styles.declineBtn]} onPress={handleDecline}>
            <Text style={styles.btnIcon}>✕</Text>
          </TouchableOpacity>
          <Text style={styles.buttonLabel}>{isOutbound ? 'Cancel' : 'Decline'}</Text>
        </View>

        {!isOutbound && (
          <View style={styles.buttonWrapper}>
            <TouchableOpacity style={[styles.btn, styles.answerBtn]} onPress={handleAnswer}>
              <Text style={styles.btnIcon}>✓</Text>
            </TouchableOpacity>
            <Text style={styles.buttonLabel}>Answer</Text>
          </View>
        )}
      </View>
    </View>
  );
}

export default memo(IncomingCallScreen);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090b',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 80,
  },
  center: {
    justifyContent: 'center',
    paddingVertical: 0,
  },
  header: {
    alignItems: 'center',
    marginTop: 20,
  },
  callTypeLabel: {
    color: '#007aff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 2,
    marginBottom: 8,
  },
  statusLabel: {
    color: '#a1a1aa',
    fontSize: 16,
    fontWeight: '500',
  },
  avatarContainer: {
    position: 'relative',
    width: 140,
    height: 140,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 40,
  },
  pulseRing: {
    position: 'absolute',
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: '#007aff',
  },
  avatar: {
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: '#1c1c1e',
    borderWidth: 1,
    borderColor: '#27272a',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 5,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
  },
  avatarText: {
    color: '#fff',
    fontSize: 48,
    fontWeight: '300',
  },
  nameContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  peerName: {
    color: '#fff',
    fontSize: 32,
    fontWeight: '600',
    letterSpacing: -0.5,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 48,
    width: '100%',
  },
  buttonWrapper: {
    alignItems: 'center',
    gap: 12,
  },
  btn: {
    width: 76,
    height: 76,
    borderRadius: 38,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
  },
  declineBtn: {
    backgroundColor: '#ff453a',
  },
  answerBtn: {
    backgroundColor: '#30d158',
  },
  btnIcon: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '600',
  },
  buttonLabel: {
    color: '#71717a',
    fontSize: 13,
    fontWeight: '500',
  },
  loadingText: {
    color: '#a1a1aa',
    fontSize: 15,
    marginTop: 18,
    fontWeight: '500',
  },
});
