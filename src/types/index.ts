export type UserRole = 'student' | 'admin';

export type ElectionStatus = 'draft' | 'active' | 'paused' | 'closed';

export type ThemeMode = 'light' | 'dark';

export interface Profile {
  id: string;
  username: string;
  email: string;
  full_name: string;
  student_id: string;
  department: string;
  role: UserRole;
  has_voted: boolean;
  voted_at: string | null;
  created_at: string;
}

export interface Position {
  id: string;
  title: string;
  description: string;
  max_votes: number;
  display_order: number;
  created_at: string;
}

export interface Candidate {
  id: string;
  full_name: string;
  faculty: string;
  position_id: string;
  manifesto: string;
  photo_url: string | null;
  created_at: string;
}

/**
 * Anonymous Vote record — intentionally omits any user_id or student_id
 * to enforce 100% Vote Privacy.
 */
export interface AnonymousVote {
  id: string;
  candidate_id: string;
  position_id: string;
  created_at: string;
}

export interface ElectionSettings {
  id: number;
  title: string;
  description: string;
  status: ElectionStatus;
  deadline: string;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  actor_id: string | null;
  actor_name: string;
  action: string;
  details: Record<string, string | number | boolean | null>;
  created_at: string;
}

export interface BallotSelection {
  position_id: string;
  candidate_id: string;
}

export interface BallotReceipt {
  receipt_code: string;
  submitted_at: string;
}

export interface CandidateResult {
  candidate: Candidate;
  votes: number;
  percentage: number;
}

export interface PositionResult {
  position: Position;
  totalVotes: number;
  candidates: CandidateResult[];
}

export interface CreateStudentInput {
  full_name: string;
  student_id: string;
  department: string;
  email?: string;
}

export interface UpdateStudentInput {
  id: string;
  full_name: string;
  student_id: string;
  department: string;
}

export interface CreateCandidateInput {
  full_name: string;
  faculty: string;
  position_id: string;
  manifesto: string;
  photo_url?: string | null;
  photo_file?: File | null;
}

export interface UpdateCandidateInput {
  id: string;
  full_name: string;
  faculty: string;
  position_id: string;
  manifesto: string;
  photo_url?: string | null;
  photo_file?: File | null;
}
