import { useState } from 'react';
import { sanitizeImageUrl } from '../lib/authWhitelist';

interface CandidateAvatarProps {
  name: string;
  photoUrl: string | null | undefined;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CandidateAvatarProps['size']>, string> = {
  sm: 'h-10 w-10 text-xs',
  md: 'h-14 w-14 text-sm',
  lg: 'h-24 w-24 text-xl',
  xl: 'aspect-square w-full text-4xl',
};

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'GU';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function CandidateAvatar({
  name,
  photoUrl,
  size = 'md',
  className = '',
}: CandidateAvatarProps) {
  const [hasError, setHasError] = useState(false);
  const safeSrc = sanitizeImageUrl(photoUrl);

  if (safeSrc && !hasError) {
    return (
      <div
        className={`relative overflow-hidden bg-slate-100 dark:bg-slate-800 ${SIZE_CLASSES[size]} ${className}`}
      >
        <img
          src={safeSrc}
          alt={`Portrait of ${name}`}
          referrerPolicy="no-referrer"
          onError={() => setHasError(true)}
          className="h-full w-full object-cover object-top"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={`Portrait placeholder for ${name}`}
      className={`flex items-center justify-center bg-[#0B6B2E] font-semibold tracking-wide text-white dark:bg-emerald-900 ${SIZE_CLASSES[size]} ${className}`}
    >
      {getInitials(name)}
    </div>
  );
}
