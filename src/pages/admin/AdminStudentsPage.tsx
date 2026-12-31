import { useEffect, useState, type FormEvent } from 'react';
import {
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  createStudent,
  deleteStudent,
  downloadCsvFile,
  fetchStudents,
  resetStudentVoteStatus,
  updateStudent,
} from '../../lib/dataService';
import type { Profile } from '../../types';
import { AdminLayout } from './AdminLayout';

type VoteFilter = 'all' | 'voted' | 'pending';

export function AdminStudentsPage() {
  const { user } = useAuth();
  const [students, setStudents] = useState<Profile[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [voteFilter, setVoteFilter] = useState<VoteFilter>('all');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingStudent, setEditingStudent] = useState<Profile | null>(null);
  const [formName, setFormName] = useState('');
  const [formStudentId, setFormStudentId] = useState('');
  const [formDepartment, setFormDepartment] = useState('');
  const [formSubmitting, setFormSubmitting] = useState(false);

  const [confirmAction, setConfirmAction] = useState<{
    kind: 'delete' | 'reset';
    student: Profile;
  } | null>(null);

  const loadStudents = async () => {
    setLoading(true);
    try {
      const list = await fetchStudents();
      setStudents(list);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load student registry.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStudents();
  }, []);

  const filteredStudents = students.filter((student) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      student.full_name.toLowerCase().includes(q) ||
      student.student_id.toLowerCase().includes(q) ||
      student.department.toLowerCase().includes(q);
    const matchesStatus =
      voteFilter === 'all' ||
      (voteFilter === 'voted' && student.has_voted) ||
      (voteFilter === 'pending' && !student.has_voted);
    return matchesSearch && matchesStatus;
  });

  const openCreateModal = () => {
    setModalMode('create');
    setEditingStudent(null);
    setFormName('');
    setFormStudentId('');
    setFormDepartment('');
  };

  const openEditModal = (student: Profile) => {
    setModalMode('edit');
    setEditingStudent(student);
    setFormName(student.full_name);
    setFormStudentId(student.student_id);
    setFormDepartment(student.department);
  };

  const handleSaveStudent = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;
    setFormSubmitting(true);
    setFeedback(null);

    try {
      if (modalMode === 'create') {
        await createStudent(user, {
          full_name: formName,
          student_id: formStudentId,
          department: formDepartment,
        });
        setFeedback({ type: 'success', text: 'Student account added and logged to audit history.' });
      } else if (modalMode === 'edit' && editingStudent) {
        await updateStudent(user, {
          id: editingStudent.id,
          full_name: formName,
          student_id: formStudentId,
          department: formDepartment,
        });
        setFeedback({ type: 'success', text: 'Student profile updated.' });
      }
      setModalMode(null);
      await loadStudents();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save student record.',
      });
    } finally {
      setFormSubmitting(false);
    }
  };

  const handleConfirmAction = async () => {
    if (!user || !confirmAction) return;
    setFeedback(null);
    try {
      if (confirmAction.kind === 'delete') {
        await deleteStudent(user, confirmAction.student.id);
        setFeedback({
          type: 'success',
          text: `Removed ${confirmAction.student.full_name} from the registry.`,
        });
      } else {
        await resetStudentVoteStatus(user, confirmAction.student.id);
        setFeedback({
          type: 'success',
          text: `Voting status reset for ${confirmAction.student.full_name} (logged in Audit Logs).`,
        });
      }
      setConfirmAction(null);
      await loadStudents();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Action failed.',
      });
      setConfirmAction(null);
    }
  };

  const handleExportCsv = () => {
    downloadCsvFile(
      `green-hope-university-students-${new Date().toISOString().slice(0, 10)}.csv`,
      ['Full Name', 'Student ID', 'Email', 'Department', 'Voting Status', 'Voted At'],
      filteredStudents.map((s) => [
        s.full_name,
        s.student_id,
        s.email,
        s.department,
        s.has_voted ? 'Voted' : 'Not Voted',
        s.voted_at ?? '',
      ])
    );
  };

  return (
    <AdminLayout pageTitle="Manage Students">
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Student Registry
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
              {students.length} registered students · {students.filter((s) => s.has_voted).length} have voted
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0B6B2E] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap hover:bg-[#085022] dark:bg-emerald-700 dark:hover:bg-emerald-600"
            >
              <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Add Student</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role={feedback.type === 'error' ? 'alert' : 'status'}
            className={`rounded-lg border px-4 py-3 text-sm ${
              feedback.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300'
                : 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300'
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Toolbar */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, ID, or department"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#0B6B2E] focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          <div
            role="tablist"
            aria-label="Filter students by voting status"
            className="flex items-center gap-1 rounded-lg bg-slate-200/70 p-1 dark:bg-slate-800"
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'voted', label: 'Voted' },
                { id: 'pending', label: 'Not Voted' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={voteFilter === tab.id}
                onClick={() => setVoteFilter(tab.id)}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                  voteFilter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full min-w-[700px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <th className="px-5 py-3.5">Student Name</th>
                <th className="px-5 py-3.5">Student ID</th>
                <th className="px-5 py-3.5">Department</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
                    Loading student records...
                  </td>
                </tr>
              ) : filteredStudents.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-slate-500 dark:text-slate-400">
                    No matching students found.
                  </td>
                </tr>
              ) : (
                filteredStudents.map((student) => (
                  <tr
                    key={student.id}
                    className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  >
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900 dark:text-white">
                        {student.full_name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {student.email}
                      </p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700 tabular-nums dark:text-slate-300">
                      {student.student_id}
                    </td>
                    <td className="px-5 py-3.5 text-slate-700 dark:text-slate-300">
                      {student.department}
                    </td>
                    <td className="px-5 py-3.5">
                      <span
                        className={`text-xs font-semibold ${
                          student.has_voted
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {student.has_voted ? 'Voted' : 'Not Voted'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        {student.has_voted && (
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ kind: 'reset', student })}
                            title="Emergency reset voting status"
                            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-amber-200 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-50 dark:border-amber-900/60 dark:text-amber-300 dark:hover:bg-amber-950/40"
                          >
                            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Reset</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openEditModal(student)}
                          aria-label={`Edit ${student.full_name}`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmAction({ kind: 'delete', student })}
                          aria-label={`Delete ${student.full_name}`}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-red-200 text-[#EF4444] hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalMode(null)}
        >
          <div
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {modalMode === 'create' ? 'Add Student' : 'Edit Student'}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                aria-label="Close modal"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSaveStudent} className="space-y-4 p-5">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#0B6B2E] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Student ID
                </label>
                <input
                  type="text"
                  required
                  placeholder="GH-2026-099"
                  value={formStudentId}
                  onChange={(e) => setFormStudentId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm text-slate-900 focus:border-[#0B6B2E] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Department / Faculty
                </label>
                <input
                  type="text"
                  required
                  placeholder="Computer Science & IT"
                  value={formDepartment}
                  onChange={(e) => setFormDepartment(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#0B6B2E] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={formSubmitting}
                  className="cursor-pointer rounded-lg bg-[#0B6B2E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#085022] disabled:opacity-60"
                >
                  {formSubmitting ? 'Saving...' : 'Save Student'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmAction(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {confirmAction.kind === 'delete'
                ? 'Delete student account?'
                : 'Reset voting status?'}
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              {confirmAction.kind === 'delete'
                ? `This removes ${confirmAction.student.full_name} from the authorized voter registry and logs the action.`
                : `Emergency action: allows ${confirmAction.student.full_name} to cast a ballot again. Recorded permanently in Audit Logs.`}
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAction}
                className={`cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold text-white ${
                  confirmAction.kind === 'delete'
                    ? 'bg-[#EF4444] hover:bg-red-600'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                {confirmAction.kind === 'delete' ? 'Delete' : 'Reset Status'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
