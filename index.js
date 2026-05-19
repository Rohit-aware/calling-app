import 'reflect-metadata';
import { register } from '@videosdk.live/react-native-sdk';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';
import { registerFirebaseBackgroundHandler } from '@services/firebase/firebase.background';
import { registerNotifeeBackgroundHandler } from '@services/notification/notifee.background';

register();
registerFirebaseBackgroundHandler();
registerNotifeeBackgroundHandler();

AppRegistry.registerComponent(appName, () => App);
