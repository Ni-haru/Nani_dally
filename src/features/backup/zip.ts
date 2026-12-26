/**
 * A small ZIP reader and writer. Files are stored without compression, because
 * photos are already compressed, and each one carries a checksum so that a
 * damaged or cut-off backup is noticed. Any computer can open the result.
 */
const table = Uint32Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) value = value & 1 ? (value >>> 1) ^ 0xedb88320 : value >>> 1;
  return value >>> 0;
});

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let index = 0; index < bytes.length; index += 1) {
    crc = table[(crc ^ bytes[index]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

const LOCAL = 0x04034b50;
const CENTRAL = 0x02014b50;
const END = 0x06054b50;
const UTF8 = 0x0800;
const DATE = 0x5a21; // 1 January 2025. The real date is in the manifest.

/** Little-endian fields: [size in bytes, value]. */
function fields(...values: [2 | 4, number][]): Uint8Array {
  const view = new DataView(new ArrayBuffer(values.reduce((total, [size]) => total + size, 0)));
  let offset = 0;
  for (const [size, value] of values) {
    if (size === 2) view.setUint16(offset, value, true);
    else view.setUint32(offset, value, true);
    offset += size;
  }
  return new Uint8Array(view.buffer);
}

type Write = (bytes: Uint8Array) => Promise<void>;

export function createZipWriter(write: Write) {
  const entries: { name: Uint8Array; crc: number; size: number; offset: number }[] = [];
  let position = 0;
  const emit = async (bytes: Uint8Array) => {
    await write(bytes);
    position += bytes.length;
  };

  return {
    async add(fileName: string, bytes: Uint8Array): Promise<void> {
      const name = new TextEncoder().encode(fileName);
      const crc = crc32(bytes);
      const size = bytes.length;
      entries.push({ name, crc, size, offset: position });
      await emit(
        fields([4, LOCAL], [2, 20], [2, UTF8], [2, 0], [2, 0], [2, DATE], [4, crc], [4, size],
          [4, size], [2, name.length], [2, 0]),
      );
      await emit(name);
      await emit(bytes);
    },

    async finish(): Promise<void> {
      const start = position;
      for (const { name, crc, size, offset } of entries) {
        await emit(
          fields([4, CENTRAL], [2, 20], [2, 20], [2, UTF8], [2, 0], [2, 0], [2, DATE], [4, crc],
            [4, size], [4, size], [2, name.length], [2, 0], [2, 0], [2, 0], [2, 0], [4, 0],
            [4, offset]),
        );
        await emit(name);
      }
      await emit(
        fields([4, END], [2, 0], [2, 0], [2, entries.length], [2, entries.length],
          [4, position - start], [4, start], [2, 0]),
      );
    },
  };
}

export interface ZipEntry {
  name: string;
  bytes: Uint8Array;
}

/** Reads the files one at a time. Throws when the archive is damaged or incomplete. */
export async function* readZip(chunks: AsyncIterable<Uint8Array>): AsyncGenerator<ZipEntry> {
  const source = chunks[Symbol.asyncIterator]();
  let buffer = new Uint8Array(0);

  const take = async (length: number): Promise<Uint8Array> => {
    if (buffer.length < length) {
      const parts = [buffer];
      let available = buffer.length;
      while (available < length) {
        const next = await source.next();
        if (next.done) throw new Error('The archive ends too early');
        parts.push(next.value.slice());
        available += next.value.length;
      }
      buffer = new Uint8Array(available);
      let offset = 0;
      for (const part of parts) {
        buffer.set(part, offset);
        offset += part.length;
      }
    }
    const taken = buffer.slice(0, length);
    buffer = buffer.subarray(length);
    return taken;
  };

  try {
    let count = 0;
    while (true) {
      const signature = new DataView((await take(4)).buffer).getUint32(0, true);
      if (signature === CENTRAL && count > 0) break;
      if (signature !== LOCAL) throw new Error('This is not a backup archive');
      const header = new DataView((await take(26)).buffer);
      const flags = header.getUint16(2, true);
      const method = header.getUint16(4, true);
      if (method !== 0 || flags & 0x0008) throw new Error('This archive was made by another app');
      const crc = header.getUint32(10, true);
      const size = header.getUint32(14, true);
      const name = new TextDecoder().decode(await take(header.getUint16(22, true)));
      await take(header.getUint16(24, true));
      const bytes = await take(size);
      if (crc32(bytes) !== crc) throw new Error(`${name} is damaged`);
      count += 1;
      yield { name, bytes };
    }
  } finally {
    await source.return?.();
  }
}
