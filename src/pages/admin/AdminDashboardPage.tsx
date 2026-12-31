import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, RefreshCw } from 'lucide-react';
import {
  downloadCsvFile,
  fetchElectionResults,
  fetchElectionSettings,
} from '../../lib/dataService';
import type { ElectionSettings, PositionResult } from '../../types';
import { AdminLayout } from './AdminLayout';

export function AdminDashboardPage() {
  const [election, setElection] = useState<ElectionSettings | null>(null);
  const [stats, setStats] = useState({
    totalRegisteredStudents: 0,
    totalVotesCast: 0,
    turnoutPercentage: 0,
    totalCandidates: 0,
  });
  const [positionResults, setPositionResults] = useState<PositionResult[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError(null);
    try {
      const [electionData, resultsData] = await Promise.all([
        fetchElectionSettings(),
        fetchElectionResults(),
      ]);
      setElection(electionData);
      setStats({
        totalRegisteredStudents: resultsData.totalRegisteredStudents,
        totalVotesCast: resultsData.totalVotesCast,
        turnoutPercentage: resultsData.turnoutPercentage,
        totalCandidates: resultsData.totalCandidates,
      });
      setPositionResults(resultsData.positionResults);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  const handleExportBackup = () => {
    const rows: Array<Array<string | number>> = [];
    for (const group of positionResults) {
      for (const item of group.candidates) {
        rows.push([
          election?.title ?? 'Green Hope University Election',
          election?.status ?? 'active',
          group.position.title,
          item.candidate.full_name,
          item.candidate.faculty,
          item.votes,
          `${item.percentage.toFixed(1)}%`,
        ]);
      }
    }
    downloadCsvFile(
      `green-hope-university-election-backup-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Election', 'Status', 'Position', 'Candidate', 'Faculty', 'Votes', 'Share'],
      rows
    );
  };

  return (
    <AdminLayout pageTitle="Dashboard">
      <div className="space-y-8">
        {/* Header Bar */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {election?.title ?? 'GREEN HOPE UNIVERSITY Election'}
              <span aria-hidden="true"> · </span>
              <span className="capitalize">{election?.status ?? 'active'}</span>
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Election Overview
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={loadDashboard}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-4 w-4 shrink-0 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0B6B2E] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#085022] dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Export CSV Backup</span>
            </button>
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

        {/* KPI Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Registered Students
            </p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-white">
              {loading ? '—' : stats.totalRegisteredStudents}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Votes Cast
            </p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-emerald-700 tabular-nums dark:text-emerald-400">
              {loading ? '—' : stats.totalVotesCast}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Voter Turnout
            </p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-[#1D4ED8] tabular-nums dark:text-blue-400">
              {loading ? '—' : `${stats.turnoutPercentage.toFixed(1)}%`}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Candidates
            </p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-white">
              {loading ? '—' : stats.totalCandidates}
            </p>
          </div>
        </section>

        {/* Live Anonymized Bar Charts */}
        <section className="space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Live Results by Position
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Aggregated anonymous vote counts
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {loading ? (
              <>
                <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
                <div className="h-56 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
              </>
            ) : (
              positionResults.map((group) => {
                const maxVotes = Math.max(
                  ...group.candidates.map((item) => item.votes),
                  0
                );

                return (
                  <article
                    key={group.position.id}
                    className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="mb-5 flex items-baseline justify-between gap-4 border-b border-slate-100 pb-3 dark:border-slate-800">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                        {group.position.title}
                      </h3>
                      <span className="font-mono text-xs text-slate-500 tabular-nums dark:text-slate-400">
                        {group.totalVotes} {group.totalVotes === 1 ? 'vote' : 'votes'}
                      </span>
                    </div>

                    <div className="space-y-4">
                      {group.candidates.length === 0 ? (
                        <p className="text-sm text-slate-500 dark:text-slate-400">
                          No candidates registered for this position.
                        </p>
                      ) : (
                        group.candidates.map((entry) => {
                          const isLeader = maxVotes > 0 && entry.votes === maxVotes;
                          return (
                            <div key={entry.candidate.id} className="space-y-1.5">
                              <div className="flex items-baseline justify-between gap-4 text-sm">
                                <div className="min-w-0">
                                  <span className="font-medium text-slate-900 dark:text-white">
                                    {entry.candidate.full_name}
                                  </span>
                                  <span className="ml-2 text-xs text-slate-500 dark:text-slate-400">
                                    {entry.candidate.faculty}
                                  </span>
                                </div>
                                <span className="shrink-0 font-mono text-xs font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                                  {entry.votes} ({entry.percentage.toFixed(1)}%)
                                </span>
                              </div>
                              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                <div
                                  className={`h-full rounded-full transition-all duration-300 ${
                                    isLeader ? 'bg-[#0B6B2E] dark:bg-emerald-500' : 'bg-[#1D4ED8] dark:bg-blue-500'
                                  }`}
                                  style={{ width: `${Math.max(entry.percentage, entry.votes > 0 ? 4 : 0)}%` }}
                                />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </section>

        {/* Quick Management Navigation */}
        <section className="grid gap-4 border-t border-slate-200 pt-6 sm:grid-cols-3 dark:border-slate-800">
          <Link
            to="/admin/students"
            className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm font-semibold text-slate-900 transition-colors hover:border-[#0B6B2E]/40 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-emerald-500/40"
          >
            <span>Manage Student Registry</span>
            <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0B6B2E] dark:group-hover:text-emerald-400" />
          </Link>
          <Link
            to="/admin/candidates"
            className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm font-semibold text-slate-900 transition-colors hover:border-[#0B6B2E]/40 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-emerald-500/40"
          >
            <span>Manage Candidates &amp; Photos</span>
            <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0B6B2E] dark:group-hover:text-emerald-400" />
          </Link>
          <Link
            to="/admin/votes"
            className="group flex items-center justify-between rounded-xl border border-slate-200 bg-white px-5 py-4 text-sm font-semibold text-slate-900 transition-colors hover:border-[#0B6B2E]/40 dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-emerald-500/40"
          >
            <span>Election Status &amp; Audit Logs</span>
            <ArrowRight className="h-4 w-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0B6B2E] dark:group-hover:text-emerald-400" />
          </Link>
        </section>
      </div>
    </AdminLayout>
  );
}
