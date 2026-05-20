import React, { lazy, Suspense } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator, StyleSheet } from 'react-native';
import type { RootStackParamList } from './navigation.types';
import { navigationRef, consumePendingNavigation } from './navigation.ref';

const HomeScreen = lazy(() => import('@modules/home/screens/HomeScreen'));
const IncomingCallScreen = lazy(() => import('@modules/call/screens/IncomingCallScreen'));
const ActiveCallScreen = lazy(() => import('@modules/call/screens/ActiveCallScreen'));

const Stack = createNativeStackNavigator<RootStackParamList>();

function ScreenFallback(): React.JSX.Element {
  return (
    <View style={styles.fallback}>
      <ActivityIndicator size="large" />
    </View>
  );
}

export function RootNavigator(): React.JSX.Element {
  return (
    <NavigationContainer
      ref={navigationRef}
      onReady={() => {
        consumePendingNavigation();
      }}
    >
      <Suspense fallback={<ScreenFallback />}>
        <Stack.Navigator
          initialRouteName="Home"
          screenOptions={{ headerShown: false, animation: 'slide_from_right' }}
        >
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen name="IncomingCall" component={IncomingCallScreen} />
          <Stack.Screen name="ActiveCall" component={ActiveCallScreen} />
        </Stack.Navigator>
      </Suspense>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  fallback: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});

