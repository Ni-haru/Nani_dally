import type { SecureStorage } from './secureStorage';

/** Browser preview only. This is not secure, and phones never use it. */
export const secureStorage: SecureStorage = {
  get: async (key) => localStorage.getItem(key),
  set: async (key, value) => localStorage.setItem(key, value),
  remove: async (key) => localStorage.removeItem(key),
};
