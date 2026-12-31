import { useEffect, useState, type FormEvent } from 'react';
import { Download, Printer } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  downloadCsvFile,
  fetchAuditLogs,
  fetchElectionResults,
  fetchElectionSettings,
  updateElectionDetails,
  updateElectionStatus,
} from '../../lib/dataService';
import type {
  AuditLog,
  ElectionSettings,
  ElectionStatus,
  PositionResult,
} from '../../types';
import { AdminLayout } from './AdminLayout';

const STATUS_OPTIONS: ReadonlyArray<{ value: ElectionStatus; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'closed', label: 'Closed' },
];

export function AdminVotesPage() {
  const { user } = useAuth();
  const [election, setElection] = useState<ElectionSettings | null>(null);
  const [titleInput, setTitleInput] = useState('');
  const [deadlineInput, setDeadlineInput] = useState('');
  const [results, setResults] = useState<PositionResult[]>([]);
  const [totalVotesCast, setTotalVotesCast] = useState(0);
  const [turnoutPct, setTurnoutPct] = useState(0);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [electionData, resultsData, logsData] = await Promise.all([
        fetchElectionSettings(),
        fetchElectionResults(),
        fetchAuditLogs(),
      ]);
      setElection(electionData);
      setTitleInput(electionData.title);
      setDeadlineInput(new Date(electionData.deadline).toISOString().slice(0, 16));
      setResults(resultsData.positionResults);
      setTotalVotesCast(resultsData.totalVotesCast);
      setTurnoutPct(resultsData.turnoutPercentage);
      setAuditLogs(logsData);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load election controls.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const handleStatusChange = async (newStatus: ElectionStatus) => {
    if (!user || !election || election.status === newStatus) return;
    setFeedback(null);
    setSaving(true);
    try {
      const updated = await updateElectionStatus(user, newStatus);
      setElection(updated);
      setFeedback({
        type: 'success',
        text: `Election status updated to ${newStatus.toUpperCase()} and recorded in Audit Logs.`,
      });
      const logsData = await fetchAuditLogs();
      setAuditLogs(logsData);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update status.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveDetails = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !election) return;
    setSaving(true);
    setFeedback(null);
    try {
      const isoDeadline = new Date(deadlineInput).toISOString();
      const updated = await updateElectionDetails(
        user,
        titleInput,
        election.description,
        isoDeadline
      );
      setElection(updated);
      setFeedback({ type: 'success', text: 'Election schedule saved.' });
      const logsData = await fetchAuditLogs();
      setAuditLogs(logsData);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save election details.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExportResultsCsv = () => {
    const rows: Array<Array<string | number>> = [];
    for (const group of results) {
      for (const item of group.candidates) {
        rows.push([
          group.position.title,
          item.candidate.full_name,
          item.candidate.faculty,
          item.votes,
          `${item.percentage.toFixed(1)}%`,
        ]);
      }
    }
    downloadCsvFile(
      `green-hope-university-official-results-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Position', 'Candidate', 'Faculty', 'Votes', 'Share'],
      rows
    );
  };

  const formatDetails = (details: AuditLog['details']): string => {
    return Object.entries(details)
      .map(([key, val]) => `${key.replace(/_/g, ' ')}: ${String(val ?? '')}`)
      .join(' · ');
  };

  return (
    <AdminLayout pageTitle="Votes & Elections">
      <div className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Votes, Results &amp; Audit Logs
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
              {totalVotesCast} ballots cast · {turnoutPct.toFixed(1)}% turnout · Anonymized aggregate tally
            </p>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Printer className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Print Official Results</span>
            </button>
            <button
              type="button"
              onClick={handleExportResultsCsv}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0B6B2E] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap hover:bg-[#085022] dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Export Results CSV</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`no-print rounded-lg border px-4 py-3 text-sm ${
              feedback.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Election Status Controls */}
        <section className="no-print rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Election Status Control
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Students can only submit ballots while the status is set to Active.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-100 p-1 dark:bg-slate-800">
              {STATUS_OPTIONS.map((option) => {
                const isActive = election?.status === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    disabled={saving || loading}
                    onClick={() => handleStatusChange(option.value)}
                    className={`cursor-pointer rounded-md px-4 py-2 text-xs font-semibold whitespace-nowrap transition-colors ${
                      isActive
                        ? option.value === 'active'
                          ? 'bg-[#10B981] text-white'
                          : option.value === 'closed'
                          ? 'bg-[#EF4444] text-white'
                          : 'bg-[#0B6B2E] text-white'
                        : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>

          <form
            onSubmit={handleSaveDetails}
            className="mt-6 grid gap-4 border-t border-slate-200 pt-5 sm:grid-cols-3 dark:border-slate-800"
          >
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Election Title
              </label>
              <input
                type="text"
                required
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#0B6B2E] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                Closing Deadline
              </label>
              <div className="flex gap-2">
                <input
                  type="datetime-local"
                  required
                  value={deadlineInput}
                  onChange={(e) => setDeadlineInput(e.target.value)}
                  className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 font-mono text-xs text-slate-900 focus:border-[#0B6B2E] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="shrink-0 cursor-pointer rounded-lg bg-[#0B6B2E] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#085022] disabled:opacity-60"
                >
                  Save
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* Official Anonymized Results Table */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-5 flex items-baseline justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Official Aggregate Tally
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              No voter identities stored
            </span>
          </div>

          <div className="space-y-6">
            {results.map((group) => (
              <div key={group.position.id} className="overflow-x-auto">
                <h3 className="mb-2 text-sm font-bold text-slate-900 dark:text-white">
                  {group.position.title}
                </h3>
                <table className="w-full min-w-[500px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2 pr-4">Candidate</th>
                      <th className="py-2 pr-4">Faculty</th>
                      <th className="py-2 pr-4 text-right">Votes</th>
                      <th className="py-2 text-right">Share</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {group.candidates.map((item) => (
                      <tr key={item.candidate.id}>
                        <td className="py-2.5 pr-4 font-medium text-slate-900 dark:text-white">
                          {item.candidate.full_name}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600 dark:text-slate-400">
                          {item.candidate.faculty}
                        </td>
                        <td className="py-2.5 pr-4 text-right font-mono font-semibold text-slate-900 tabular-nums dark:text-white">
                          {item.votes}
                        </td>
                        <td className="py-2.5 text-right font-mono text-slate-700 tabular-nums dark:text-slate-300">
                          {item.percentage.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        </section>

        {/* Immutable Audit Logs */}
        <section className="no-print space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Audit Logs
          </h2>
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <table className="w-full min-w-[700px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <th className="px-5 py-3">Timestamp</th>
                  <th className="px-5 py-3">Administrator</th>
                  <th className="px-5 py-3">Action</th>
                  <th className="px-5 py-3">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-8 text-center text-slate-500">
                      No administrative actions logged yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-5 py-3 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums dark:text-slate-400">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-5 py-3 font-medium text-slate-900 whitespace-nowrap dark:text-white">
                        {log.actor_name}
                      </td>
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-[#1D4ED8] whitespace-nowrap dark:text-blue-400">
                        {log.action}
                      </td>
                      <td className="px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
                        {formatDetails(log.details)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminLayout>
  );
}
