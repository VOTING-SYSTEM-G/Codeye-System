import type { UserRole } from '../types';

export interface AuthorizedIdentity {
  full_name: string;
  username: string;
  email: string;
  student_id: string;
  department: string;
  role: UserRole;
}

/**
 * Authorized Login Whitelist mapped internally to Supabase Auth emails.
 * Any name not on this whitelist is strictly rejected during authentication.
 */
export const AUTHORIZED_USERS: ReadonlyArray<AuthorizedIdentity> = [
  {
    full_name: 'Sacdia farax jimcalle',
    username: 'sacdia.farax',
    email: 'sacdia.farax@greenhope.edu',
    student_id: 'ADM-2026-001',
    department: 'Office of Electoral Governance',
    role: 'admin',
  },
  {
    full_name: 'Mahamed dalmar omar',
    username: 'mahamed.dalmar',
    email: 'mahamed.dalmar@greenhope.edu',
    student_id: 'GH-2026-014',
    department: 'Computer Science & IT',
    role: 'student',
  },
  {
    full_name: 'Sahra omar ahmed',
    username: 'sahra.omar',
    email: 'sahra.omar@greenhope.edu',
    student_id: 'GH-2026-028',
    department: 'Business Administration',
    role: 'student',
  },
  {
    full_name: 'Sayidali mahamed abukar',
    username: 'sayidali.mahamed',
    email: 'sayidali.mahamed@greenhope.edu',
    student_id: 'GH-2026-041',
    department: 'Medicine & Health Sciences',
    role: 'student',
  },
  {
    full_name: 'Dhaqane ahmed husein',
    username: 'dhaqane.ahmed',
    email: 'dhaqane.ahmed@greenhope.edu',
    student_id: 'GH-2026-053',
    department: 'Civil Engineering',
    role: 'student',
  },
];

export function normalizeLoginName(input: string): string {
  return input.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function slugifyUsername(fullName: string): string {
  const parts = normalizeLoginName(fullName).split(' ').filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]}.${parts[1]}`.replace(/[^a-z0-9.]/g, '');
  }
  return (parts[0] ?? 'student').replace(/[^a-z0-9.]/g, '');
}

export function findAuthorizedIdentity(fullName: string): AuthorizedIdentity | null {
  const normalized = normalizeLoginName(fullName);
  return (
    AUTHORIZED_USERS.find((entry) => normalizeLoginName(entry.full_name) === normalized) ?? null
  );
}

/**
 * Computes a salted SHA-256 hex digest using the browser Web Crypto API.
 * Used exclusively by the local preview persistence adapter when Supabase
 * environment variables are not configured.
 */
export async function computePasswordDigest(password: string, salt: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(`${salt}::${password}`);
  const buffer = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(buffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export function sanitizeImageUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return trimmed;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return trimmed;
  if (trimmed.startsWith('data:image/')) return trimmed;
  return null;
}

export function generateSafeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
