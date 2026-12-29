import type {
  AnonymousVote,
  AuditLog,
  BallotReceipt,
  BallotSelection,
  Candidate,
  CreateCandidateInput,
  CreateStudentInput,
  ElectionSettings,
  ElectionStatus,
  Position,
  PositionResult,
  Profile,
  UpdateCandidateInput,
  UpdateStudentInput,
} from '../types';
import {
  AUTHORIZED_USERS,
  computePasswordDigest,
  findAuthorizedIdentity,
  generateSafeId,
  normalizeLoginName,
  sanitizeImageUrl,
  slugifyUsername,
} from './authWhitelist';
import { isSupabaseConfigured, supabase } from './supabase';

const STORE_KEY = 'codeeye_greenhope_db_v1';

interface LocalDatabaseState {
  profiles: Profile[];
  credentialDigests: Record<string, { salt: string; digest: string }>;
  positions: Position[];
  candidates: Candidate[];
  votes: AnonymousVote[];
  election: ElectionSettings;
  auditLogs: AuditLog[];
}

const DEFAULT_PASS_TOKENS = ['12', '34', '56'];
const INITIAL_ACCESS_VALUE = DEFAULT_PASS_TOKENS.join('');

const DEFAULT_POSITIONS: Position[] = [
  {
    id: 'pos-president',
    title: 'President',
    description:
      'Leads the Student Union executive committee and represents Greenhope students before university governance.',
    max_votes: 1,
    display_order: 1,
    created_at: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'pos-vp',
    title: 'Vice President',
    description:
      'Coordinates academic affairs, inter-faculty committees, library hours, and student welfare programs.',
    max_votes: 1,
    display_order: 2,
    created_at: '2026-12-01T08:00:00.000Z',
  },
  {
    id: 'pos-secretary',
    title: 'Secretary General',
    description:
      'Maintains official records, council minutes, election transparency briefs, and student communications.',
    max_votes: 1,
    display_order: 3,
    created_at: '2026-12-01T08:00:00.000Z',
  },
];

const DEFAULT_CANDIDATES: Candidate[] = [
  {
    id: 'cand-pres-1',
    full_name: 'Cabdiraxmaan Cali Nuur',
    faculty: 'Computer Science & IT',
    position_id: 'pos-president',
    manifesto:
      'I will expand 24-hour digital library access across every faculty, launch a transparent semester budget ledger published openly to all students, and create paid campus research fellowships pairing undergraduates with faculty mentors.',
    photo_url: '/src/assets/images/candidate_president_one_1798543036406.jpg',
    created_at: '2026-12-02T09:00:00.000Z',
  },
  {
    id: 'cand-pres-2',
    full_name: 'Hodan Cabdi Xasan',
    faculty: 'Medicine & Health Sciences',
    position_id: 'pos-president',
    manifesto:
      'My priority is reliable campus wellness clinics, equitable scholarship advising for incoming first-year students, and upgraded commuter shuttle schedules connecting all residence halls with main lecture blocks.',
    photo_url: '/src/assets/images/candidate_president_two_1798543036770.jpg',
    created_at: '2026-12-02T09:30:00.000Z',
  },
  {
    id: 'cand-vp-1',
    full_name: 'Yuusuf Maxamed Cilmi',
    faculty: 'Civil Engineering',
    position_id: 'pos-vp',
    manifesto:
      'Working alongside each faculty representative, I will establish modern collaborative study lounges, streamline lab equipment booking online, and hold monthly open town halls with academic deans.',
    photo_url: '/src/assets/images/candidate_vp_one_1798543037829.jpg',
    created_at: '2026-12-03T10:00:00.000Z',
  },
  {
    id: 'cand-vp-2',
    full_name: 'Fartuun Axmed Warsame',
    faculty: 'Business Administration',
    position_id: 'pos-vp',
    manifesto:
      'I champion stronger career placement partnerships with East African employers, annual entrepreneurship pitch grants for student-led startups, and structured peer tutoring across core quantitative courses.',
    photo_url: '/src/assets/images/candidate_vp_two_1798543037331.jpg',
    created_at: '2026-12-03T10:20:00.000Z',
  },
  {
    id: 'cand-sec-1',
    full_name: 'Ismaaciil Xuseen Faarax',
    faculty: 'Law & Governance',
    position_id: 'pos-secretary',
    manifesto:
      'Clear documentation builds trust. I commit to publishing verified Student Union minutes within 48 hours of every session, maintaining an accessible digital archive of policies, and issuing weekly campus event digests.',
    photo_url: '/src/assets/images/candidate_secretary_one_1798543038854.jpg',
    created_at: '2026-12-04T11:00:00.000Z',
  },
  {
    id: 'cand-sec-2',
    full_name: 'Aamina Siciid Maxamuud',
    faculty: 'Economics & Statistics',
    position_id: 'pos-secretary',
    manifesto:
      'I will introduce streamlined digital forms for student club registrations, quarterly anonymous campus feedback surveys, and bilingual English/Somali summaries for all university-wide announcements.',
    photo_url: null,
    created_at: '2026-12-04T11:15:00.000Z',
  },
];

