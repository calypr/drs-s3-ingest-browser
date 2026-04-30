
import type { DrsCreateRequest, DrsChecksum } from '../types/drs';
import type { DrsCandidate } from '../types/s3';


export async function calculateSHA256(file: File): Promise<string> {
  const raw = await file.arrayBuffer();

  // Copy into a fresh Uint8Array owned by the current Node/Vitest realm.
  const bytes = new Uint8Array(raw.byteLength);
  bytes.set(new Uint8Array(raw));

  const subtle =
    globalThis.crypto?.subtle ??
    (await import('node:crypto')).webcrypto.subtle;

  const hashBuffer = await subtle.digest('SHA-256', bytes);

  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
// Async version to allow SHA256 calculation for local files
export async function toDrsCreateRequest(candidate: DrsCandidate): Promise<DrsCreateRequest> {
  if (candidate.source === 's3-prefix') {
    const sourceUri = `s3://${candidate.bucket}/${candidate.prefix}`;
    return {
      source: 's3-prefix',
      name: sourceUri,
      bucket: candidate.bucket,
      prefix: candidate.prefix,
      // size and checksums are not required for prefixes (bundles)
      metadata: {
        source_uri: sourceUri,
        registration_mode: 'external-prefix-registration',
      },
    };
  }

  if (candidate.source === 's3-object') {
    const sourceUri = `s3://${candidate.bucket}/${candidate.key}`;
    // If SHA256 is not available, fallback to etag only (warn in docs)
    const checksums: DrsChecksum[] = [];
    if (candidate.etag) {
      checksums.push({ type: 'etag', checksum: candidate.etag });
    }
    // TODO: If SHA256 is available from metadata, add here
    return {
      source: 's3-object',
      name: sourceUri,
      bucket: candidate.bucket,
      key: candidate.key,
      size: candidate.size,
      checksums: checksums.length > 0 ? checksums : undefined,
      metadata: {
        source_uri: sourceUri,
        registration_mode: 'external-object-registration',
      },
    };
  }

  if (candidate.source === 'local-file') {
    const sha256 = await calculateSHA256(candidate.file);
    return {
      source: 'local-file',
      name: candidate.relativePath,
      relativePath: candidate.relativePath,
      size: candidate.size,
      checksums: [{ type: 'sha256', checksum: sha256 }],
      metadata: {
        last_modified: new Date(candidate.lastModified).toISOString(),
        registration_mode: 'browser-local-file-registration',
      },
    };
  }

  throw new Error('Unknown candidate type');
}
