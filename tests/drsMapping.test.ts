import { describe, expect, it } from 'vitest';
import { toDrsCreateRequest, calculateSHA256 } from '../src/lib/drsMapping';

describe('toDrsCreateRequest', () => {
  it('maps s3 prefix candidate', async () => {
    const result = await toDrsCreateRequest({ source: 's3-prefix', bucket: 'data', prefix: 'study-a/' });
    expect(result).toMatchObject({
      source: 's3-prefix',
      name: 's3://data/study-a/',
      bucket: 'data',
      prefix: 'study-a/',
    });
  });

  it('maps s3 object candidate with etag checksum', async () => {
    const result = await toDrsCreateRequest({ source: 's3-object', bucket: 'data', key: 'a.txt', etag: 'abc' });
    expect(result).toMatchObject({
      source: 's3-object',
      name: 's3://data/a.txt',
      checksums: [{ type: 'etag', checksum: 'abc' }],
    });
  });

  it('maps local file candidate', async () => {
    // Patch calculateSHA256 for Node.js test environment
    if (typeof window === 'undefined' && typeof global !== 'undefined') {
      // Patch global crypto.subtle.digest for Node.js
      const nodeCrypto = await import('crypto');
      global.crypto = {
        subtle: {
          async digest(alg, data) {
            if (alg !== 'SHA-256') throw new Error('Only SHA-256 supported');
            // Always convert to ArrayBuffer
            let ab;
            if (data instanceof ArrayBuffer) {
              ab = data;
            } else if (ArrayBuffer.isView(data)) {
              ab = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
            } else if (typeof Buffer !== 'undefined' && Buffer.isBuffer(data)) {
              ab = data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength);
            } else {
              throw new TypeError('digest expects ArrayBuffer or TypedArray');
            }
            const buf = Buffer.from(ab);
            const hash = nodeCrypto.createHash('sha256');
            hash.update(buf);
            return Uint8Array.from(hash.digest()).buffer;
          },
        },
      };
    }
    const file = new File(['hello'], 'hello.txt');
    const result = await toDrsCreateRequest({
      source: 'local-file',
      relativePath: 'folder/hello.txt',
      size: 5,
      lastModified: 0,
      file,
    });
    expect(result).toMatchObject({
      source: 'local-file',
      name: 'folder/hello.txt',
      relativePath: 'folder/hello.txt',
      size: 5,
    });
    expect(result.checksums && result.checksums[0].type).toBe('sha256');
    expect(result.checksums && result.checksums[0].checksum.length).toBe(64);
  });
});