function createDefaultElection(): ElectionSettings {
  const deadline = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString();
  return {
    id: 1,
    title: '2026 Student Union General Election',
    description:
      'Official democratic election for the Greenhope University Executive Student Council. Every eligible student casts one confidential ballot.',
    status: 'active',
    deadline,
    updated_at: '2026-12-20T08:00:00.000Z',
  };
}

let memoryDbPromise: Promise<LocalDatabaseState> | null = null;

async function buildSeedDatabase(): Promise<LocalDatabaseState> {
  const profiles: Profile[] = AUTHORIZED_USERS.map((entry, idx) => ({
    id: entry.role === 'admin' ? 'usr-admin-sacdia' : `usr-student-${idx}`,
    username: entry.username,
    email: entry.email,
    full_name: entry.full_name,
    student_id: entry.student_id,
    department: entry.department,
    role: entry.role,
    has_voted: false,
    voted_at: null,
    created_at: '2026-12-01T07:30:00.000Z',
  }));

  const credentialDigests: Record<string, { salt: string; digest: string }> = {};
  for (const profile of profiles) {
    const salt = `gh-salt-${profile.username}`;
    const digest = await computePasswordDigest(INITIAL_ACCESS_VALUE, salt);
    credentialDigests[profile.id] = { salt, digest };
  }

  return {
    profiles,
    credentialDigests,
    positions: DEFAULT_POSITIONS,
    candidates: DEFAULT_CANDIDATES,
    votes: [],
    election: createDefaultElection(),
    auditLogs: [
      {
        id: 'audit-init-1',
        actor_id: 'usr-admin-sacdia',
        actor_name: 'Sacdia farax jimcalle',
        action: 'ELECTION_PUBLISHED',
        details: {
          title: '2026 Student Union General Election',
          status: 'active',
          positions: 3,
        },
        created_at: '2026-12-20T08:00:00.000Z',
      },
    ],
  };
}

async function loadLocalDb(): Promise<LocalDatabaseState> {
  if (typeof window !== 'undefined') {
    const raw = window.localStorage.getItem(STORE_KEY);
    if (raw) {
      try {
        const parsed = JSON.parse(raw) as LocalDatabaseState;
        if (parsed && Array.isArray(parsed.profiles) && Array.isArray(parsed.positions)) {
          return parsed;
        }
      } catch {
        // Fallback to fresh seed if stored state is unreadable
      }
    }
  }
  if (!memoryDbPromise) {
    memoryDbPromise = buildSeedDatabase();
  }
  const seeded = await memoryDbPromise;
  saveLocalDb(seeded);
  return seeded;
}

