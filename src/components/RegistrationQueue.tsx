import React from 'react';
import { formatS3Candidate } from '../lib/s3Uri';
import type { DrsCreateResult } from '../types/drs';
import type { DrsCandidate } from '../types/s3';

type RegistrationQueueProps = {
  candidates: DrsCandidate[];
  results: DrsCreateResult[];
  busy: boolean;
  error: string | null;
  onClear: () => void;
  onCreate: () => void;
  onDeleteSelected?: (toDelete: DrsCandidate[]) => void;
};

function nameOf(candidate: DrsCandidate): string {
  if (candidate.source === 'local-file') return candidate.relativePath;
  return formatS3Candidate(candidate);
}


export function RegistrationQueue({
  candidates,
  results,
  busy,
  error,
  onClear,
  onCreate,
  onDeleteSelected,
}: RegistrationQueueProps) {
  const [sortBy, setSortBy] = React.useState<'source' | 'name' | 'size'>('name');
  const [sortDir, setSortDir] = React.useState<'asc' | 'desc'>('asc');
  const [selected, setSelected] = React.useState<Set<number>>(new Set());
  const [nameFilter, setNameFilter] = React.useState('');
  const [sizeFilter, setSizeFilter] = React.useState<{op: 'le' | 'ge' | '', value: string}>({op: '', value: ''});

  function toggleSelect(index: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  function toggleSelectAll() {
    if (selected.size === sortedCandidates.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(sortedCandidates.map((_, i) => i)));
    }
  }

  const localFiles = candidates.filter((candidate) => candidate.source === 'local-file');
  const s3Items = candidates.length - localFiles.length;
  const bytes = localFiles.reduce((sum, item) => sum + item.size, 0);

  function getSortableValue(candidate: DrsCandidate, key: 'source' | 'name' | 'size') {
    if (key === 'source') return candidate.source;
    if (key === 'name') return nameOf(candidate).toLowerCase();
    if (key === 'size') return candidate.source === 'local-file' ? candidate.size : -1;
    return '';
  }

  function handleSort(key: 'source' | 'name' | 'size') {
    if (sortBy === key) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(key);
      setSortDir('asc');
    }
  }

  function wildcardMatch(str: string, pattern: string) {
    if (!pattern) return true;
    // Convert wildcard * to regex .*
    const regex = new RegExp('^' + pattern.split('*').map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('.*') + '$', 'i');
    return regex.test(str);
  }

  const filteredCandidates = React.useMemo(() => {
    return candidates.filter((c) => {
      if (!wildcardMatch(nameOf(c), nameFilter)) return false;
      if (sizeFilter.op && sizeFilter.value) {
        const size = c.source === 'local-file' ? c.size : undefined;
        const num = Number(sizeFilter.value);
        if (isNaN(num)) return false;
        if (typeof size !== 'number') return false;
        if (sizeFilter.op === 'le' && !(size <= num)) return false;
        if (sizeFilter.op === 'ge' && !(size >= num)) return false;
      }
      return true;
    });
  }, [candidates, nameFilter, sizeFilter]);

  const sortedCandidates = React.useMemo(() => {
    const sorted = [...filteredCandidates].sort((a, b) => {
      const va = getSortableValue(a, sortBy);
      const vb = getSortableValue(b, sortBy);
      if (va < vb) return sortDir === 'asc' ? -1 : 1;
      if (va > vb) return sortDir === 'asc' ? 1 : -1;
      return 0;
    });
    return sorted;
  }, [filteredCandidates, sortBy, sortDir]);

  function handleDeleteSelected() {
    if (selected.size === 0) return;
    const toDelete = Array.from(selected).map(i => sortedCandidates[i]);
    setSelected(new Set());
    if (onDeleteSelected) {
      onDeleteSelected(toDelete);
    }
  }

  // For now, add a button that calls handleDeleteSelected, but actual deletion must be handled by parent

  return (
    <>
      <section className="gen3-card">
        <div style={{marginBottom: 12, display: 'flex', gap: 24}}>
          <label>
            Filter by name (wildcard *):
            <input
              type="text"
              value={nameFilter}
              onChange={e => setNameFilter(e.target.value)}
              placeholder="e.g. *.bam"
              style={{marginLeft: 8, minWidth: 180}}
            />
          </label>
          <label>
            Size filter:
            <select
              value={sizeFilter.op}
              onChange={e => setSizeFilter(f => ({...f, op: e.target.value as 'le' | 'ge' | ''}))}
              style={{marginLeft: 8}}
            >
              <option value="">(none)</option>
              <option value="le">≤</option>
              <option value="ge">≥</option>
            </select>
            <input
              type="number"
              value={sizeFilter.value}
              onChange={e => setSizeFilter(f => ({...f, value: e.target.value}))}
              placeholder="bytes"
              style={{marginLeft: 8, width: 100}}
              min="0"
            />
          </label>
        </div>
        <div className="gen3-section-header">
          <div>
            <h2>Registration queue</h2>
            <p>
              {localFiles.length} local file(s), {s3Items} S3 item(s), {bytes.toLocaleString()} byte(s)
            </p>
          </div>
          <div className="gen3-actions">
            <button type="button" onClick={onClear} disabled={busy || candidates.length === 0}>
              Clear
            </button>
            <button
              type="button"
              className="primary"
              onClick={onCreate}
              disabled={busy || candidates.length === 0}
            >
              {busy ? 'Creating...' : 'Create DRS records'}
            </button>
            <button
              type="button"
              onClick={handleDeleteSelected}
              disabled={selected.size === 0}
              style={{marginLeft: 8}}
            >
              Delete from queue
            </button>
          </div>
        </div>

        {error && <div className="gen3-alert error">{error}</div>}

        <table className="gen3-table">
          <thead>
            <tr>
              <th>
                <input
                  type="checkbox"
                  checked={selected.size === sortedCandidates.length && sortedCandidates.length > 0}
                  indeterminate={selected.size > 0 && selected.size < sortedCandidates.length ? 'true' : undefined}
                  onChange={toggleSelectAll}
                  aria-label="Select all"
                />
              </th>
              <th onClick={() => handleSort('source')} style={{cursor:'pointer'}}>
                Source {sortBy === 'source' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th onClick={() => handleSort('name')} style={{cursor:'pointer'}}>
                Name {sortBy === 'name' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
              </th>
              <th onClick={() => handleSort('size')} style={{cursor:'pointer'}}>
                Size {sortBy === 'size' ? (sortDir === 'asc' ? '▲' : '▼') : ''}
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedCandidates.map((candidate, index) => (
              <tr key={`${candidate.source}-${nameOf(candidate)}-${index}`}>
                <td>
                  <input
                    type="checkbox"
                    checked={selected.has(index)}
                    onChange={() => toggleSelect(index)}
                    aria-label={`Select row ${index + 1}`}
                  />
                </td>
                <td>{candidate.source}</td>
                <td>{nameOf(candidate)}</td>
                <td>{candidate.source === 'local-file' ? candidate.size.toLocaleString() : 'external'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {results.length > 0 && (
        <section className="gen3-card">
          <h2>DRS records</h2>
          <table className="gen3-table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Name</th>
                <th>DRS ID</th>
                <th>URI</th>
              </tr>
            </thead>
            <tbody>
              {results.map((result) => (
                <tr key={`${result.id}-${result.name}`}>
                  <td>{result.status}</td>
                  <td>{result.name}</td>
                  <td>{result.id}</td>
                  <td>{result.self_uri ?? ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </>
  );
}
