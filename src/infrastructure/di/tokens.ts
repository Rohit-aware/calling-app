export const SERVICE_TOKENS = {
  Logger: Symbol('Logger'),
  AppConfig: Symbol('AppConfig'),
  StorageService: Symbol('StorageService'),
  HttpClient: Symbol('HttpClient'),
  FirebaseService: Symbol('FirebaseService'),
  NotificationService: Symbol('NotificationService'),
  CallKeepService: Symbol('CallKeepService'),
  VideoSdkAdapter: Symbol('VideoSdkAdapter'),
  CallStateMachine: Symbol('CallStateMachine'),
  NetworkMonitor: Symbol('NetworkMonitor'),
} as const;
