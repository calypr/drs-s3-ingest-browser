
import { useState, useRef } from 'react';
import { DropZone } from './components/DropZone';
import { RegistrationQueue } from './components/RegistrationQueue';
import { S3UriInput } from './components/S3UriInput';
import { StorageBrowserPanel } from './components/StorageBrowserPanel';
import { createDrsRecords } from './lib/drsClient';
import { toDrsCreateRequest, calculateSHA256 } from './lib/drsMapping';
import type { DrsCreateResult } from './types/drs';
import type { DrsCandidate } from './types/s3';
import './styles/app.css';


function App() {

  const [candidates, setCandidates] = useState<DrsCandidate[]>([]);
  const [results, setResults] = useState<DrsCreateResult[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [hashProgress, setHashProgress] = useState<{done: number; total: number}>({done: 0, total: 0});
  const [regProgress, setRegProgress] = useState<{done: number; total: number}>({done: 0, total: 0});
  const [concurrency, setConcurrency] = useState<number>(4);
  const hashAbortRef = useRef<{aborted: boolean}>({aborted: false});

  function addCandidates(items: DrsCandidate[]) {
    setCandidates((previous) => [...previous, ...items]);
  }

  async function onCreateRecords() {
    setBusy(true);
    setError(null);
    setResults([]);
    setHashProgress({done: 0, total: 0});
    setRegProgress({done: 0, total: 0});
    hashAbortRef.current.aborted = false;
    try {
      // Step 1: Calculate SHA256 for all local files in parallel (limit concurrency for UI responsiveness)
      const localFileIndices = candidates
        .map((c, i) => (c.source === 'local-file' ? i : -1))
        .filter(i => i !== -1);
      setHashProgress({done: 0, total: localFileIndices.length});
      // Use configurable concurrency
      const threadCount = Math.max(1, Math.min(concurrency, 32));
      let done = 0;
      const updatedCandidates = [...candidates];
      async function hashWorker(indices) {
        for (const idx of indices) {
          if (hashAbortRef.current.aborted) return;
          const c = candidates[idx];
          const sha256 = await calculateSHA256(c.file);
          updatedCandidates[idx] = { ...c, sha256 };
          done++;
          setHashProgress(h => ({ ...h, done: done }));
        }
      }
      // Split indices into N groups
      const groups = Array.from({length: threadCount}, (_, i) => localFileIndices.filter((_, j) => j % threadCount === i));
      await Promise.all(groups.map(hashWorker));

      // Step 2: DRS registration with progress
      setRegProgress({done: 0, total: updatedCandidates.length});
      let regDone = 0;
      // Wrap toDrsCreateRequest to update progress
      async function toDrsWithProgress(c) {
        const req = await toDrsCreateRequest(c);
        regDone++;
        setRegProgress(r => ({...r, done: regDone}));
        return req;
      }
      const objects = await Promise.all(updatedCandidates.map(toDrsWithProgress));
      const api = (await import('./lib/api')).api;
      const drsResults = await api('/objects/batch', {
        method: 'POST',
        body: JSON.stringify({ objects }),
      });
      setResults(drsResults);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="gen3-drs-ingest-page">
      <section className="gen3-page-heading">
        <p className="gen3-eyebrow">DRS Registration</p>
        <h1>Create DRS records from local files or S3 prefixes</h1>
        <p>
          Drop a folder, drop files, paste an S3 URI, or use the S3 Storage Browser to browse
          authorized buckets and prefixes. DRS records are created through a server-side API.
        </p>
      </section>

      <section className="gen3-card gen3-grid-two">
        <DropZone onAdd={addCandidates} onError={setError} />
        <S3UriInput onAdd={addCandidates} onError={setError} />
      </section>

      <StorageBrowserPanel />

      <section className="gen3-card" style={{marginBottom: 20, maxWidth: 400}}>
        <label style={{ fontWeight: 500, marginRight: 8 }} htmlFor="concurrency-input">
          Parallel hash threads:
        </label>
        <input
          id="concurrency-input"
          type="number"
          min={1}
          max={32}
          value={concurrency}
          disabled={busy}
          onChange={e => setConcurrency(Math.max(1, Math.min(32, Number(e.target.value))))}
          style={{ width: 60, marginRight: 8 }}
        />
        <span style={{ color: '#666', fontSize: 13 }}>(1–32, default 4)</span>
      </section>

      {(busy || hashProgress.done > 0 || regProgress.done > 0) && (
        <section className="gen3-card" style={{marginBottom: 20}}>
          {hashProgress.total > 0 && (
            <div style={{marginBottom: 8}}>
              <b>SHA256 calculation:</b>
              <ProgressBar done={hashProgress.done} total={hashProgress.total} />
            </div>
          )}
          {regProgress.total > 0 && (
            <div>
              <b>DRS registration:</b>
              <ProgressBar done={regProgress.done} total={regProgress.total} />
            </div>
          )}
        </section>
      )}

      <RegistrationQueue
        candidates={candidates}
        results={results}
        busy={busy}
        error={error}
        onClear={() => {
          setCandidates([]);
          setResults([]);
          setError(null);
        }}
        onCreate={onCreateRecords}
        onDeleteSelected={(toDelete) => {
          setCandidates((prev) => prev.filter((c) => !toDelete.includes(c)));
        }}
      />
    </main>
  );
}
// Simple progress bar component
function ProgressBar({ done, total }: { done: number; total: number }) {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);
  // Pad numbers to 5 digits for up to 99999 files, use monospace for alignment
  const pad = (n: number) => n.toString().padStart(5, ' ');
  return (
    <div style={{ width: 360, background: '#eee', borderRadius: 6, overflow: 'hidden', height: 22 }}>
      <div
        style={{
          width: percent + '%',
          background: '#2f6fed',
          height: '100%',
          transition: 'width 0.2s',
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontWeight: 700,
          fontFamily: 'monospace',
          fontSize: 16,
          letterSpacing: '0.5px',
        }}
      >
        {pad(done)} / {pad(total)} ({percent}%)
      </div>
    </div>
  );
}

export default App;
