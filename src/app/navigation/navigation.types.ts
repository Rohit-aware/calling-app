import type { NativeStackScreenProps } from '@react-navigation/native-stack';

export type RootStackParamList = {
  readonly Home: undefined;
  readonly IncomingCall: { readonly uuid: string };
  readonly ActiveCall: { readonly uuid: string };
};

export type HomeScreenProps = NativeStackScreenProps<RootStackParamList, 'Home'>;
export type IncomingCallScreenProps = NativeStackScreenProps<RootStackParamList, 'IncomingCall'>;
export type ActiveCallScreenProps = NativeStackScreenProps<RootStackParamList, 'ActiveCall'>;
