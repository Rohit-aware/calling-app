import React, { useEffect } from 'react';
import { RootNavigator } from '@app/navigation/RootNavigator';
import { RootErrorBoundary } from '@shared/components/RootErrorBoundary';
import { bootstrapApp } from '@app/bootstrap';
import { useCallKeepListeners } from '@hooks/useCallKeepListeners';
import { useForegroundNotifications } from '@hooks/useForegroundNotifications';
import { registerDependencies } from '@infrastructure/di/container';

// Register dependency injection containers statically at startup
try {
  registerDependencies();
} catch (error) {
  // Logger might not be registered yet, use console.error as fallback
  console.error('DI registration failed', error);
}


function AppInner(): React.JSX.Element {
  useCallKeepListeners();
  useForegroundNotifications();

  useEffect(() => {
    void bootstrapApp();
  }, []);

  return <RootNavigator />;
}

export default function App(): React.JSX.Element {
  return (
    <RootErrorBoundary>
      <AppInner />
    </RootErrorBoundary>
  );
}
