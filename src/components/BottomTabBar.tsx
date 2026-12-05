import React from 'react';
import type { TabId } from '../types/data';
import { IconReplay, IconArchiv, IconIdeen, IconQuiz, IconExport } from './Icons';

interface BottomTabBarProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
}

const TABS: { id: TabId; label: string; Icon: React.FC<{ size?: number; className?: string }> }[] = [
  { id: 'replay', label: 'Replay', Icon: IconReplay },
  { id: 'archiv', label: 'Archiv', Icon: IconArchiv },
  { id: 'ideen', label: 'Ideen', Icon: IconIdeen },
  { id: 'quiz', label: 'Quiz', Icon: IconQuiz },
  { id: 'export', label: 'Export', Icon: IconExport },
];

export const BottomTabBar: React.FC<BottomTabBarProps> = ({ activeTab, onSelect }) => {
  return (
    <nav
      aria-label="Hauptnavigation"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] z-40 px-3 pt-1"
      style={{ paddingBottom: 'calc(var(--safe-bottom) + 10px)' }}
    >
      <div className="liquid-glass rounded-[28px] px-1.5 py-1.5 flex items-center justify-between">
        {TABS.map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-current={active ? 'page' : undefined}
              className={`touch-target flex-1 flex flex-col items-center justify-center gap-0.5 rounded-[22px] py-1 transition-colors duration-200 ${
                active
                  ? 'bg-[var(--accent-signal-soft)] text-[var(--accent-signal-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Icon size={21} />
              <span className="text-[11px] font-semibold leading-none tracking-[-0.01em]">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
