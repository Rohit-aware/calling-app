import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { createLogger } from '@infrastructure/logging/logger';

interface ErrorBoundaryState {
  readonly hasError: boolean;
  readonly errorMessage: string;
}

interface ErrorBoundaryProps {
  readonly children: React.ReactNode;
}

const logger = createLogger('ErrorBoundary');

export class RootErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
    this.handleRetry = this.handleRetry.bind(this);
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message };
  }

  public componentDidCatch(error: Error, info: React.ErrorInfo): void {
    logger.error('Uncaught error in component tree', error, {
      componentStack: info.componentStack ?? '',
    });
  }

  private handleRetry(): void {
    this.setState({ hasError: false, errorMessage: '' });
  }

  public render(): React.ReactNode {
    if (!this.state.hasError) return this.props.children;

    return (
      <View style={styles.container}>
        <Text style={styles.title}>Something went wrong</Text>
        <Text style={styles.message}>{this.state.errorMessage}</Text>
        <TouchableOpacity style={styles.button} onPress={this.handleRetry}>
          <Text style={styles.buttonText}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  title: { fontSize: 20, fontWeight: '700', marginBottom: 12 },
  message: { fontSize: 14, color: '#666', textAlign: 'center', marginBottom: 24 },
  button: { backgroundColor: '#007AFF', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 8 },
  buttonText: { color: '#fff', fontWeight: '600' },
});
