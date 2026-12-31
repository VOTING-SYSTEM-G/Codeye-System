import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Lock, ShieldCheck, X } from 'lucide-react';
import { CandidateAvatar } from '../../components/CandidateAvatar';
import { useAuth } from '../../context/AuthContext';
import {
  fetchCandidates,
  fetchElectionSettings,
  fetchPositions,
  submitBallot,
} from '../../lib/dataService';
import type {
  BallotReceipt,
  Candidate,
  ElectionSettings,
  Position,
} from '../../types';
import { StudentLayout } from './StudentLayout';

export function StudentVotePage() {
  const { user, refreshUser } = useAuth();
  const [election, setElection] = useState<ElectionSettings | null>(null);
  const [positions, setPositions] = useState<Position[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [selections, setSelections] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<BallotReceipt | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        await refreshUser();
        const [electionData, posData, candData] = await Promise.all([
          fetchElectionSettings(),
          fetchPositions(),
          fetchCandidates(),
        ]);
        if (!active) return;
        setElection(electionData);
        setPositions(posData);
        setCandidates(candData);
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load voting ballot.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allPositionsSelected =
    positions.length > 0 && positions.every((pos) => Boolean(selections[pos.id]));

  const handleSelect = (positionId: string, candidateId: string) => {
    if (user?.has_voted || election?.status !== 'active') return;
    setSelections((prev) => ({
      ...prev,
      [positionId]: candidateId,
    }));
  };

  const handleSubmitConfirmed = async () => {
    if (!user) return;
    setSubmitting(true);
    setError(null);

    try {
      const ballotPayload = positions.map((pos) => ({
        position_id: pos.id,
        candidate_id: selections[pos.id],
      }));
      const result = await submitBallot(user.id, ballotPayload);
      setReceipt(result);
      setSelections({});
      setConfirmOpen(false);
      await refreshUser();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit ballot.');
      setConfirmOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StudentLayout pageTitle="Vote">
      <div className="space-y-8">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Official Ballot
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {election?.title ?? '2026 Student Union General Election'}
            <span aria-hidden="true"> · </span>
            <span>Select one candidate per position</span>
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
        ) : user?.has_voted ? (
          /* Locked Anonymous Receipt State */
          <section className="mx-auto max-w-2xl rounded-xl border border-emerald-200 bg-white p-8 text-center dark:border-emerald-900/60 dark:bg-slate-900">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-[#10B981] dark:bg-emerald-950/70">
              <CheckCircle2 className="h-8 w-8" aria-hidden="true" />
            </div>
            <h2 className="mt-5 font-display text-2xl font-bold text-slate-900 dark:text-white">
              Your vote has been recorded
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Thank you for voting in the Green Hope University election. To protect ballot secrecy, your individual candidate choices are never displayed or linked to your student account.
            </p>

            <div className="mx-auto mt-6 max-w-md divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 text-left text-sm dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-500 dark:text-slate-400">Ballot Status</span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                  Submitted &amp; Locked
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-500 dark:text-slate-400">Voter ID</span>
                <span className="font-mono font-medium text-slate-900 tabular-nums dark:text-white">
                  {user.student_id}
                </span>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-slate-500 dark:text-slate-400">Recorded At</span>
                <span className="font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                  {new Date(receipt?.submitted_at ?? user.voted_at ?? Date.now()).toLocaleString()}
                </span>
              </div>
              {receipt?.receipt_code && (
                <div className="flex items-center justify-between px-4 py-3">
                  <span className="text-slate-500 dark:text-slate-400">Confirmation Code</span>
                  <span className="font-mono font-semibold text-[#1D4ED8] tabular-nums dark:text-blue-400">
                    {receipt.receipt_code}
                  </span>
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Anonymous confirmation — selections are unlinked and private.</span>
            </div>
          </section>
        ) : election?.status !== 'active' ? (
          /* Election Not Open State */
          <section className="mx-auto max-w-xl rounded-xl border border-amber-200 bg-white p-8 text-center dark:border-amber-900/60 dark:bg-slate-900">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950/70 dark:text-amber-300">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
              Voting is currently {election?.status ?? 'unavailable'}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Ballot submissions are only accepted while the election status is active. Please check back when the Electoral Commission opens voting.
            </p>
          </section>
        ) : (
          /* Interactive Ballot Form */
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-5 py-3.5 text-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-slate-700 dark:text-slate-300">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#10B981]" aria-hidden="true" />
                <span>Your selections remain completely confidential.</span>
              </div>
              <span className="font-mono text-xs font-medium text-slate-600 tabular-nums dark:text-slate-400">
                {Object.keys(selections).length} of {positions.length} selected
              </span>
            </div>

            {positions.map((position, index) => {
              const posCandidates = candidates.filter((c) => c.position_id === position.id);
              const selectedId = selections[position.id];

              return (
                <section
                  key={position.id}
                  className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="mb-5 border-b border-slate-200 pb-4 dark:border-slate-800">
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {String(index + 1).padStart(2, '0')}. {position.title}
                    </h2>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      Choose exactly one candidate for this office.
                    </p>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {posCandidates.map((candidate) => {
                      const isSelected = selectedId === candidate.id;
                      return (
                        <button
                          key={candidate.id}
                          type="button"
                          onClick={() => handleSelect(position.id, candidate.id)}
                          aria-pressed={isSelected}
                          className={`flex cursor-pointer items-center gap-4 rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0B6B2E] ${
                            isSelected
                              ? 'border-[#0B6B2E] bg-emerald-50/70 dark:border-emerald-500 dark:bg-emerald-950/30'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-slate-700'
                          }`}
                        >
                          <CandidateAvatar
                            name={candidate.full_name}
                            photoUrl={candidate.photo_url}
                            size="md"
                            className="shrink-0 rounded-lg"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-display text-base font-semibold text-slate-900 dark:text-white">
                              {candidate.full_name}
                            </p>
                            <p className="truncate text-xs text-slate-600 dark:text-slate-400">
                              {candidate.faculty}
                            </p>
                          </div>
                          <div
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              isSelected
                                ? 'border-[#10B981] bg-[#10B981] text-white'
                                : 'border-slate-300 dark:border-slate-600'
                            }`}
                          >
                            {isSelected && <CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}

            <div className="flex flex-col items-stretch justify-between gap-4 border-t border-slate-200 pt-6 sm:flex-row sm:items-center dark:border-slate-800">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                {allPositionsSelected
                  ? 'All positions selected. Review and submit your ballot.'
                  : 'Please select one candidate for every position to continue.'}
              </p>
              <button
                type="button"
                disabled={!allPositionsSelected}
                onClick={() => setConfirmOpen(true)}
                className="cursor-pointer rounded-lg bg-[#0B6B2E] px-6 py-3 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#085022] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-emerald-700 dark:hover:bg-emerald-600"
              >
                Review &amp; Submit Ballot
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-ballot-title"
          onClick={() => !submitting && setConfirmOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between border-b border-slate-200 p-6 dark:border-slate-800">
              <div>
                <h2
                  id="confirm-ballot-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-white"
                >
                  Confirm your ballot
                </h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Once submitted, your vote cannot be changed.
                </p>
              </div>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOpen(false)}
                aria-label="Close confirmation dialog"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 p-6">
              {positions.map((pos) => {
                const chosen = candidates.find((c) => c.id === selections[pos.id]);
                return (
                  <div
                    key={pos.id}
                    className="flex items-center justify-between gap-4 border-b border-slate-100 pb-3 text-sm last:border-b-0 last:pb-0 dark:border-slate-800"
                  >
                    <span className="text-slate-500 dark:text-slate-400">{pos.title}</span>
                    <span className="font-semibold text-slate-900 dark:text-white">
                      {chosen?.full_name ?? '—'}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-end gap-3 border-t border-slate-200 bg-slate-50 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/50">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOpen(false)}
                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitConfirmed}
                className="cursor-pointer rounded-lg bg-[#10B981] px-4 py-2 text-sm font-semibold text-white hover:bg-[#059669] disabled:opacity-60"
              >
                {submitting ? 'Submitting...' : 'Confirm & Cast Vote'}
              </button>
            </div>
          </div>
        </div>
      )}
    </StudentLayout>
  );
}
