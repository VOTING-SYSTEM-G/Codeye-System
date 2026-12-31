import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { CandidateAvatar } from '../../components/CandidateAvatar';
import { useAuth } from '../../context/AuthContext';
import {
  createCandidate,
  deleteCandidate,
  fetchCandidates,
  fetchPositions,
  updateCandidate,
} from '../../lib/dataService';
import type { Candidate, Position } from '../../types';
import { AdminLayout } from './AdminLayout';

export function AdminCandidatesPage() {
  const { user } = useAuth();
  const [positions, setPositions] = useState<Position[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editing, setEditing] = useState<Candidate | null>(null);
  const [fullName, setFullName] = useState('');
  const [faculty, setFaculty] = useState('');
  const [positionId, setPositionId] = useState('');
  const [manifesto, setManifesto] = useState('');
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Candidate | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [posData, candData] = await Promise.all([fetchPositions(), fetchCandidates()]);
      setPositions(posData);
      setCandidates(candData);
      if (posData.length > 0 && !positionId) {
        setPositionId(posData[0].id);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load candidates.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openCreateModal = () => {
    setModalMode('create');
    setEditing(null);
    setFullName('');
    setFaculty('');
    setPositionId(positions[0]?.id ?? '');
    setManifesto('');
    setPhotoFile(null);
    setPhotoPreview(null);
  };

  const openEditModal = (candidate: Candidate) => {
    setModalMode('edit');
    setEditing(candidate);
    setFullName(candidate.full_name);
    setFaculty(candidate.faculty);
    setPositionId(candidate.position_id);
    setManifesto(candidate.manifesto);
    setPhotoFile(null);
    setPhotoPreview(candidate.photo_url);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'error', text: 'Please select a valid image file.' });
      return;
    }
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result ?? ''));
    reader.readAsDataURL(file);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user) return;
    setSubmitting(true);
    setFeedback(null);

    try {
      if (modalMode === 'create') {
        await createCandidate(user, {
          full_name: fullName,
          faculty,
          position_id: positionId,
          manifesto,
          photo_file: photoFile,
          photo_url: photoPreview,
        });
        setFeedback({ type: 'success', text: 'Candidate added and recorded in Audit Logs.' });
      } else if (modalMode === 'edit' && editing) {
        await updateCandidate(user, {
          id: editing.id,
          full_name: fullName,
          faculty,
          position_id: positionId,
          manifesto,
          photo_file: photoFile,
          photo_url: photoFile ? null : editing.photo_url,
        });
        setFeedback({ type: 'success', text: 'Candidate profile updated.' });
      }
      setModalMode(null);
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save candidate.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteConfirmed = async () => {
    if (!user || !deleteTarget) return;
    setFeedback(null);
    try {
      await deleteCandidate(user, deleteTarget.id);
      setFeedback({
        type: 'success',
        text: `Removed candidate ${deleteTarget.full_name}.`,
      });
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to remove candidate.',
      });
      setDeleteTarget(null);
    }
  };

  return (
    <AdminLayout pageTitle="Manage Candidates">
      <div className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
              Candidate Management
            </h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Add, update, or remove candidates and upload portraits to the candidate-photos bucket.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-[#0B6B2E] px-4 py-2 text-sm font-semibold text-white whitespace-nowrap hover:bg-[#085022] dark:bg-emerald-700 dark:hover:bg-emerald-600"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Add Candidate</span>
          </button>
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

        {loading ? (
          <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
        ) : (
          <div className="space-y-8">
            {positions.map((position) => {
              const items = candidates.filter((c) => c.position_id === position.id);
              return (
                <section key={position.id} className="space-y-4">
                  <div className="border-b border-slate-200 pb-2.5 dark:border-slate-800">
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                      {position.title}
                    </h2>
                    <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {items.length} {items.length === 1 ? 'candidate' : 'candidates'}
                    </p>
                  </div>

                  {items.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-6 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                      No candidates registered yet for {position.title}.
                    </p>
                  ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                      {items.map((candidate) => (
                        <article
                          key={candidate.id}
                          className="flex gap-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                        >
                          <CandidateAvatar
                            name={candidate.full_name}
                            photoUrl={candidate.photo_url}
                            size="lg"
                            className="shrink-0 rounded-lg"
                          />
                          <div className="flex min-w-0 flex-1 flex-col">
                            <h3 className="truncate font-display text-base font-bold text-slate-900 dark:text-white">
                              {candidate.full_name}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {candidate.faculty}
                            </p>
                            <p className="mt-2 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                              {candidate.manifesto}
                            </p>
                            <div className="mt-3 flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => openEditModal(candidate)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(candidate)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-[#EF4444] hover:bg-red-50 dark:border-red-900/60 dark:text-red-400 dark:hover:bg-red-950/40"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Delete</span>
                              </button>
                            </div>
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

      {/* Add / Edit Candidate Modal */}
      {modalMode && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setModalMode(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 p-5 dark:border-slate-800">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                {modalMode === 'create' ? 'Add Candidate' : 'Edit Candidate'}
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
            <form onSubmit={handleSave} className="space-y-4 p-5">
              <div className="flex items-center gap-4">
                <CandidateAvatar
                  name={fullName || 'Candidate'}
                  photoUrl={photoPreview}
                  size="lg"
                  className="shrink-0 rounded-lg"
                />
                <div className="space-y-1.5">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800">
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Upload Photo</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    PNG, JPG, or WebP up to 4 MB. Stored in candidate-photos.
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#0B6B2E] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                    Faculty
                  </label>
                  <input
                    type="text"
                    required
                    value={faculty}
                    onChange={(e) => setFaculty(e.target.value)}
                    placeholder="Computer Science & IT"
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#0B6B2E] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Running Position
                </label>
                <select
                  value={positionId}
                  onChange={(e) => setPositionId(e.target.value)}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#0B6B2E] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                >
                  {positions.map((pos) => (
                    <option key={pos.id} value={pos.id}>
                      {pos.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Manifesto / Vision
                </label>
                <textarea
                  required
                  rows={4}
                  value={manifesto}
                  onChange={(e) => setManifesto(e.target.value)}
                  placeholder="Describe the candidate's platform and priorities for Green Hope University..."
                  className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm text-slate-900 focus:border-[#0B6B2E] focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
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
                  disabled={submitting}
                  className="cursor-pointer rounded-lg bg-[#0B6B2E] px-4 py-2 text-sm font-semibold text-white hover:bg-[#085022] disabled:opacity-60"
                >
                  {submitting ? 'Saving...' : 'Save Candidate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
          role="dialog"
          aria-modal="true"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              Remove candidate?
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Removing {deleteTarget.full_name} permanently deletes their profile and logs this action in Audit Logs.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="cursor-pointer rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirmed}
                className="cursor-pointer rounded-lg bg-[#EF4444] px-4 py-2 text-sm font-semibold text-white hover:bg-red-600"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
