/** The browser preview has no fingerprint reader and no phone lock. */
export const canUseBiometrics = async () => false;
export const askBiometrics = async (_message: string, _cancelLabel: string) => false;
export const phoneHasLock = async () => false;
export const askPhoneLock = async (_message: string) => false;