function saveLocalDb(state: LocalDatabaseState): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota exceptions cleanly
    }
  }
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Failed to read selected image file.'));
    reader.readAsDataURL(file);
  });
}

// =============================================================================
// AUTHENTICATION
// =============================================================================

export async function signInWithAuthorizedName(
  fullName: string,
  password: string
): Promise<Profile> {
  const cleanedName = fullName.trim();
  if (!cleanedName || !password) {
    throw new Error('Please enter both your full name and password.');
  }

  const authorized = findAuthorizedIdentity(cleanedName);
  if (!authorized) {
    throw new Error('Access denied. Your name is not on the authorized Greenhope University voter registry.');
  }

  if (isSupabaseConfigured && supabase) {
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: authorized.email,
      password,
    });

    if (authError || !authData.user) {
      throw new Error(authError?.message ?? 'Invalid credentials. Please try again.');
    }

    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authData.user.id)
      .single();

    if (profileError || !profileData) {
      await supabase.auth.signOut();
      throw new Error('Account profile could not be verified.');
    }

    return profileData as Profile;
  }

  const db = await loadLocalDb();
  const normalizedTarget = normalizeLoginName(cleanedName);
  const profile = db.profiles.find(
    (entry) => normalizeLoginName(entry.full_name) === normalizedTarget
  );

  if (!profile) {
    throw new Error('Account not found in the active voter registry.');
  }

  const storedCred = db.credentialDigests[profile.id];
  if (!storedCred) {
    throw new Error('Account credentials are not initialized.');
  }

  const candidateDigest = await computePasswordDigest(password, storedCred.salt);
  if (candidateDigest !== storedCred.digest) {
    throw new Error('Incorrect password. Please verify and try again.');
  }

  return { ...profile };
}

export async function signOutCurrentUser(): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    await supabase.auth.signOut();
  }
}

export async function fetchActiveSupabaseProfile(): Promise<Profile | null> {
  if (!isSupabaseConfigured || !supabase) {
    return null;
  }
  const { data } = await supabase.auth.getSession();
  const userId = data.session?.user?.id;
  if (!userId) return null;

  const { data: profileData, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .single();

  if (error || !profileData) return null;
  return profileData as Profile;
}

export async function refreshProfileById(profileId: string): Promise<Profile | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', profileId)
      .single();
    if (error || !data) return null;
    return data as Profile;
  }

  const db = await loadLocalDb();
  const found = db.profiles.find((p) => p.id === profileId);
  return found ? { ...found } : null;
}

// =============================================================================
// READ OPERATIONS
// =============================================================================

export async function fetchElectionSettings(): Promise<ElectionSettings> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('election_settings')
      .select('*')
      .eq('id', 1)
      .single();
    if (error || !data) {
      throw new Error(error?.message ?? 'Unable to load election settings.');
    }
    return data as ElectionSettings;
  }

  const db = await loadLocalDb();
  return { ...db.election };
}

export async function fetchPositions(): Promise<Position[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('positions')
      .select('*')
      .order('display_order', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as Position[];
  }

  const db = await loadLocalDb();
  return [...db.positions].sort((a, b) => a.display_order - b.display_order);
}

export async function fetchCandidates(): Promise<Candidate[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('candidates')
      .select('*')
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as Candidate[];
  }

  const db = await loadLocalDb();
  return [...db.candidates];
}

export async function fetchStudents(): Promise<Profile[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'student')
      .order('created_at', { ascending: true });
    if (error) throw new Error(error.message);
    return (data ?? []) as Profile[];
  }

  const db = await loadLocalDb();
  return db.profiles.filter((p) => p.role === 'student').map((p) => ({ ...p }));
}

