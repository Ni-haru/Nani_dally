import type { SecureStorage } from '@/storage/secureStorage';

const KEY = 'nina_dally.lock';
const ITERATIONS = 1000;
const FREE_ATTEMPTS = 5;
const WAIT_MS = 30_000;

export const PIN_LENGTH = 4;

interface LockRecord {
  installId: string;
  salt: string;
  /** A one-way result computed from the PIN. The PIN itself is never stored. */
  verifier: string;
  biometrics: boolean;
  failures: number;
  waitUntil: number;
}

export type UnlockResult = { ok: true } | { ok: false; waitMs: number };

export function createLockService(
  storage: SecureStorage,
  crypto: { sha256: (text: string) => Promise<string>; randomSalt: () => string },
  installId: string,
) {
  const derive = async (pin: string, salt: string) => {
    let value = `${salt}:${pin}`;
    for (let round = 0; round < ITERATIONS; round += 1) value = await crypto.sha256(salt + value);
    return value;
  };

  const read = async (): Promise<LockRecord | null> => {
    const text = await storage.get(KEY);
    if (!text) return null;
    const record = JSON.parse(text) as LockRecord;
    // An iPhone keeps this record after the app is deleted. Without this check,
    // reinstalling because of a forgotten PIN would still ask for it.
    return record.installId === installId ? record : null;
  };
  const write = (record: LockRecord) => storage.set(KEY, JSON.stringify(record));

  return {
    async status(): Promise<{ enabled: boolean; biometrics: boolean }> {
      const record = await read();
      return { enabled: record !== null, biometrics: record?.biometrics ?? false };
    },

    async setPin(pin: string): Promise<void> {
      const current = await read();
      const salt = crypto.randomSalt();
      await write({
        installId,
        salt,
        verifier: await derive(pin, salt),
        biometrics: current?.biometrics ?? false,
        failures: 0,
        waitUntil: 0,
      });
    },

    async setBiometrics(biometrics: boolean): Promise<void> {
      const record = await read();
      if (record) await write({ ...record, biometrics });
    },

    disable: () => storage.remove(KEY),

    /** After 5 wrong tries, each further one needs a 30-second wait. */
    async unlock(pin: string, now = Date.now()): Promise<UnlockResult> {
      const record = await read();
      if (!record) return { ok: true };
      if (record.waitUntil > now) return { ok: false, waitMs: record.waitUntil - now };
      if ((await derive(pin, record.salt)) === record.verifier) {
        if (record.failures > 0) await write({ ...record, failures: 0, waitUntil: 0 });
        return { ok: true };
      }
      const failures = record.failures + 1;
      const waitMs = failures >= FREE_ATTEMPTS ? WAIT_MS : 0;
      await write({ ...record, failures, waitUntil: waitMs ? now + waitMs : 0 });
      return { ok: false, waitMs };
    },
  };
}

export type LockService = ReturnType<typeof createLockService>;
