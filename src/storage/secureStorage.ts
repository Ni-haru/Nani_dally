import { deleteItemAsync, getItemAsync, setItemAsync, WHEN_UNLOCKED_THIS_DEVICE_ONLY } from 'expo-secure-store';

export interface SecureStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

/** The phone's encrypted storage (Keychain on iPhone, Keystore on Android). */
export const secureStorage: SecureStorage = {
  get: (key) => getItemAsync(key),
  set: (key, value) =>
    setItemAsync(key, value, { keychainAccessible: WHEN_UNLOCKED_THIS_DEVICE_ONLY }),
  remove: (key) => deleteItemAsync(key),
};
