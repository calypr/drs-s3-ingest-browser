import { useState } from 'react';
import { parseS3Uri } from '../lib/s3Uri';
import type { DrsCandidate } from '../types/s3';

type S3UriInputProps = {
  onAdd: (items: DrsCandidate[]) => void;
  onError: (message: string | null) => void;
};

export function S3UriInput({ onAdd, onError }: S3UriInputProps) {
  const [s3Uri, setS3Uri] = useState('');

  function addS3Uri() {
    const candidate = parseS3Uri(s3Uri);
    if (!candidate) {
      onError('Enter an S3 URI like s3://bucket, s3://bucket/prefix/, or s3://bucket/key.txt.');
      return;
    }
    onAdd([candidate]);
    setS3Uri('');
    onError(null);
  }

  return (
    <div className="gen3-s3-uri-card">
      <label htmlFor="s3-uri">Register an existing S3 bucket, prefix, or object</label>
      <div className="gen3-inline-form">
        <input
          id="s3-uri"
          value={s3Uri}
          placeholder="s3://my-bucket/project-a/"
          onChange={(event) => setS3Uri(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') addS3Uri();
          }}
        />
        <button type="button" onClick={addS3Uri}>
          Add
        </button>
      </div>
      <small>
        The browser accepts S3 URIs and Storage Browser selections as the bucket/prefix selection model.
      </small>
    </div>
  );
}
