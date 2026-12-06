import { NativeModule, requireOptionalNativeModule } from 'expo';

import { KakeboShareModuleEvents, SharedFile } from './KakeboShare.types';

declare class KakeboShareModule extends NativeModule<KakeboShareModuleEvents> {
  takeSharedFile(): SharedFile | null;
}

// Opcional: a Expo Go o a la web el mòdul natiu no hi és.
export default requireOptionalNativeModule<KakeboShareModule>('KakeboShare');
