import {
  authenticateAsync,
  getEnrolledLevelAsync,
  hasHardwareAsync,
  isEnrolledAsync,
  SecurityLevel,
} from 'expo-local-authentication';

/** Whether a fingerprint or face is set up on this phone. */
export const canUseBiometrics = async (): Promise<boolean> =>
  (await hasHardwareAsync()) && (await isEnrolledAsync());

export const askBiometrics = async (message: string, cancelLabel: string): Promise<boolean> =>
  (
    await authenticateAsync({
      promptMessage: message,
      cancelLabel,
      // The app's own PIN pad is behind this prompt, so the phone's code is not offered.
      disableDeviceFallback: true,
    })
  ).success;

/** Whether the phone itself is protected by a code, fingerprint or face. */
export const phoneHasLock = async (): Promise<boolean> =>
  (await getEnrolledLevelAsync()) !== SecurityLevel.NONE;

/** Asks for the phone's own lock, whichever kind it is. */
export const askPhoneLock = async (message: string): Promise<boolean> =>
  (await authenticateAsync({ promptMessage: message, disableDeviceFallback: false })).success;
