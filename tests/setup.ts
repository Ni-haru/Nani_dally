import { randomUUID } from 'node:crypto';

/** Phone features that do not exist on a computer. */
jest.mock('expo-crypto', () => ({
  randomUUID: () => mockUUID(),
  digestStringAsync: jest.fn(),
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
}));
jest.mock('expo-sqlite', () => ({ openDatabaseAsync: jest.fn() }));
jest.mock('@/storage/files', () => ({ fileStorage: {} }));
jest.mock('@/storage/secureStorage', () => ({ secureStorage: {} }));

const mockUUID = randomUUID;
