export type DrsChecksum = {
  type: 'md5' | 'sha256' | string;
  checksum: string;
};

export type DrsCreateRequest = {
  source: 'local-file' | 's3-object' | 's3-prefix';
  name: string;
  bucket?: string;
  key?: string;
  prefix?: string;
  relativePath?: string;
  size?: number;
  checksums?: DrsChecksum[];
  metadata?: Record<string, unknown>;
};

export type DrsCreateResult = {
  id: string;
  name: string;
  self_uri?: string;
  status: 'created' | 'skipped' | 'failed';
  error?: string;
};
