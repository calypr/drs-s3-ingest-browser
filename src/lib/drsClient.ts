import { api } from './api';
import { toDrsCreateRequest } from './drsMapping';
import type { DrsCreateResult } from '../types/drs';
import type { AwsCredentials, DrsCandidate, S3Location } from '../types/s3';

export async function listS3Locations(): Promise<S3Location[]> {
  return api<S3Location[]>('/s3/locations');
}

export async function getS3Credentials(input: {
  scope: unknown;
  permission: string;
}): Promise<{ credentials: AwsCredentials }> {
  const result = await api<{
    credentials: Omit<AwsCredentials, 'expiration'> & { expiration: string };
  }>('/s3/credentials', {
    method: 'POST',
    body: JSON.stringify(input),
  });

  return {
    credentials: {
      ...result.credentials,
      expiration: new Date(result.credentials.expiration),
    },
  };
}

export async function createDrsRecords(candidates: DrsCandidate[]): Promise<DrsCreateResult[]> {
  const objects = await Promise.all(candidates.map(toDrsCreateRequest));
  return api<DrsCreateResult[]>('/objects/batch', {
    method: 'POST',
    body: JSON.stringify({ objects }),
  });
}
