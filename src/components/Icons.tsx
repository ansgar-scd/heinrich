import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

export const IconReplay: React.FC<IconProps> = ({ className = '', size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25Zm-1.2 13.73V8.02c0-.61.67-.98 1.19-.66l6.1 3.98c.48.31.48 1.01 0 1.32l-6.1 3.98c-.52.32-1.19-.05-1.19-.66Z" />
  </svg>
);

export const IconArchiv: React.FC<IconProps> = ({ className = '', size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M4.5 3.75A2.25 2.25 0 0 0 2.25 6v2.25A2.25 2.25 0 0 0 4.5 10.5h3.75a2.25 2.25 0 0 0 2.25-2.25V6a2.25 2.25 0 0 0-2.25-2.25H4.5Zm9 0A2.25 2.25 0 0 0 11.25 6v2.25A2.25 2.25 0 0 0 13.5 10.5h6a2.25 2.25 0 0 0 2.25-2.25V6a2.25 2.25 0 0 0-2.25-2.25h-6ZM4.5 13.5a2.25 2.25 0 0 0-2.25 2.25V18A2.25 2.25 0 0 0 4.5 20.25h6A2.25 2.25 0 0 0 12.75 18v-2.25a2.25 2.25 0 0 0-2.25-2.25h-6Zm11.25 0a2.25 2.25 0 0 0-2.25 2.25V18a2.25 2.25 0 0 0 2.25 2.25h3.75A2.25 2.25 0 0 0 21.75 18v-2.25a2.25 2.25 0 0 0-2.25-2.25h-3.75Z" />
  </svg>
);

export const IconIdeen: React.FC<IconProps> = ({ className = '', size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M5.25 3A2.25 2.25 0 0 0 3 5.25v13.5A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V5.25A2.25 2.25 0 0 0 18.75 3H5.25Zm1.97 5.72a.75.75 0 0 1 1.06 0l.72.72 1.72-1.72a.75.75 0 1 1 1.06 1.06l-2.25 2.25a.75.75 0 0 1-1.06 0l-1.25-1.25a.75.75 0 0 1 0-1.06Zm5.78.28a.75.75 0 0 1 .75-.75h3.5a.75.75 0 0 1 0 1.5h-3.5A.75.75 0 0 1 13 9Zm-5.78 5.22a.75.75 0 0 1 1.06 0l.72.72 1.72-1.72a.75.75 0 1 1 1.06 1.06l-2.25 2.25a.75.75 0 0 1-1.06 0l-1.25-1.25a.75.75 0 0 1 0-1.06Zm5.78.78a.75.75 0 0 1 .75-.75h3.5a.75.75 0 0 1 0 1.5h-3.5a.75.75 0 0 1-.75-.75Z" />
  </svg>
);

export const IconQuiz: React.FC<IconProps> = ({ className = '', size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25Zm-.08 5.25c1.82 0 3.08 1.04 3.08 2.57 0 1.03-.52 1.74-1.46 2.31-.68.42-.91.74-.91 1.37v.2a.75.75 0 0 1-1.5 0v-.25c0-1.15.48-1.83 1.38-2.38.67-.41.95-.76.95-1.25 0-.69-.56-1.17-1.54-1.17-.86 0-1.44.44-1.63 1.13a.75.75 0 1 1-1.44-.41C9.24 8.27 10.35 7.5 11.92 7.5Zm.08 9.25a1.05 1.05 0 1 1 0-2.1 1.05 1.05 0 0 1 0 2.1Z" />
  </svg>
);

export const IconExport: React.FC<IconProps> = ({ className = '', size = 22 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 2.25a.75.75 0 0 1 .55.24l3.75 4a.75.75 0 1 1-1.1 1.02l-2.45-2.61v9.35a.75.75 0 0 1-1.5 0V4.9L8.8 7.51a.75.75 0 1 1-1.1-1.02l3.75-4a.75.75 0 0 1 .55-.24ZM4.5 11.25a2.25 2.25 0 0 0-2.25 2.25v5.25A2.25 2.25 0 0 0 4.5 21h15a2.25 2.25 0 0 0 2.25-2.25V13.5a2.25 2.25 0 0 0-2.25-2.25h-2.25a.75.75 0 0 0 0 1.5h2.25a.75.75 0 0 1 .75.75v5.25a.75.75 0 0 1-.75.75h-15a.75.75 0 0 1-.75-.75V13.5a.75.75 0 0 1 .75-.75h2.25a.75.75 0 0 0 0-1.5H4.5Z" />
  </svg>
);

export const IconPlay: React.FC<IconProps> = ({ className = '', size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M6.8 4.46c-.77-.47-1.8.08-1.8.99v13.1c0 .91 1.03 1.46 1.8.99l10.9-6.55c.75-.45.75-1.53 0-1.98L6.8 4.46Z" />
  </svg>
);

export const IconPause: React.FC<IconProps> = ({ className = '', size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M6.75 4.5A1.75 1.75 0 0 0 5 6.25v11.5c0 .97.78 1.75 1.75 1.75h2c.97 0 1.75-.78 1.75-1.75V6.25c0-.97-.78-1.75-1.75-1.75h-2Zm8.5 0a1.75 1.75 0 0 0-1.75 1.75v11.5c0 .97.78 1.75 1.75 1.75h2c.97 0 1.75-.78 1.75-1.75V6.25c0-.97-.78-1.75-1.75-1.75h-2Z" />
  </svg>
);

export const IconNext: React.FC<IconProps> = ({ className = '', size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M4.8 5.65c-.66-.42-1.55.05-1.55.84v11.02c0 .79.89 1.26 1.55.84l8.45-5.51a1 1 0 0 0 0-1.68L4.8 5.65Zm11.7-.15a1 1 0 0 0-1 1v11a1 1 0 0 0 2 0v-11a1 1 0 0 0-1-1Z" />
  </svg>
);

export const IconClose: React.FC<IconProps> = ({ className = '', size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" className={className} aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

export const IconSearch: React.FC<IconProps> = ({ className = '', size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className={className} aria-hidden="true">
    <circle cx="11" cy="11" r="7" />
    <path d="M20 20l-3.5-3.5" />
  </svg>
);

export const IconSliders: React.FC<IconProps> = ({ className = '', size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className} aria-hidden="true">
    <path d="M4 6h16M4 12h16M4 18h16" />
    <circle cx="9" cy="6" r="2.2" fill="currentColor" />
    <circle cx="15" cy="12" r="2.2" fill="currentColor" />
    <circle cx="10" cy="18" r="2.2" fill="currentColor" />
  </svg>
);

export const IconCheck: React.FC<IconProps> = ({ className = '', size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M5 13l4.5 4.5L19 7" />
  </svg>
);

export const IconChevronRight: React.FC<IconProps> = ({ className = '', size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M9 6l6 6-6 6" />
  </svg>
);

export const IconExternal: React.FC<IconProps> = ({ className = '', size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
    <path d="M14 4h6v6M10 14L20 4M20 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h5" />
  </svg>
);

export const IconDice: React.FC<IconProps> = ({ className = '', size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M5.25 3A2.25 2.25 0 0 0 3 5.25v13.5A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V5.25A2.25 2.25 0 0 0 18.75 3H5.25ZM8.5 9.75a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5Zm7 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5ZM12 13.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5Zm-3.5 3.5a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5Zm7 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5Z" />
  </svg>
);

export const IconGrid: React.FC<IconProps> = ({ className = '', size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <rect x="3" y="3" width="7.5" height="7.5" rx="2" />
    <rect x="13.5" y="3" width="7.5" height="7.5" rx="2" />
    <rect x="3" y="13.5" width="7.5" height="7.5" rx="2" />
    <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2" />
  </svg>
);

export const IconList: React.FC<IconProps> = ({ className = '', size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className={className} aria-hidden="true">
    <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />
  </svg>
);

export const IconSparkle: React.FC<IconProps> = ({ className = '', size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12 2l2.1 6.2L20.5 10l-6.4 1.8L12 18l-2.1-6.2L3.5 10l6.4-1.8L12 2Zm6.5 13 1 2.5 2.5 1-2.5 1-1 2.5-1-2.5-2.5-1 2.5-1 1-2.5Z" />
  </svg>
);
