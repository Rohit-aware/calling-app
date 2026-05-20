import React, { memo, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { MeetingProvider, useMeeting, useParticipant, RTCView, MediaStream } from '@videosdk.live/react-native-sdk';
import { useCallSessionStore, selectSession, selectMedia } from '@store/slices/call-session.store';
import { useCallSessionRestoration } from '@hooks/useCallSessionRestoration';
import { createLogger } from '@infrastructure/logging/logger';
import { callKeepService } from '@services/callkeep/callkeep.service';
import { signalingService } from '@services/firebase/signaling.service';
import { videoSdkAdapter } from '@services/videosdk/videosdk.adapter';
import type { ActiveCallScreenProps } from '@app/navigation/navigation.types';

const logger = createLogger('ActiveCallScreen');

function ParticipantView({ participantId, isLocal, isVideoCall }: { participantId: string; isLocal: boolean; isVideoCall: boolean }): React.JSX.Element {
  const { webcamStream, webcamOn, displayName } = useParticipant(participantId);
  const showVideo = isVideoCall && webcamOn && webcamStream;

  return (
    <View style={isLocal ? styles.localVideoContainer : styles.remoteVideoContainer}>
      {showVideo ? (
        <RTCView
          streamURL={new MediaStream([webcamStream.track as any]).toURL()}
          objectFit="cover"
          style={styles.rtcView}
        />
      ) : (
        <View style={isLocal ? styles.localAvatarPlaceholder : styles.remoteAvatarPlaceholder}>
          <View style={isLocal ? styles.localAvatarInner : styles.remoteAvatarInner}>
            <Text style={isLocal ? styles.localAvatarText : styles.remoteAvatarText}>
              {displayName ? displayName.charAt(0).toUpperCase() : '?'}
            </Text>
          </View>
        </View>
      )}
      <View style={styles.participantLabel}>
        <Text style={styles.participantName}>
          {displayName || (isLocal ? 'You' : 'Participant')}
        </Text>
      </View>
    </View>
  );
}

function CallControls({ uuid, onLeave }: { uuid: string; onLeave: () => void }): React.JSX.Element {
  const { leave, toggleMic, toggleWebcam } = useMeeting();
  const media = useCallSessionStore(selectMedia);
  const { updateMedia } = useCallSessionStore();

  const handleLeave = useCallback(async () => {
    leave();
    try {
      await signalingService.endCall(uuid);
    } catch (err) {
      logger.error('Failed to end call in signaling', err);
    }
    callKeepService.endCall(uuid);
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
      <TouchableOpacity
        style={[styles.controlBtn, !media.isMicOn && styles.controlBtnActive]}
        onPress={handleMicToggle}
      >
        <Text style={[styles.controlText, !media.isMicOn && styles.controlTextActive]}>
          {media.isMicOn ? 'Mute' : 'Unmute'}
        </Text>
      </TouchableOpacity>
      <TouchableOpacity style={[styles.controlBtn, styles.endBtn]} onPress={handleLeave}>
        <Text style={styles.controlText}>End</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.controlBtn, !media.isCameraOn && styles.controlBtnActive]}
        onPress={handleCamToggle}
      >
        <Text style={[styles.controlText, !media.isCameraOn && styles.controlTextActive]}>
          {media.isCameraOn ? 'Cam Off' : 'Cam On'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function CallContent({
  uuid,
  onLeave,
  callerName,
  isVideoCall,
}: {
  uuid: string;
  onLeave: () => void;
  callerName: string;
  isVideoCall: boolean;
}): React.JSX.Element {
  const { participants, localParticipant, leave } = useMeeting({
    onMeetingJoined: () => {
      logger.info('Joined VideoSDK meeting');
    },
    onMeetingLeft: () => {
      logger.info('Left VideoSDK meeting');
    },
    onError: (error) => {
      logger.error('VideoSDK error', error);
    },
  });

  React.useEffect(() => {
    return () => {
      logger.info('CallContent unmounted, calling leave() to clean up WebRTC connections');
      leave();
    };
  }, [leave]);

  const participantIds = Array.from(participants.keys());
  const remoteParticipantId = participantIds.find(id => id !== localParticipant?.id);

  return (
    <View style={styles.callContainer}>
      {remoteParticipantId ? (
        <ParticipantView
          participantId={remoteParticipantId}
          isLocal={false}
          isVideoCall={isVideoCall}
        />
      ) : (
        <View style={styles.waitingContainer}>
          <ActivityIndicator size="large" color="#007aff" />
          <Text style={styles.waitingText}>Connecting to {callerName}...</Text>
        </View>
      )}

      {localParticipant && (
        <ParticipantView
          participantId={localParticipant.id}
          isLocal={true}
          isVideoCall={isVideoCall}
        />
      )}

      <CallControls uuid={uuid} onLeave={onLeave} />
    </View>
  );
}

function ActiveCallScreen({ navigation, route }: ActiveCallScreenProps): React.JSX.Element {
  const session = useCallSessionStore(selectSession);
  const { uuid } = route.params;
  const isLoading = useCallSessionRestoration(uuid);

  const handleLeave = useCallback(() => {
    useCallSessionStore.getState().clearSession();
    navigation.navigate('Home');
  }, [navigation]);

  if (isLoading || !session) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#007aff" />
        <Text style={styles.loadingText}>Connecting to call...</Text>
      </View>
    );
  }

  const config = videoSdkAdapter.getMeetingConfig(session.meetingId, session.token, session.caller.name);

  return (
    <MeetingProvider config={config} token={config.token} joinWithoutUserInteraction>
      <View style={styles.container}>
        <CallContent
          uuid={uuid}
          onLeave={handleLeave}
          callerName={session.caller.name}
          isVideoCall={session.callType === 'video'}
        />
      </View>
    </MeetingProvider>
  );
}

export default memo(ActiveCallScreen);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#09090b',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#09090b',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  loadingText: {
    color: '#a1a1aa',
    fontSize: 16,
    fontWeight: '500',
  },
  callContainer: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#09090b',
  },
  remoteVideoContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#09090b',
    justifyContent: 'center',
    alignItems: 'center',
  },
  localVideoContainer: {
    position: 'absolute',
    top: 60,
    right: 20,
    width: 100,
    height: 150,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#1c1c1e',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.15)',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    zIndex: 10,
  },
  rtcView: {
    width: '100%',
    height: '100%',
  },
  remoteAvatarPlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#1c1c1e',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#27272a',
  },
  remoteAvatarInner: {
    width: 108,
    height: 108,
    borderRadius: 54,
    backgroundColor: '#27272a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  remoteAvatarText: {
    color: '#fff',
    fontSize: 42,
    fontWeight: '300',
  },
  localAvatarPlaceholder: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: '#1c1c1e',
    justifyContent: 'center',
    alignItems: 'center',
  },
  localAvatarInner: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#27272a',
    justifyContent: 'center',
    alignItems: 'center',
  },
  localAvatarText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '400',
  },
  participantLabel: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    backgroundColor: 'rgba(9,9,11,0.65)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  participantName: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  waitingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#09090b',
    gap: 16,
  },
  waitingText: {
    color: '#a1a1aa',
    fontSize: 15,
    fontWeight: '500',
  },
  controls: {
    position: 'absolute',
    bottom: 50,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 20,
    paddingHorizontal: 24,
    zIndex: 20,
  },
  controlBtn: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(39,39,42,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  controlBtnActive: {
    backgroundColor: '#fff',
  },
  endBtn: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: '#ff453a',
    borderColor: '#ff453a',
  },
  controlText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
  },
  controlTextActive: {
    color: '#09090b',
  },
});
