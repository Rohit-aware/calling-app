import React, { useEffect } from 'react';
import { RootNavigator } from '@app/navigation/RootNavigator';
import { RootErrorBoundary } from '@shared/components/RootErrorBoundary';
import { bootstrapApp } from '@app/bootstrap';
import { useCallKeepListeners } from '@hooks/useCallKeepListeners';
import { useForegroundNotifications } from '@hooks/useForegroundNotifications';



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