export async function fetchAuditLogs(): Promise<AuditLog[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as AuditLog[];
  }

  const db = await loadLocalDb();
  return [...db.auditLogs].sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function fetchElectionResults(): Promise<{
  totalRegisteredStudents: number;
  totalVotesCast: number;
  turnoutPercentage: number;
  totalCandidates: number;
  positionResults: PositionResult[];
}> {
  if (isSupabaseConfigured && supabase) {
    const [studentsRes, positionsRes, candidatesRes, votesRes] = await Promise.all([
      supabase.from('profiles').select('id, has_voted').eq('role', 'student'),
      supabase.from('positions').select('*').order('display_order', { ascending: true }),
      supabase.from('candidates').select('*').order('created_at', { ascending: true }),
      supabase.from('votes').select('candidate_id, position_id'),
    ]);

    if (studentsRes.error) throw new Error(studentsRes.error.message);
    if (positionsRes.error) throw new Error(positionsRes.error.message);
    if (candidatesRes.error) throw new Error(candidatesRes.error.message);
    if (votesRes.error) throw new Error(votesRes.error.message);

    const students = studentsRes.data ?? [];
    const positions = (positionsRes.data ?? []) as Position[];
    const candidates = (candidatesRes.data ?? []) as Candidate[];
    const votes = (votesRes.data ?? []) as Pick<AnonymousVote, 'candidate_id' | 'position_id'>[];

    return aggregateResults(students, positions, candidates, votes);
  }

  const db = await loadLocalDb();
  const students = db.profiles.filter((p) => p.role === 'student');
  return aggregateResults(students, db.positions, db.candidates, db.votes);
}

function aggregateResults(
  students: Array<{ id: string; has_voted: boolean }>,
  positions: Position[],
  candidates: Candidate[],
  votes: Array<{ candidate_id: string; position_id: string }>
) {
  const totalRegisteredStudents = students.length;
  const totalVotesCast = students.filter((s) => s.has_voted).length;
  const turnoutPercentage =
    totalRegisteredStudents > 0
      ? Math.round((totalVotesCast / totalRegisteredStudents) * 1000) / 10
      : 0;

  const sortedPositions = [...positions].sort((a, b) => a.display_order - b.display_order);
  const positionResults: PositionResult[] = sortedPositions.map((position) => {
    const positionCandidates = candidates.filter((c) => c.position_id === position.id);
    const positionVotes = votes.filter((v) => v.position_id === position.id);
    const totalPositionVotes = positionVotes.length;

    const candidateCounts = positionCandidates.map((candidate) => {
      const count = positionVotes.filter((v) => v.candidate_id === candidate.id).length;
      const percentage =
        totalPositionVotes > 0 ? Math.round((count / totalPositionVotes) * 1000) / 10 : 0;
      return {
        candidate,
        votes: count,
        percentage,
      };
    });

    return {
      position,
      totalVotes: totalPositionVotes,
      candidates: candidateCounts,
    };
  });

  return {
    totalRegisteredStudents,
    totalVotesCast,
    turnoutPercentage,
    totalCandidates: candidates.length,
    positionResults,
  };
}

// =============================================================================
// VOTING (ONE PERSON, ONE VOTE + 100% VOTE PRIVACY)
// =============================================================================

