import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from './navigation.types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function navigateTo<K extends keyof RootStackParamList>(
  screen: K,
  params: RootStackParamList[K],
): void {
  if (navigationRef.isReady()) {
    (navigationRef.navigate as any)(screen, params);
  }
}
