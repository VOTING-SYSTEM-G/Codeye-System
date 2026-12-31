import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
  Users,
  Vote,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  fetchCandidates,
  fetchElectionSettings,
  fetchPositions,
} from '../../lib/dataService';
import type { ElectionSettings } from '../../types';
import { StudentLayout } from './StudentLayout';

interface CountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

function getCountdown(deadlineIso: string): CountdownParts {
  const diff = new Date(deadlineIso).getTime() - Date.now();
  if (Number.isNaN(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, expired: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);
  return { days, hours, minutes, seconds, expired: false };
}

function formatStatusLabel(status: ElectionSettings['status']): string {
  if (status === 'active') return 'Voting Open';
  if (status === 'paused') return 'Paused';
  if (status === 'closed') return 'Closed';
  return 'Draft';
}

export function StudentDashboardPage() {
  const { user, refreshUser } = useAuth();
  const [election, setElection] = useState<ElectionSettings | null>(null);
  const [positionCount, setPositionCount] = useState(0);
  const [candidateCount, setCandidateCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<CountdownParts>({
    days: 0,
    hours: 0,
    minutes: 0,
    seconds: 0,
    expired: false,
  });

  useEffect(() => {
    let active = true;
    const loadData = async () => {
      try {
        await refreshUser();
        const [electionData, positions, candidates] = await Promise.all([
          fetchElectionSettings(),
          fetchPositions(),
          fetchCandidates(),
        ]);
        if (!active) return;
        setElection(electionData);
        setPositionCount(positions.length);
        setCandidateCount(candidates.length);
        setCountdown(getCountdown(electionData.deadline));
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'Unable to load dashboard details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void loadData();
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!election?.deadline) return;
    const timer = window.setInterval(() => {
      setCountdown(getCountdown(election.deadline));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [election?.deadline]);

  return (
    <StudentLayout pageTitle="Dashboard">
      <div className="space-y-8">
        {/* Welcome Banner */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-medium text-[#0B6B2E] dark:text-emerald-400">
                GREEN HOPE UNIVERSITY · Student Voter Portal
              </p>
              <h1 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                Welcome, {user?.full_name ?? 'Student'}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600 dark:text-slate-400">
                <span className="font-mono tabular-nums">{user?.student_id}</span>
                <span aria-hidden="true">·</span>
                <span>{user?.department}</span>
              </div>
            </div>

            <div className="shrink-0">
              {user?.has_voted ? (
                <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Voted</span>
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-semibold text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/50 dark:text-amber-300">
                  <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Not Voted</span>
                </div>
              )}
            </div>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300"
          >
            {error}
          </div>
        )}

        {/* Summary KPI Grid */}
        <section className="grid gap-5 md:grid-cols-3">
          <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Active Election
              </p>
              {loading ? (
                <div className="mt-3 h-6 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              ) : (
                <h2 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                  {election?.title ?? 'Student Union Election'}
                </h2>
              )}
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {election ? formatStatusLabel(election.status) : 'Loading'}
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">{positionCount} positions</span>
                <span aria-hidden="true"> · </span>
                <span className="tabular-nums">{candidateCount} candidates</span>
              </p>
            </div>
            <Link
              to="/student/candidates"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline dark:text-blue-400"
            >
              <Users className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Browse Candidates</span>
            </Link>
          </article>

          <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Election Deadline Countdown
              </p>
              {loading ? (
                <div className="mt-3 h-8 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-800" />
              ) : countdown.expired || election?.status === 'closed' ? (
                <p className="mt-2 font-display text-xl font-bold text-slate-900 dark:text-white">
                  Voting Closed
                </p>
              ) : (
                <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                  <div className="rounded-lg bg-slate-50 py-2 dark:bg-slate-800">
                    <p className="font-mono text-xl font-semibold text-[#0B6B2E] tabular-nums dark:text-emerald-400">
                      {String(countdown.days).padStart(2, '0')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Days</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 py-2 dark:bg-slate-800">
                    <p className="font-mono text-xl font-semibold text-[#0B6B2E] tabular-nums dark:text-emerald-400">
                      {String(countdown.hours).padStart(2, '0')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Hrs</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 py-2 dark:bg-slate-800">
                    <p className="font-mono text-xl font-semibold text-[#0B6B2E] tabular-nums dark:text-emerald-400">
                      {String(countdown.minutes).padStart(2, '0')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Min</p>
                  </div>
                  <div className="rounded-lg bg-slate-50 py-2 dark:bg-slate-800">
                    <p className="font-mono text-xl font-semibold text-[#0B6B2E] tabular-nums dark:text-emerald-400">
                      {String(countdown.seconds).padStart(2, '0')}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Sec</p>
                  </div>
                </div>
              )}
            </div>
            <p className="mt-5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {election
                ? `Closes ${new Date(election.deadline).toLocaleString(undefined, {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}`
                : ''}
            </p>
          </article>

          <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Your Ballot Action
              </p>
              <h2 className="mt-2 font-display text-lg font-bold text-slate-900 dark:text-white">
                {user?.has_voted ? 'Ballot recorded safely' : 'Ready to cast your vote'}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
                {user?.has_voted
                  ? 'Thank you for participating. Your selections are permanently anonymous.'
                  : 'Select one candidate for each position. Once submitted, your vote cannot be changed.'}
              </p>
            </div>
            <Link
              to="/student/vote"
              className={`mt-5 inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition-colors ${
                user?.has_voted
                  ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300'
                  : 'bg-[#0B6B2E] text-white hover:bg-[#085022] dark:bg-emerald-700 dark:hover:bg-emerald-600'
              }`}
            >
              <Vote className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{user?.has_voted ? 'View Ballot Receipt' : 'Go to Ballot'}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </Link>
          </article>
        </section>

        {/* Voting Guidelines Section */}
        <section className="border-t border-slate-200 pt-8 dark:border-slate-800">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            Election integrity and privacy
          </h2>
          <div className="mt-5 grid gap-6 md:grid-cols-2">
            <div className="flex gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#0B6B2E]/10 text-[#0B6B2E] dark:bg-emerald-900/40 dark:text-emerald-300">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  One person, one vote
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Once your ballot is submitted, your student profile is locked immediately to prevent duplicate voting.
                </p>
              </div>
            </div>
            <div className="flex gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1D4ED8]/10 text-[#1D4ED8] dark:bg-blue-900/40 dark:text-blue-300">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  Confidential ballot secrecy
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  Vote records store zero student names, emails, or ID numbers. Nobody—including administrators—can see how you voted.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </StudentLayout>
  );
}