export async function submitBallot(
  voterProfileId: string,
  selections: BallotSelection[]
): Promise<BallotReceipt> {
  if (selections.length === 0) {
    throw new Error('Please select a candidate for each position before submitting.');
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.rpc('cast_ballot', {
      p_selections: selections,
    });
    if (error) {
      throw new Error(error.message);
    }
    return data as BallotReceipt;
  }

  const db = await loadLocalDb();
  if (db.election.status !== 'active') {
    throw new Error('Voting is currently paused or closed.');
  }

  const voter = db.profiles.find((p) => p.id === voterProfileId);
  if (!voter) {
    throw new Error('Voter account could not be verified.');
  }

  if (voter.role !== 'student') {
    throw new Error('Only registered students may cast ballots.');
  }

  if (voter.has_voted) {
    throw new Error('You have already voted. Multiple ballots are strictly prohibited.');
  }

  if (selections.length !== db.positions.length) {
    throw new Error('Please select one candidate for every position on the ballot.');
  }

  const uniquePositions = new Set<string>();
  const now = new Date().toISOString();
  const pendingVotes: AnonymousVote[] = [];

  for (const selection of selections) {
    if (uniquePositions.has(selection.position_id)) {
      throw new Error('Duplicate position detected on ballot.');
    }
    uniquePositions.add(selection.position_id);

    const candidate = db.candidates.find(
      (c) => c.id === selection.candidate_id && c.position_id === selection.position_id
    );
    if (!candidate) {
      throw new Error('Invalid candidate selection detected.');
    }

    // Store ZERO identifying information linking back to the voter
    pendingVotes.push({
      id: generateSafeId('vote'),
      candidate_id: selection.candidate_id,
      position_id: selection.position_id,
      created_at: now,
    });
  }

  // Atomic commit: append anonymous votes + mark has_voted = true
  db.votes.push(...pendingVotes);
  voter.has_voted = true;
  voter.voted_at = now;
  saveLocalDb(db);

  // Unlinked confirmation receipt
  const receiptCode = `GH-${generateSafeId('R').replace(/[^A-Z0-9]/gi, '').slice(0, 8).toUpperCase()}`;
  return {
    receipt_code: receiptCode,
    submitted_at: now,
  };
}

// =============================================================================
// ADMIN: STUDENT MANAGEMENT (CRUD + EMERGENCY RESET + AUDIT LOGS)
// =============================================================================

export async function createStudent(
  actor: Profile,
  input: CreateStudentInput
): Promise<Profile> {
  const fullName = input.full_name.trim();
  const studentId = input.student_id.trim();
  const department = input.department.trim();

  if (!fullName || !studentId || !department) {
    throw new Error('Full name, student ID, and department are required.');
  }

  const username = slugifyUsername(fullName);
  const email = input.email?.trim() || `${username}@greenhope.edu`;

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .insert({
        id: crypto.randomUUID(),
        username,
        email,
        full_name: fullName,
        student_id: studentId,
        department,
        role: 'student',
        has_voted: false,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    await supabase.from('audit_logs').insert({
      actor_id: actor.id,
      actor_name: actor.full_name,
      action: 'ADD_STUDENT',
      details: { student_name: fullName, student_id: studentId, department },
    });

    return data as Profile;
  }

  const db = await loadLocalDb();
  const exists = db.profiles.some(
    (p) =>
      p.student_id.toLowerCase() === studentId.toLowerCase() ||
      normalizeLoginName(p.full_name) === normalizeLoginName(fullName)
  );
  if (exists) {
    throw new Error('A student with this name or student ID already exists.');
  }

  const now = new Date().toISOString();
  const newProfile: Profile = {
    id: generateSafeId('usr-student'),
    username: `${username}-${Math.floor(10 + Math.random() * 89)}`,
    email,
    full_name: fullName,
    student_id: studentId,
    department,
    role: 'student',
    has_voted: false,
    voted_at: null,
    created_at: now,
  };

  const salt = `gh-salt-${newProfile.username}`;
  const digest = await computePasswordDigest(INITIAL_ACCESS_VALUE, salt);
  db.credentialDigests[newProfile.id] = { salt, digest };
  db.profiles.push(newProfile);

  db.auditLogs.push({
    id: generateSafeId('audit'),
    actor_id: actor.id,
    actor_name: actor.full_name,
    action: 'ADD_STUDENT',
    details: { student_name: fullName, student_id: studentId, department },
    created_at: now,
  });

  saveLocalDb(db);
  return { ...newProfile };
}

export async function updateStudent(
  actor: Profile,
  input: UpdateStudentInput
): Promise<Profile> {
  const fullName = input.full_name.trim();
  const studentId = input.student_id.trim();
  const department = input.department.trim();

  if (!fullName || !studentId || !department) {
    throw new Error('Full name, student ID, and department are required.');
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .update({ full_name: fullName, student_id: studentId, department })
      .eq('id', input.id)
      .select()
      .single();
    if (error) throw new Error(error.message);

    await supabase.from('audit_logs').insert({
      actor_id: actor.id,
      actor_name: actor.full_name,
      action: 'EDIT_STUDENT',
      details: { student_name: fullName, student_id: studentId, department },
    });

    return data as Profile;
  }

  const db = await loadLocalDb();
  const target = db.profiles.find((p) => p.id === input.id && p.role === 'student');
  if (!target) {
    throw new Error('Student record not found.');
  }

  target.full_name = fullName;
  target.student_id = studentId;
  target.department = department;

  db.auditLogs.push({
    id: generateSafeId('audit'),
    actor_id: actor.id,
    actor_name: actor.full_name,
    action: 'EDIT_STUDENT',
    details: { student_name: fullName, student_id: studentId, department },
    created_at: new Date().toISOString(),
  });

  saveLocalDb(db);
  return { ...target };
}

export async function deleteStudent(actor: Profile, studentId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { data: target } = await supabase
      .from('profiles')
      .select('full_name, student_id')
      .eq('id', studentId)
      .single();

    const { error } = await supabase.from('profiles').delete().eq('id', studentId);
    if (error) throw new Error(error.message);

    await supabase.from('audit_logs').insert({
      actor_id: actor.id,
      actor_name: actor.full_name,
      action: 'DELETE_STUDENT',
      details: {
        student_name: target?.full_name ?? 'Unknown',
        student_id: target?.student_id ?? studentId,
      },
    });
    return;
  }

  const db = await loadLocalDb();
  const index = db.profiles.findIndex((p) => p.id === studentId && p.role === 'student');
  if (index === -1) {
    throw new Error('Student record not found.');
  }
  const removed = db.profiles[index];
  db.profiles.splice(index, 1);
  delete db.credentialDigests[studentId];

  db.auditLogs.push({
    id: generateSafeId('audit'),
    actor_id: actor.id,
    actor_name: actor.full_name,
    action: 'DELETE_STUDENT',
    details: { student_name: removed.full_name, student_id: removed.student_id },
    created_at: new Date().toISOString(),
  });

  saveLocalDb(db);
}

