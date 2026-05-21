import { getApp } from '@react-native-firebase/app';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  onSnapshot,
  serverTimestamp,
  writeBatch,
  query,
  where,
} from '@react-native-firebase/firestore';
import { Platform } from 'react-native';
import { createLogger } from '@infrastructure/logging/logger';
import { videoSdkAdapter, getVideoSdkToken } from '@services/videosdk/videosdk.adapter';
import { backendService } from '@services/backend/backend.service';

export interface ISignalingService {
  registerUser(userId: string, name: string, fcmToken: string): Promise<void>;
  getUsers(): Promise<Array<{ id: string; name: string; fcmToken: string; platform: string }>>;
  initiateCall(
    callerId: string,
    callerName: string,
    receiverId: string,
    callType: 'audio' | 'video',
  ): Promise<{ callId: string; meetingId: string }>;
  acceptCall(callId: string): Promise<void>;
  rejectCall(callId: string): Promise<void>;
  endCall(callId: string): Promise<void>;
  getUser(userId: string): Promise<{ id: string; name: string; fcmToken: string; platform: string } | null>;
  deleteAllUsers(): Promise<void>;
  subscribeToCall(
    callId: string,
    onUpdate: (status: string, meetingId: string) => void,
  ): () => void;
  getCall(callId: string): Promise<any>;
  subscribeToIncomingCalls(
    receiverId: string,
    onCall: (callData: {
      uuid: string;
      meetingId: string;
      callType: 'audio' | 'video';
      callerId: string;
      callerName: string;
      token: string;
    }) => void,
  ): () => void;
}

const logger = createLogger('SignalingService');

const withTimeout = <T>(
  promise: Promise<T>,
  timeoutMs: number,
  errorMessage: string,
): Promise<T> => {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(errorMessage));
    }, timeoutMs);

    promise
      .then(res => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch(err => {
        clearTimeout(timer);
        reject(err);
      });
  });
};

export class SignalingService implements ISignalingService {
  private readonly db = getFirestore(getApp());

