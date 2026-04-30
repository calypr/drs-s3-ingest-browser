import type { LocalFileCandidate } from '../types/s3';

export async function walkDirectoryEntry(
  entry: FileSystemEntry,
  pathPrefix = '',
): Promise<LocalFileCandidate[]> {
  if (entry.isFile) {
    const fileEntry = entry as FileSystemFileEntry;
    const file = await new Promise<File>((resolve, reject) => fileEntry.file(resolve, reject));
    return [
      {
        source: 'local-file',
        relativePath: `${pathPrefix}${file.name}`,
        size: file.size,
        lastModified: file.lastModified,
        file,
      },
    ];
  }

  if (!entry.isDirectory) return [];

  const dirEntry = entry as FileSystemDirectoryEntry;
  const reader = dirEntry.createReader();
  const children = await new Promise<FileSystemEntry[]>((resolve, reject) =>
    reader.readEntries(resolve, reject),
  );
  const nested = await Promise.all(
    children.map((child) => walkDirectoryEntry(child, `${pathPrefix}${dirEntry.name}/`)),
  );
  return nested.flat();
}

export async function extractDroppedFiles(dataTransfer: DataTransfer): Promise<LocalFileCandidate[]> {
  const entries = Array.from(dataTransfer.items ?? [])
    .map((item) => item.webkitGetAsEntry?.())
    .filter(Boolean) as FileSystemEntry[];

  if (entries.length > 0) {
    const all = await Promise.all(entries.map((entry) => walkDirectoryEntry(entry)));
    return all.flat();
  }

  return Array.from(dataTransfer.files ?? []).map((file) => ({
    source: 'local-file',
    relativePath: file.webkitRelativePath || file.name,
    size: file.size,
    lastModified: file.lastModified,
    file,
  }));
}
