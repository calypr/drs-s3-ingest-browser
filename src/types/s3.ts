export type S3Location = {
  id: string;
  bucket: string;
  prefix: string;
  type: 'BUCKET' | 'PREFIX';
  permissions: Array<'delete' | 'get' | 'list' | 'write'>;
};

export type AwsCredentials = {
  accessKeyId: string;
  secretAccessKey: string;
  sessionToken?: string;
  expiration: Date;
};

export type LocalFileCandidate = {
  source: 'local-file';
  relativePath: string;
  size: number;
  lastModified: number;
  file: File;
};

export type S3PrefixCandidate = {
  source: 's3-prefix';
  bucket: string;
  prefix: string;
};

export type S3ObjectCandidate = {
  source: 's3-object';
  bucket: string;
  key: string;
  size?: number;
  etag?: string;
};

export type DrsCandidate = LocalFileCandidate | S3PrefixCandidate | S3ObjectCandidate;