  public async registerUser(userId: string, name: string, fcmToken: string): Promise<void> {
    try {
      const userRef = doc(this.db, 'users', userId);
      await withTimeout(
        setDoc(
          userRef,
          {
            name,
            fcmToken,
            platform: Platform.OS,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        ),
        5000,
        'Firestore write timeout. Please verify that Cloud Firestore is enabled in your Firebase Console.',
      );
      logger.info('Registered user in Firestore', { userId, name });
    } catch (error) {
      logger.error('Failed to register user in Firestore', error);
      throw error;
    }
  }

  public async getUser(userId: string): Promise<{ id: string; name: string; fcmToken: string; platform: string } | null> {
    try {
      const userRef = doc(this.db, 'users', userId);
      const snap = await getDoc(userRef);
      if (snap.exists()) {
        const data = snap.data();
        return {
          id: snap.id,
          name: data['name'] || '',
          fcmToken: data['fcmToken'] || '',
          platform: data['platform'] || '',
        };
      }
      return null;
    } catch (error) {
      logger.error('Failed to get user from Firestore', error);
      return null;
    }
  }

  public async deleteAllUsers(): Promise<void> {
    try {
      const snap = await getDocs(collection(this.db, 'users'));
      const batch = writeBatch(this.db);
      snap.forEach(docSnap => {
        batch.delete(docSnap.ref);
      });
      await batch.commit();
      logger.info('Deleted all users from Firestore');
    } catch (error) {
      logger.error('Failed to delete all users from Firestore', error);
      throw error;
    }
  }

  public async getUsers(): Promise<
    Array<{ id: string; name: string; fcmToken: string; platform: string }>
  > {
    try {
      const usersColl = collection(this.db, 'users');
      const snap = await withTimeout(
        getDocs(usersColl),
        5000,
        'Firestore read timeout. Please verify that Cloud Firestore is enabled in your Firebase Console.',
      );
      const users: any[] = [];
      snap.forEach(docSnap => {
        const data = docSnap.data();
        users.push({
          id: docSnap.id,
          name: data['name'] || '',
          fcmToken: data['fcmToken'] || '',
          platform: data['platform'] || '',
        });
      });
      return users;
    } catch (error) {
      logger.error('Failed to get users from Firestore', error);
      throw error;
    }
  }

  public async initiateCall(
    callerId: string,
    callerName: string,
    receiverId: string,
    callType: 'audio' | 'video',
  ): Promise<{ callId: string; meetingId: string }> {
    try {
      const token = getVideoSdkToken();
      const meetingId = await videoSdkAdapter.createRoom(token);

      const callColl = collection(this.db, 'calls');
      const callDoc = doc(callColl);
      const callId = callDoc.id;

      await withTimeout(
        setDoc(callDoc, {
          callerId,
          callerName,
          receiverId,
          meetingId,
          status: 'ringing',
          callType,
          token,
          createdAt: serverTimestamp(),
        }),
        5000,
        'Firestore write timeout. Please verify that Cloud Firestore is enabled in your Firebase Console.',
      );

      logger.info('Initiated call in Firestore', { callId, meetingId });

      // Fire-and-forget backend FCM notification (never blocks Firestore flow)
      void backendService.notifyInitiateCall({
        callId,
        callerId,
        callerName,
        receiverId,
        meetingId,
        callType,
      });

      return { callId, meetingId };
    } catch (error) {
      logger.error('Failed to initiate call', error);
      throw error;
    }
  }

  public async acceptCall(callId: string): Promise<void> {
    try {
      const callRef = doc(this.db, 'calls', callId);
      await updateDoc(callRef, {
        status: 'connecting',
      });
      logger.info('Call accepted in Firestore', { callId });

      const participants = await this.getCallParticipants(callId);
      if (participants) {
        void backendService.notifyAcceptCall({
          callId,
          callerId: participants.callerId,
          receiverId: participants.receiverId,
        });
      }
    } catch (error) {
      logger.error('Failed to accept call', error);
    }
  }

  public async rejectCall(callId: string): Promise<void> {
    try {
      const callRef = doc(this.db, 'calls', callId);
      await updateDoc(callRef, {
        status: 'ended',
      });
      logger.info('Call rejected in Firestore', { callId });

      const participants = await this.getCallParticipants(callId);
      if (participants) {
        void backendService.notifyRejectCall({
          callId,
          callerId: participants.callerId,
          receiverId: participants.receiverId,
        });
      }
    } catch (error) {
      logger.error('Failed to reject call', error);
    }
  }

  public async endCall(callId: string): Promise<void> {
    try {
      const callRef = doc(this.db, 'calls', callId);
      await updateDoc(callRef, {
        status: 'ended',
      });
      logger.info('Call ended in Firestore', { callId });

      const participants = await this.getCallParticipants(callId);
      if (participants) {
        void backendService.notifyEndCall({
          callId,
          callerId: participants.callerId,
          receiverId: participants.receiverId,
        });
      }
    } catch (error) {
      logger.error('Failed to end call', error);
    }
  }

  private async getCallParticipants(callId: string): Promise<{
    readonly callerId: string;
    readonly receiverId: string;
  } | null> {
    try {
      const callRef = doc(this.db, 'calls', callId);
      const snap = await getDoc(callRef);
      if (!snap.exists()) {
        logger.warn('Call document not found for participant lookup', { callId });
        return null;
      }
      const data = snap.data();
      const callerId = data?.['callerId'];
      const receiverId = data?.['receiverId'];
      if (typeof callerId !== 'string' || typeof receiverId !== 'string') {
        logger.warn('Call document missing callerId or receiverId', { callId });
        return null;
      }
      return { callerId, receiverId };
    } catch (error) {
      logger.error('Failed to read call participants', error, { callId });
      return null;
    }
  }

  public subscribeToCall(
    callId: string,
    onUpdate: (status: string, meetingId: string) => void,
  ): () => void {
    const callRef = doc(this.db, 'calls', callId);
    return onSnapshot(
      callRef,
      docSnap => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data) {
            onUpdate(data['status'] || 'ringing', data['meetingId'] || '');
          }
        }
      },
      err => {
        logger.error('Error in call snapshot subscriber', err);
      },
    );
  }

  public async getCall(callId: string): Promise<any> {
    try {
      const callRef = doc(this.db, 'calls', callId);
      const docSnap = await getDoc(callRef);
      if (docSnap.exists()) {
        const data = docSnap.data();
        return {
          id: docSnap.id,
          ...data,
        };
      }
      return null;
    } catch (error) {
      logger.error('Failed to get call from Firestore', error);
      return null;
    }
  }

  public subscribeToIncomingCalls(
    receiverId: string,
    onCall: (callData: {
      uuid: string;
      meetingId: string;
      callType: 'audio' | 'video';
      callerId: string;
      callerName: string;
      token: string;
    }) => void,
  ): () => void {
    logger.info('Subscribing to incoming calls in Firestore', { receiverId });
    const callsColl = collection(this.db, 'calls');
    const q = query(
      callsColl,
      where('receiverId', '==', receiverId),
      where('status', '==', 'ringing'),
    );

    return onSnapshot(
      q,
      snapshot => {
        snapshot.docChanges().forEach(change => {
          if (change.type === 'added') {
            const data = change.doc.data();
            if (data) {
              logger.info('Detected incoming call document in Firestore', {
                callId: change.doc.id,
                callerName: data['callerName'],
              });
              onCall({
                uuid: change.doc.id,
                meetingId: data['meetingId'] || '',
                callType: data['callType'] || 'video',
                callerId: data['callerId'] || '',
                callerName: data['callerName'] || '',
                token: data['token'] || '',
              });
            }
          }
        });
      },
      err => {
        logger.error('Error in incoming calls snapshot subscriber', err);
      },
    );
  }
}

export const signalingService = new SignalingService();
