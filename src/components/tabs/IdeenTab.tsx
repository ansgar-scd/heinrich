import React, { useMemo, useRef, useState } from 'react';
import type { ArchivePost, RecommendationItem, RecommendationsData } from '../../types/data';
import type { AudioPlayerController } from '../../hooks/useAudioPlayer';
import { useChecklist } from '../../hooks/useChecklist';
import { AlbumCover } from '../AlbumCover';
import { BottomSheet } from '../BottomSheet';
import {
  IconCheck,
  IconDice,
  IconPlay,
  IconPause,
  IconSearch,
  IconClose,
  IconChevronRight,
} from '../Icons';
import { getGenreColor } from '../../utils/format';

interface IdeenTabProps {
  recommendations: RecommendationsData;
  postsById: Map<string, ArchivePost>;
  player: AudioPlayerController;
  onOpenPost: (post: ArchivePost) => void;
}

type StatusFilter = 'all' | 'open' | 'checked' | 'posted';
type SortMode = 'default' | 'alpha' | 'year' | 'genre' | 'random';

export const IdeenTab: React.FC<IdeenTabProps> = ({
  recommendations,
  postsById,
  player,
  onOpenPost,
}) => {
  const { checkedIds, isChecked, toggle, exportJson, importJson } = useChecklist();
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [randomSeed, setRandomSeed] = useState(1);
  const [query, setQuery] = useState('');
  const [rolledItem, setRolledItem] = useState<RecommendationItem | null>(null);
  const [importFeedback, setImportFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const items = recommendations.items;

  const doneCount = useMemo(() => {
    return items.filter((it) => isChecked(it.id) || Boolean(it.matchedVideoId)).length;
  }, [items, isChecked, checkedIds]);

  const progressPct = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0;

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = items.filter((it) => {
      const posted = Boolean(it.matchedVideoId);
      const checked = isChecked(it.id);
      if (filter === 'open' && (checked || posted)) return false;
      if (filter === 'checked' && !checked) return false;
      if (filter === 'posted' && !posted) return false;
      if (q) {
        const hay = `${it.artist} ${it.title} ${it.releaseYear || ''} ${it.subGenre}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const out = [...list];
    if (sortMode === 'alpha') {
      out.sort((a, b) => a.artist.localeCompare(b.artist, 'de') || a.title.localeCompare(b.title, 'de'));
    } else if (sortMode === 'year') {
      out.sort((a, b) => (a.releaseYear || 9999) - (b.releaseYear || 9999));
    } else if (sortMode === 'genre') {
      out.sort((a, b) => a.subGenre.localeCompare(b.subGenre, 'de') || a.artist.localeCompare(b.artist, 'de'));
    } else if (sortMode === 'random') {
      out.sort((a, b) => {
        const ha = ((a.id.charCodeAt(4) * 31 + randomSeed * 17) ^ a.title.charCodeAt(0)) % 997;
        const hb = ((b.id.charCodeAt(4) * 31 + randomSeed * 17) ^ b.title.charCodeAt(0)) % 997;
        return ha - hb;
      });
    }
    return out;
  }, [items, filter, sortMode, query, isChecked, checkedIds, randomSeed]);

  const playRec = (item: RecommendationItem) => {
    if (!item.previewUrl) return;
    player.playTrack({
      id: item.id,
      artist: item.artist,
      title: item.title,
      coverPath: item.coverPath,
      previewUrl: item.previewUrl,
      dominantColor: item.dominantColor,
    });
  };

  const handleRollDice = () => {
    const openItems = items.filter((it) => !isChecked(it.id) && !it.matchedVideoId);
    const pool = openItems.length > 0 ? openItems : items;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    if (pick) setRolledItem(pick);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = importJson(text);
    setImportFeedback(
      res.ok ? `${res.count} abgehakte Songs übernommen.` : 'Datei konnte nicht gelesen werden.'
    );
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="pt-1 space-y-3">
        <div className="flex items-end justify-between gap-2">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              100 Song-Empfehlungen
            </p>
            <h1 className="text-[31px] font-bold tracking-[-0.025em] text-[var(--text-primary)] leading-tight mt-0.5">
              Ideen
            </h1>
          </div>
          <span className="text-[14px] font-semibold tabular-nums text-[var(--text-secondary)] pb-1">
            {doneCount} von {items.length} abgehakt
          </span>
        </div>

        {/* Apple Reminders Progress Bar */}
        <div className="ios-card p-3.5 space-y-2.5">
          <div className="h-2 rounded-full bg-[var(--bg-card-subtle)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--accent-signal)] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <button
            type="button"
            onClick={handleRollDice}
            className="w-full min-h-[48px] rounded-[13px] bg-[var(--accent-signal)] text-white font-semibold text-[16px] flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
          >
            <IconDice size={19} />
            <span>Nächste Song-Idee würfeln</span>
          </button>
        </div>
      </header>

      {/* Search */}
      <div className="relative">
        <IconSearch
          size={17}
          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ideen durchsuchen …"
          aria-label="Song-Ideen durchsuchen"
          className="w-full min-h-[44px] pl-10 pr-10 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[16px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus:border-[var(--accent-signal)] outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Suche leeren"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-[var(--text-secondary)]"
          >
            <IconClose size={15} />
          </button>
        )}
      </div>

      {/* Filter Pills */}
      <div className="flex gap-1.5 overflow-x-auto no-scrollbar -mx-1 px-1">
        {(
          [
            ['all', 'Alle'],
            ['open', 'Offen'],
            ['checked', 'Abgehakt'],
            ['posted', 'Bereits gepostet'],
          ] as [StatusFilter, string][]
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`shrink-0 min-h-[38px] px-3.5 rounded-full text-[13px] font-semibold border transition-colors ${
              filter === key
                ? 'bg-[var(--accent-signal)] text-white border-transparent'
                : 'bg-[var(--bg-card)] text-[var(--text-primary)] border-[var(--border-hairline)]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Sort Bar */}
      <div className="flex items-center justify-between gap-2 text-[13px]">
        <span className="text-[var(--text-secondary)] tabular-nums">
          {filteredItems.length} Titel
        </span>
        <div className="flex items-center gap-1">
          {(
            [
              ['alpha', 'A–Z'],
              ['year', 'Jahr'],
              ['genre', 'Genre'],
              ['random', 'Zufällig'],
            ] as [SortMode, string][]
          ).map(([mode, label]) => (
            <button
              key={mode}
              type="button"
              onClick={() => {
                setSortMode(mode);
                if (mode === 'random') setRandomSeed((s) => s + 1);
              }}
              className={`min-h-[34px] px-2.5 rounded-lg text-[12px] font-semibold transition-colors ${
                sortMode === mode
                  ? 'bg-[var(--bg-card)] text-[var(--accent-signal-text)] border border-[var(--border-hairline)]'
                  : 'text-[var(--text-secondary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Checklist Rows (Apple Reminders style) */}
      {filteredItems.length === 0 ? (
        <div className="ios-card p-6 text-center space-y-2">
          <p className="text-[16px] font-semibold text-[var(--text-primary)]">
            Keine Songs in dieser Ansicht
          </p>
          <p className="text-[14px] text-[var(--text-secondary)]">
            {filter === 'posted'
              ? 'Sobald du einen Song dieser Liste auf TikTok veröffentlichst, wird er beim wöchentlichen Sync automatisch hier markiert.'
              : 'Wähle einen anderen Filter oder setze die Suche zurück.'}
          </p>
        </div>
      ) : (
        <div className="ios-card divide-y divide-[var(--border-hairline)] overflow-hidden">
          {filteredItems.map((item) => {
            const checked = isChecked(item.id);
            const matchedPost = item.matchedVideoId ? postsById.get(item.matchedVideoId) : null;
            const isPlaying = player.currentTrack?.id === item.id && player.isPlaying;

            return (
              <div key={item.id} className="px-2 py-2.5 flex items-center gap-2">
                {/* 44x44 iOS Circle Checkbox */}
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  aria-label={`${item.artist} – ${item.title} als erledigt markieren`}
                  onClick={() => toggle(item.id)}
                  className="touch-target shrink-0 flex items-center justify-center"
                >
                  <span
                    className={`w-[24px] h-[24px] rounded-full border-2 flex items-center justify-center transition-colors ${
                      checked
                        ? 'bg-[var(--accent-signal)] border-[var(--accent-signal)] text-white'
                        : 'border-[var(--border-strong)] bg-transparent'
                    }`}
                  >
                    {checked && <IconCheck size={14} />}
                  </span>
                </button>

                <AlbumCover
                  src={item.coverPath}
                  alt={`${item.artist} – ${item.title}`}
                  artist={item.artist}
                  dominantColor={item.dominantColor}
                  size="xs"
                />

                <div className="min-w-0 flex-1">
                  <p
                    className={`text-[15px] font-semibold truncate leading-snug ${
                      checked
                        ? 'line-through text-[var(--text-secondary)]'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {item.title}
                  </p>
                  <p className="text-[13px] text-[var(--text-secondary)] truncate leading-snug">
                    {item.artist}
                    {item.releaseYear ? ` · ${item.releaseYear}` : ''}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--text-secondary)]">
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: getGenreColor(item.subGenre) }}
                      />
                      {item.subGenre}
                    </span>

                    {matchedPost && (
                      <button
                        type="button"
                        onClick={() => onOpenPost(matchedPost)}
                        className="px-2 py-0.5 rounded-full text-[11px] font-semibold border inline-flex items-center gap-0.5"
                        style={{
                          color: 'var(--accent-gold)',
                          backgroundColor: 'var(--accent-gold-soft)',
                          borderColor: 'var(--accent-gold-border)',
                        }}
                      >
                        <span>Bereits gepostet</span>
                        <IconChevronRight size={11} />
                      </button>
                    )}
                  </div>
                </div>

                {item.previewUrl && (
                  <button
                    type="button"
                    onClick={() => playRec(item)}
                    aria-label={isPlaying ? 'Pausieren' : `${item.title} reinhören`}
                    className={`touch-target shrink-0 flex items-center justify-center rounded-full ${
                      isPlaying
                        ? 'bg-[var(--accent-signal)] text-white'
                        : 'bg-[var(--bg-card-subtle)] text-[var(--text-primary)]'
                    }`}
                  >
                    {isPlaying ? <IconPause size={15} /> : <IconPlay size={15} />}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Subtle Backup / Restore for Phone Switch */}
      <footer className="ios-card p-3.5 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-[var(--text-primary)]">
            Checklisten-Stand sichern
          </p>
          <p className="text-[12px] text-[var(--text-secondary)]">
            {importFeedback || 'Als JSON sichern oder auf neuem iPhone laden'}
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={exportJson}
            className="min-h-[38px] px-3 rounded-[10px] bg-[var(--bg-card-subtle)] text-[12px] font-semibold text-[var(--text-primary)]"
          >
            Sichern
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[38px] px-3 rounded-[10px] bg-[var(--bg-card-subtle)] text-[12px] font-semibold text-[var(--text-primary)]"
          >
            Laden
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </footer>

      {/* Dice Roll Preview Bottom Sheet */}
      <BottomSheet
        open={Boolean(rolledItem)}
        onClose={() => setRolledItem(null)}
        title="Deine nächste Song-Idee"
        subtitle={rolledItem?.subGenre}
      >
        {rolledItem && (
          <div className="space-y-5 pb-2 text-center flex flex-col items-center">
            <div className="w-[200px] shadow-md rounded-[18px] mt-1">
              <AlbumCover
                src={rolledItem.coverPath}
                alt={`${rolledItem.artist} – ${rolledItem.title}`}
                artist={rolledItem.artist}
                dominantColor={rolledItem.dominantColor}
                size="full"
              />
            </div>

            <div>
              <h3 className="font-editorial text-[24px] font-semibold text-[var(--text-primary)] leading-snug">
                {rolledItem.title}
              </h3>
              <p className="text-[16px] text-[var(--text-secondary)] mt-0.5">
                {rolledItem.artist}
                {rolledItem.releaseYear ? ` · ${rolledItem.releaseYear}` : ''}
              </p>
            </div>

            {rolledItem.previewUrl && (
              <button
                type="button"
                onClick={() => playRec(rolledItem)}
                className="w-full min-h-[50px] rounded-[14px] bg-[var(--accent-signal)] text-white font-semibold text-[16px] flex items-center justify-center gap-2"
              >
                {player.currentTrack?.id === rolledItem.id && player.isPlaying ? (
                  <>
                    <IconPause size={18} />
                    <span>Hörprobe pausieren</span>
                  </>
                ) : (
                  <>
                    <IconPlay size={18} />
                    <span>30s-Hörprobe abspielen</span>
                  </>
                )}
              </button>
            )}

            <div className="w-full grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={handleRollDice}
                className="min-h-[48px] rounded-[14px] bg-[var(--bg-card-subtle)] text-[var(--text-primary)] font-semibold text-[15px] inline-flex items-center justify-center gap-1.5"
              >
                <IconDice size={17} />
                <span>Neu würfeln</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!isChecked(rolledItem.id)) toggle(rolledItem.id);
                  setRolledItem(null);
                }}
                className="min-h-[48px] rounded-[14px] bg-[var(--bg-card)] border border-[var(--border-hairline)] text-[var(--text-primary)] font-semibold text-[15px] inline-flex items-center justify-center gap-1.5"
              >
                <IconCheck size={16} />
                <span>Abhaken</span>
              </button>
            </div>
          </div>
        )}
      </BottomSheet>
    </div>
  );
};
