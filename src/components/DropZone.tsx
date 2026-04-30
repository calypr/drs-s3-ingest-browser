import { useRef } from 'react';
import { extractDroppedFiles } from '../lib/fileDrop';
import { parseS3Uri } from '../lib/s3Uri';
import type { DrsCandidate } from '../types/s3';

type DropZoneProps = {
  onAdd: (items: DrsCandidate[]) => void;
  onError: (message: string | null) => void;
};

export function DropZone({ onAdd, onError }: DropZoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  async function onDrop(event: React.DragEvent) {
    event.preventDefault();
    onError(null);

    const uri = event.dataTransfer.getData('text/uri-list') || event.dataTransfer.getData('text/plain');
    const s3Candidate = parseS3Uri(uri);
    if (s3Candidate) {
      onAdd([s3Candidate]);
      return;
    }

    try {
      onAdd(await extractDroppedFiles(event.dataTransfer));
    } catch (e) {
      onError(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div
      className="gen3-dropzone"
      onDragOver={(event) => event.preventDefault()}
      onDrop={onDrop}
      role="button"
      tabIndex={0}
      onClick={() => inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        hidden
        type="file"
        multiple
        // @ts-expect-error webkitdirectory is intentionally non-standard.
        webkitdirectory="true"
        onChange={(event) => {
          const files = Array.from(event.currentTarget.files ?? []);
          onAdd(
            files.map((file) => ({
              source: 'local-file' as const,
              relativePath: file.webkitRelativePath || file.name,
              size: file.size,
              lastModified: file.lastModified,
              file,
            })),
          );
        }}
      />
      <strong>Drop folder or files</strong>
      <span>or click to choose a folder</span>
    </div>
  );
}
