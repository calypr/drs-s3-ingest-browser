import { describe, expect, it } from 'vitest';
import { parseS3Uri } from '../src/lib/s3Uri';

describe('parseS3Uri', () => {
  it('parses bucket-only URI as prefix', () => {
    expect(parseS3Uri('s3://my-bucket')).toEqual({
      source: 's3-prefix',
      bucket: 'my-bucket',
      prefix: '',
    });
  });

  it('parses trailing-slash URI as prefix', () => {
    expect(parseS3Uri('s3://my-bucket/project/')).toEqual({
      source: 's3-prefix',
      bucket: 'my-bucket',
      prefix: 'project/',
    });
  });

  it('parses object URI as object', () => {
    expect(parseS3Uri('s3://my-bucket/project/file.bam')).toEqual({
      source: 's3-object',
      bucket: 'my-bucket',
      key: 'project/file.bam',
    });
  });

  it('rejects non-s3 URI', () => {
    expect(parseS3Uri('https://example.org/file.txt')).toBeNull();
  });
});
