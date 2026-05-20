import { createNavigationContainerRef } from '@react-navigation/native';
import type { RootStackParamList } from './navigation.types';

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

const pendingNavigations: Array<{ screen: any; params: any }> = [];

export function navigateTo<K extends keyof RootStackParamList>(
  screen: K,
  params: RootStackParamList[K],
): void {
  if (navigationRef.isReady()) {
    (navigationRef.navigate as any)(screen, params);
  } else {
    pendingNavigations.push({ screen, params });
  }
}

export function consumePendingNavigation(): void {
  if (navigationRef.isReady() && pendingNavigations.length > 0) {
    while (pendingNavigations.length > 0) {
      const nav = pendingNavigations.shift();
      if (nav) {
        (navigationRef.navigate as any)(nav.screen, nav.params);
      }
    }
  }
}
