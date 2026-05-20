import type {TurboModule} from 'react-native';
import {TurboModuleRegistry} from 'react-native';

export interface Spec extends TurboModule {
  getUniqueId(): Promise<string>;
}

export default TurboModuleRegistry.getEnforcing<Spec>('NativeDevice');