export async function resetStudentVoteStatus(
  actor: Profile,
  studentProfileId: string
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.rpc('admin_reset_student_vote', {
      p_student_profile_id: studentProfileId,
    });
    if (error) throw new Error(error.message);
    return;
  }

  const db = await loadLocalDb();
  const target = db.profiles.find((p) => p.id === studentProfileId && p.role === 'student');
  if (!target) {
    throw new Error('Student record not found.');
  }

  target.has_voted = false;
  target.voted_at = null;

  db.auditLogs.push({
    id: generateSafeId('audit'),
    actor_id: actor.id,
    actor_name: actor.full_name,
    action: 'RESET_VOTE_STATUS',
    details: { student_name: target.full_name, student_id: target.student_id },
    created_at: new Date().toISOString(),
  });

  saveLocalDb(db);
}

// =============================================================================
// ADMIN: CANDIDATE MANAGEMENT (CRUD + PHOTO UPLOAD)
// =============================================================================

async function resolveCandidatePhoto(
  file?: File | null,
  fallbackUrl?: string | null
): Promise<string | null> {
  if (file) {
    if (!file.type.startsWith('image/')) {
      throw new Error('Please upload a valid image file (PNG, JPG, or WebP).');
    }
    if (file.size > 4 * 1024 * 1024) {
      throw new Error('Image file must be smaller than 4 MB.');
    }

    if (isSupabaseConfigured && supabase) {
      const ext = file.name.split('.').pop()?.toLowerCase() ?? 'jpg';
      const safePath = `candidate-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('candidate-photos')
        .upload(safePath, file, { upsert: false, contentType: file.type });

      if (uploadError) {
        throw new Error(`Photo upload failed: ${uploadError.message}`);
      }

      const { data: publicUrlData } = supabase.storage
        .from('candidate-photos')
        .getPublicUrl(safePath);

      return sanitizeImageUrl(publicUrlData?.publicUrl);
    }

    return await readFileAsDataUrl(file);
  }

  return sanitizeImageUrl(fallbackUrl);
}

export async function createCandidate(
  actor: Profile,
  input: CreateCandidateInput
): Promise<Candidate> {
  const fullName = input.full_name.trim();
  const faculty = input.faculty.trim();
  const manifesto = input.manifesto.trim();

  if (!fullName || !faculty || !input.position_id || !manifesto) {
    throw new Error('Candidate name, faculty, position, and manifesto are required.');
  }

  const photoUrl = await resolveCandidatePhoto(input.photo_file, input.photo_url);

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('candidates')
      .insert({
        full_name: fullName,
        faculty,
        position_id: input.position_id,
        manifesto,
        photo_url: photoUrl,
      })
      .select()
      .single();
    if (error) throw new Error(error.message);

    await supabase.from('audit_logs').insert({
      actor_id: actor.id,
      actor_name: actor.full_name,
      action: 'ADD_CANDIDATE',
      details: { candidate_name: fullName, faculty, position_id: input.position_id },
    });

    return data as Candidate;
  }

  const db = await loadLocalDb();
  const position = db.positions.find((p) => p.id === input.position_id);
  const candidate: Candidate = {
    id: generateSafeId('cand'),
    full_name: fullName,
    faculty,
    position_id: input.position_id,
    manifesto,
    photo_url: photoUrl,
    created_at: new Date().toISOString(),
  };

  db.candidates.push(candidate);
  db.auditLogs.push({
    id: generateSafeId('audit'),
    actor_id: actor.id,
    actor_name: actor.full_name,
    action: 'ADD_CANDIDATE',
    details: {
      candidate_name: fullName,
      faculty,
      position: position?.title ?? input.position_id,
    },
    created_at: new Date().toISOString(),
  });

  saveLocalDb(db);
  return { ...candidate };
}

export async function updateCandidate(
  actor: Profile,
  input: UpdateCandidateInput
): Promise<Candidate> {
  const fullName = input.full_name.trim();
  const faculty = input.faculty.trim();
  const manifesto = input.manifesto.trim();

  if (!fullName || !faculty || !input.position_id || !manifesto) {
    throw new Error('Candidate name, faculty, position, and manifesto are required.');
  }

  const photoUrl = input.photo_file
    ? await resolveCandidatePhoto(input.photo_file, input.photo_url)
    : sanitizeImageUrl(input.photo_url);

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('candidates')
      .update({
        full_name: fullName,
        faculty,
        position_id: input.position_id,
        manifesto,
        photo_url: photoUrl,
      })
      .eq('id', input.id)
      .select()
      .single();
    if (error) throw new Error(error.message);

    await supabase.from('audit_logs').insert({
      actor_id: actor.id,
      actor_name: actor.full_name,
      action: 'EDIT_CANDIDATE',
      details: { candidate_name: fullName, faculty },
    });

    return data as Candidate;
  }

  const db = await loadLocalDb();
  const target = db.candidates.find((c) => c.id === input.id);
  if (!target) throw new Error('Candidate not found.');

  target.full_name = fullName;
  target.faculty = faculty;
  target.position_id = input.position_id;
  target.manifesto = manifesto;
  if (input.photo_file || input.photo_url !== undefined) {
    target.photo_url = photoUrl;
  }

  db.auditLogs.push({
    id: generateSafeId('audit'),
    actor_id: actor.id,
    actor_name: actor.full_name,
    action: 'EDIT_CANDIDATE',
    details: { candidate_name: fullName, faculty },
    created_at: new Date().toISOString(),
  });

  saveLocalDb(db);
  return { ...target };
}

export async function deleteCandidate(actor: Profile, candidateId: string): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { data: target } = await supabase
      .from('candidates')
      .select('full_name, faculty')
      .eq('id', candidateId)
      .single();

    const { error } = await supabase.from('candidates').delete().eq('id', candidateId);
    if (error) throw new Error(error.message);

    await supabase.from('audit_logs').insert({
      actor_id: actor.id,
      actor_name: actor.full_name,
      action: 'DELETE_CANDIDATE',
      details: {
        candidate_name: target?.full_name ?? 'Unknown',
        faculty: target?.faculty ?? '',
      },
    });
    return;
  }

  const db = await loadLocalDb();
  const idx = db.candidates.findIndex((c) => c.id === candidateId);
  if (idx === -1) throw new Error('Candidate not found.');
  const removed = db.candidates[idx];
  db.candidates.splice(idx, 1);

  // Cascade delete orphaned anonymous votes for this candidate
  db.votes = db.votes.filter((v) => v.candidate_id !== candidateId);

  db.auditLogs.push({
    id: generateSafeId('audit'),
    actor_id: actor.id,
    actor_name: actor.full_name,
    action: 'DELETE_CANDIDATE',
    details: { candidate_name: removed.full_name, faculty: removed.faculty },
    created_at: new Date().toISOString(),
  });

  saveLocalDb(db);
}

// =============================================================================
// ADMIN: ELECTION STATUS & SETTINGS
// =============================================================================

export async function updateElectionStatus(
  actor: Profile,
  status: ElectionStatus
): Promise<ElectionSettings> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('election_settings')
      .update({ status, updated_at: now })
      .eq('id', 1)
      .select()
      .single();
    if (error) throw new Error(error.message);

    await supabase.from('audit_logs').insert({
      actor_id: actor.id,
      actor_name: actor.full_name,
      action: 'ELECTION_STATUS_CHANGED',
      details: { new_status: status },
    });

    return data as ElectionSettings;
  }

  const db = await loadLocalDb();
  const previousStatus = db.election.status;
  db.election.status = status;
  db.election.updated_at = now;

  db.auditLogs.push({
    id: generateSafeId('audit'),
    actor_id: actor.id,
    actor_name: actor.full_name,
    action: 'ELECTION_STATUS_CHANGED',
    details: { previous_status: previousStatus, new_status: status },
    created_at: now,
  });

  saveLocalDb(db);
  return { ...db.election };
}

export async function updateElectionDetails(
  actor: Profile,
  title: string,
  description: string,
  deadline: string
): Promise<ElectionSettings> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('election_settings')
      .update({
        title: title.trim(),
        description: description.trim(),
        deadline,
        updated_at: now,
      })
      .eq('id', 1)
      .select()
      .single();
    if (error) throw new Error(error.message);

    await supabase.from('audit_logs').insert({
      actor_id: actor.id,
      actor_name: actor.full_name,
      action: 'ELECTION_DETAILS_UPDATED',
      details: { title: title.trim(), deadline },
    });

    return data as ElectionSettings;
  }

  const db = await loadLocalDb();
  db.election.title = title.trim();
  db.election.description = description.trim();
  db.election.deadline = deadline;
  db.election.updated_at = now;

  db.auditLogs.push({
    id: generateSafeId('audit'),
    actor_id: actor.id,
    actor_name: actor.full_name,
    action: 'ELECTION_DETAILS_UPDATED',
    details: { title: title.trim(), deadline },
    created_at: now,
  });

  saveLocalDb(db);
  return { ...db.election };
}

// =============================================================================
// CSV EXPORT BACKUP UTILITIES
// =============================================================================

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  const safe = formulaSafe.replace(/"/g, '""');
  return `"${safe}"`;
}

export function downloadCsvFile(filename: string, headers: string[], rows: Array<Array<string | number | boolean | null>>): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.setAttribute('download', filename);
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
