import type { S3ObjectCandidate, S3PrefixCandidate } from '../types/s3';

export function parseS3Uri(value: string): S3PrefixCandidate | S3ObjectCandidate | null {
  const trimmed = value.trim();
  const match = trimmed.match(/^s3:\/\/([^/]+)(?:\/(.*))?$/);
  if (!match) return null;

  const bucket = match[1];
  const path = match[2] ?? '';

  if (path === '' || path.endsWith('/')) {
    return { source: 's3-prefix', bucket, prefix: path };
  }

  return { source: 's3-object', bucket, key: path };
}

export function formatS3Candidate(candidate: S3PrefixCandidate | S3ObjectCandidate): string {
  return candidate.source === 's3-prefix'
    ? `s3://${candidate.bucket}/${candidate.prefix}`
    : `s3://${candidate.bucket}/${candidate.key}`;
}
