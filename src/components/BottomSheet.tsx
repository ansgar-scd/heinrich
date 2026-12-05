import React, { useEffect, useRef, useState } from 'react';
import { IconClose } from './Icons';

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
}

export const BottomSheet: React.FC<BottomSheetProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
}) => {
  const [dragY, setDragY] = useState(0);
  const startYRef = useRef<number | null>(null);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleTouchStart = (e: React.TouchEvent) => {
    startYRef.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (startYRef.current === null) return;
    const delta = e.touches[0].clientY - startYRef.current;
    if (delta > 0) {
      setDragY(delta);
    }
  };

  const handleTouchEnd = () => {
    if (dragY > 90) {
      setDragY(0);
      startYRef.current = null;
      onClose();
    } else {
      setDragY(0);
      startYRef.current = null;
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={title || 'Detailansicht'}
    >
      {/* Dimmed backdrop */}
      <button
        type="button"
        aria-label="Ansicht schließen"
        onClick={onClose}
        className="absolute inset-0 bg-[var(--backdrop-dim)] cursor-default"
      />

      {/* Sheet container */}
      <div
        ref={sheetRef}
        className="relative w-full max-w-[430px] max-h-[92dvh] flex flex-col rounded-t-[28px] liquid-glass-sheet animate-sheet-up overflow-hidden"
        style={{
          transform: dragY > 0 ? `translateY(${dragY}px)` : undefined,
          transition: dragY > 0 ? 'none' : 'transform 0.25s var(--ease-spring)',
          paddingBottom: 'calc(var(--safe-bottom) + 12px)',
        }}
      >
        {/* Grabber & swipe handle area */}
        <div
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="pt-2.5 pb-2 px-4 flex flex-col items-center shrink-0 cursor-grab active:cursor-grabbing"
        >
          <div className="w-9 h-[4.5px] rounded-full bg-[var(--text-tertiary)]/50 mb-2.5" />
          <div className="w-full flex items-center justify-between gap-2">
            <div className="min-w-0">
              {title && (
                <h2 className="text-[17px] font-semibold text-[var(--text-primary)] truncate">
                  {title}
                </h2>
              )}
              {subtitle && (
                <p className="text-[13px] text-[var(--text-secondary)] truncate">{subtitle}</p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Schließen"
              className="touch-target shrink-0 flex items-center justify-center rounded-full bg-[var(--bg-card-subtle)] text-[var(--text-primary)] active:scale-95 transition-transform"
              style={{ width: 36, height: 36, minWidth: 44, minHeight: 44 }}
            >
              <IconClose size={17} />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-4 pb-4">{children}</div>
      </div>
    </div>
  );
};
