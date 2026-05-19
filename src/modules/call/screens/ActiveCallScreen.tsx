import React, { memo, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { MeetingProvider, useMeeting } from '@videosdk.live/react-native-sdk';
import { useCallSessionStore, selectSession, selectMedia } from '@store/slices/call-session.store';
import { container } from '@infrastructure/di/container';
import { SERVICE_TOKENS } from '@infrastructure/di/tokens';
import type { ActiveCallScreenProps } from '@app/navigation/navigation.types';
import type { ICallKeepService } from '@services/callkeep/callkeep.service';
import type { IVideoSdkAdapter } from '@services/videosdk/videosdk.adapter';

function CallControls({ uuid, onLeave }: { uuid: string; onLeave: () => void }): React.JSX.Element {
  const { leave, toggleMic, toggleWebcam } = useMeeting();
  const media = useCallSessionStore(selectMedia);
  const { updateMedia } = useCallSessionStore();

  const handleLeave = useCallback(() => {
    leave();
    const callKeep = container.resolve<ICallKeepService>(SERVICE_TOKENS.CallKeepService);
    callKeep.endCall(uuid);
    onLeave();
  }, [leave, uuid, onLeave]);

  const handleMicToggle = useCallback(() => {
    toggleMic();
    updateMedia({ isMicOn: !media.isMicOn });
  }, [toggleMic, updateMedia, media.isMicOn]);

  const handleCamToggle = useCallback(() => {
    toggleWebcam();
    updateMedia({ isCameraOn: !media.isCameraOn });
  }, [toggleWebcam, updateMedia, media.isCameraOn]);

  return (
    <View style={styles.controls}>
      <TouchableOpacity style={styles.controlBtn} onPress={handleMicToggle}>
        <Text style={styles.controlText}>{media.isMicOn ? 'Mute' : 'Unmute'}</Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.controlBtn, styles.endBtn]} onPress={handleLeave}>
        <Text style={styles.controlText}>End</Text>
      </TouchableOpacity>
      <TouchableOpacity style={styles.controlBtn} onPress={handleCamToggle}>
        <Text style={styles.controlText}>{media.isCameraOn ? 'Cam Off' : 'Cam On'}</Text>
      </TouchableOpacity>
    </View>
  );
}

function ActiveCallScreen({ navigation, route }: ActiveCallScreenProps): React.JSX.Element {
  const session = useCallSessionStore(selectSession);
  const { uuid } = route.params;

  const handleLeave = useCallback(() => {
    useCallSessionStore.getState().clearSession();
    navigation.navigate('Home');
  }, [navigation]);

  if (!session) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>Session not found</Text>
      </View>
    );
  }

  const adapter = container.resolve<IVideoSdkAdapter>(SERVICE_TOKENS.VideoSdkAdapter);
  const config = adapter.getMeetingConfig(session.meetingId, session.token, session.caller.name);

  return (
    <MeetingProvider
      config={config}
      token={config.token}
      joinWithoutUserInteraction
    >
      <View style={styles.container}>
        <Text style={styles.callerName}>{session.caller.name}</Text>
        <Text style={styles.statusText}>{session.status}</Text>
        <CallControls uuid={uuid} onLeave={handleLeave} />
      </View>
    </MeetingProvider>
  );
}

export default memo(ActiveCallScreen);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0d0d0d', justifyContent: 'space-between', paddingVertical: 60 },
  callerName: { color: '#fff', fontSize: 24, fontWeight: '700', textAlign: 'center' },
  statusText: { color: '#aaa', fontSize: 14, textAlign: 'center' },
  controls: { flexDirection: 'row', justifyContent: 'center', gap: 24, paddingHorizontal: 32 },
  controlBtn: { flex: 1, backgroundColor: '#333', paddingVertical: 14, borderRadius: 12, alignItems: 'center' },
  endBtn: { backgroundColor: '#e63946' },
  controlText: { color: '#fff', fontWeight: '600' },
  errorText: { color: '#fff', textAlign: 'center' },
});
