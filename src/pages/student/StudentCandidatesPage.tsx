import { useEffect, useState } from 'react';
import { FileText, X } from 'lucide-react';
import { CandidateAvatar } from '../../components/CandidateAvatar';
import { fetchCandidates, fetchPositions } from '../../lib/dataService';
import type { Candidate, Position } from '../../types';
import { StudentLayout } from './StudentLayout';

export function StudentCandidatesPage() {
  const [positions, setPositions] = useState<Position[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selectedPositionId, setSelectedPositionId] = useState<string>('all');
  const [activeCandidate, setActiveCandidate] = useState<Candidate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const [posData, candData] = await Promise.all([fetchPositions(), fetchCandidates()]);
        if (!active) return;
        setPositions(posData);
        setCandidates(candData);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load candidates.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const visiblePositions =
    selectedPositionId === 'all'
      ? positions
      : positions.filter((position) => position.id === selectedPositionId);

  const activePositionTitle =
    positions.find((p) => p.id === activeCandidate?.position_id)?.title ?? '';

  return (
    <StudentLayout pageTitle="Candidates">
      <div className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Official Candidates
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Review every candidate profile and vision statement before casting your ballot.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Filter candidates by position"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedPositionId === 'all'}
              onClick={() => setSelectedPositionId('all')}
              className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                selectedPositionId === 'all'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              All Positions
            </button>
            {positions.map((pos) => (
              <button
                key={pos.id}
                type="button"
                role="tab"
                aria-selected={selectedPositionId === pos.id}
                onClick={() => setSelectedPositionId(pos.id)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  selectedPositionId === pos.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {pos.title}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
          >
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="h-80 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
              />
            ))}
          </div>
        ) : (
          <div className="space-y-10">
            {visiblePositions.map((position) => {
              const groupCandidates = candidates.filter(
                (candidate) => candidate.position_id === position.id
              );

              return (
                <section key={position.id} className="space-y-4">
                  <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                      {position.title}
                    </h2>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      {position.description}
                      <span aria-hidden="true"> · </span>
                      <span className="tabular-nums">
                        {groupCandidates.length} {groupCandidates.length === 1 ? 'candidate' : 'candidates'}
                      </span>
                    </p>
                  </div>

                  {groupCandidates.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-8 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                      No candidates are currently registered for {position.title}.
                    </p>
                  ) : (
                    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                      {groupCandidates.map((candidate) => (
                        <article
                          key={candidate.id}
                          className="flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700"
                        >
                          <CandidateAvatar
                            name={candidate.full_name}
                            photoUrl={candidate.photo_url}
                            size="xl"
                          />
                          <div className="flex flex-1 flex-col p-5">
                            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                              {position.title}
                              <span aria-hidden="true"> · </span>
                              <span>{candidate.faculty}</span>
                            </p>
                            <h3 className="mt-1.5 font-display text-lg font-bold text-slate-900 dark:text-white">
                              {candidate.full_name}
                            </h3>
                            <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                              {candidate.manifesto}
                            </p>
                            <button
                              type="button"
                              onClick={() => setActiveCandidate(candidate)}
                              className="mt-5 inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-[#0B6B2E] transition-colors hover:border-[#0B6B2E]/30 hover:bg-[#0B6B2E]/5 dark:border-slate-700 dark:bg-slate-800 dark:text-emerald-300 dark:hover:bg-slate-700"
                            >
                              <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>Read Manifesto</span>
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Manifesto Modal */}
      {activeCandidate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manifesto-modal-title"
          onClick={() => setActiveCandidate(null)}
        >
          <div
            className="w-full max-w-lg overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 p-6 dark:border-slate-800">
              <div className="flex items-center gap-4">
                <CandidateAvatar
                  name={activeCandidate.full_name}
                  photoUrl={activeCandidate.photo_url}
                  size="lg"
                  className="shrink-0 rounded-lg"
                />
                <div>
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {activePositionTitle}
                    <span aria-hidden="true"> · </span>
                    <span>{activeCandidate.faculty}</span>
                  </p>
                  <h2
                    id="manifesto-modal-title"
                    className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white"
                  >
                    {activeCandidate.full_name}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setActiveCandidate(null)}
                aria-label="Close manifesto dialog"
                className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6">
              <h3 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                Manifesto &amp; Vision
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-700 whitespace-pre-line dark:text-slate-300">
                {activeCandidate.manifesto}
              </p>
            </div>
            <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/50">
              <button
                type="button"
                onClick={() => setActiveCandidate(null)}
                className="cursor-pointer rounded-lg bg-[#0B6B2E] px-4 py-2 text-sm font-medium text-white hover:bg-[#085022] dark:bg-emerald-700 dark:hover:bg-emerald-600"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </StudentLayout>
  );
}
