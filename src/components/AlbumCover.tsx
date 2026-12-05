import React, { useState } from 'react';

interface AlbumCoverProps {
  src: string | null;
  alt: string;
  artist?: string;
  dominantColor?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'full';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AlbumCoverProps['size']>, string> = {
  xs: 'w-10 h-10 rounded-[9px]',
  sm: 'w-12 h-12 rounded-[10px]',
  md: 'w-16 h-16 rounded-[12px]',
  lg: 'w-28 h-28 rounded-[16px]',
  full: 'w-full aspect-square rounded-[18px]',
};

export const AlbumCover: React.FC<AlbumCoverProps> = ({
  src,
  alt,
  artist = '',
  dominantColor = '#2C2C32',
  size = 'sm',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);
  const initials = (artist || alt || '80')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => (Array.from(w)[0] || '').toUpperCase())
    .join('');

  if (!src || failed) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden flex items-center justify-center border border-[var(--border-hairline)] select-none ${SIZE_CLASSES[size]} ${className}`}
        style={{
          background: `radial-gradient(circle at 30% 25%, ${dominantColor}, #141418 85%)`,
        }}
        aria-label={alt}
      >
        <div className="w-[58%] h-[58%] rounded-full border border-white/20 flex items-center justify-center bg-black/25">
          <span className="text-[11px] font-semibold tracking-wider text-white/90">
            {initials || '80s'}
          </span>
        </div>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={`shrink-0 object-cover border border-[var(--border-hairline)] bg-[var(--bg-card-subtle)] ${SIZE_CLASSES[size]} ${className}`}
    />
  );
};
