import { createHash, randomUUID } from 'node:crypto';

import { createLockService } from '@/services/lockService';

function phone() {
  const saved = new Map<string, string>();
  const open = (installId = 'install-1') =>
    createLockService(
      {
        get: async (key) => saved.get(key) ?? null,
        set: async (key, value) => void saved.set(key, value),
        remove: async (key) => void saved.delete(key),
      },
      {
        sha256: async (text) => createHash('sha256').update(text).digest('hex'),
        randomSalt: randomUUID,
      },
      installId,
    );
  return { saved, open };
}

describe('PIN lock', () => {
  it('opens with the right PIN only, also after a restart', async () => {
    const { open } = phone();
    expect(await open().status()).toEqual({ enabled: false, biometrics: false });
    await open().setPin('0420');
    expect((await open().status()).enabled).toBe(true);
    expect(await open().unlock('0421')).toEqual({ ok: false, waitMs: 0 });
    expect(await open().unlock('0420')).toEqual({ ok: true });
  });

  it('never stores the PIN', async () => {
    const { saved, open } = phone();
    await open().setPin('9731');
    const { salt, verifier, ...rest } = JSON.parse([...saved.values()][0]);
    expect(salt).toBeTruthy();
    expect(verifier).toHaveLength(64);
    expect(JSON.stringify(rest)).not.toContain('9731');
    expect(verifier).not.toBe(createHash('sha256').update('9731').digest('hex'));
  });

  it('makes her wait after five wrong tries, even with the right PIN', async () => {
    const lock = phone().open();
    await lock.setPin('1111');
    for (let count = 0; count < 4; count += 1) {
      expect(await lock.unlock('0000', 1000)).toEqual({ ok: false, waitMs: 0 });
    }
    expect(await lock.unlock('0000', 1000)).toEqual({ ok: false, waitMs: 30_000 });
    expect(await lock.unlock('1111', 11_000)).toEqual({ ok: false, waitMs: 20_000 });
    expect(await lock.unlock('1111', 31_001)).toEqual({ ok: true });
    expect(await lock.unlock('0000', 32_000)).toEqual({ ok: false, waitMs: 0 });
  });

  it('keeps the fingerprint choice when the PIN changes, and forgets all when turned off', async () => {
    const lock = phone().open();
    await lock.setPin('1111');
    await lock.setBiometrics(true);
    await lock.setPin('2222');
    expect(await lock.status()).toEqual({ enabled: true, biometrics: true });
    await lock.disable();
    expect(await lock.status()).toEqual({ enabled: false, biometrics: false });
  });

  it('does not lock a reinstalled app with the old PIN', async () => {
    const { open } = phone();
    await open('install-1').setPin('1111');
    expect((await open('install-2').status()).enabled).toBe(false);
  });
});
