import React, { useCallback, useMemo, useState } from 'react';
import type { ArchiveData, ArchivePost } from '../../types/data';
import type { AudioPlayerController } from '../../hooks/useAudioPlayer';
import { useLocalStorage } from '../../hooks/useLocalStorage';
import { AlbumCover } from '../AlbumCover';
import { SegmentedControl } from '../SegmentedControl';
import { IconPlay, IconPause, IconChevronRight } from '../Icons';
import { extractQuoteTwoSentences, formatNumber } from '../../utils/format';

interface QuizTabProps {
  archive: ArchiveData;
  player: AudioPlayerController;
  onOpenPost: (post: ArchivePost) => void;
}

type QuizMode = 'quote' | 'duel';

function pickRandom<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

export const QuizTab: React.FC<QuizTabProps> = ({ archive, player, onOpenPost }) => {
  const [mode, setMode] = useState<QuizMode>('quote');
  const [quoteBest, setQuoteBest] = useLocalStorage<number>('heinrich80er_quiz_quote_best', 0);
  const [duelBest, setDuelBest] = useLocalStorage<number>('heinrich80er_quiz_duel_best', 0);

  // Eligible posts with good stories & covers
  const eligiblePosts = useMemo(() => {
    const seen = new Set<string>();
    return archive.posts.filter((p) => {
      if (seen.has(p.canonicalKey)) return false;
      if (!p.story || p.story.length < 90 || !p.coverPath) return false;
      seen.add(p.canonicalKey);
      return true;
    });
  }, [archive.posts]);

  // Quote Quiz State
  const makeQuoteRound = useCallback(() => {
    const picked = pickRandom(eligiblePosts, 4);
    const target = picked[0];
    const options = pickRandom(picked, 4);
    return { target, options };
  }, [eligiblePosts]);

  const [quoteRound, setQuoteRound] = useState(() => makeQuoteRound());
  const [quotePickedId, setQuotePickedId] = useState<string | null>(null);
  const [quoteStreak, setQuoteStreak] = useState(0);

  // Community Duel State
  const makeDuelRound = useCallback(() => {
    const metric: 'shares' | 'saves' = Math.random() > 0.5 ? 'shares' : 'saves';
    let pair = pickRandom(eligiblePosts, 2);
    // Avoid exact ties
    for (let tries = 0; tries < 8; tries++) {
      if (pair[0] && pair[1] && pair[0].metrics[metric] !== pair[1].metrics[metric]) break;
      pair = pickRandom(eligiblePosts, 2);
    }
    return { a: pair[0], b: pair[1], metric };
  }, [eligiblePosts]);

  const [duelRound, setDuelRound] = useState(() => makeDuelRound());
  const [duelPickedId, setDuelPickedId] = useState<string | null>(null);
  const [duelStreak, setDuelStreak] = useState(0);

  const handleQuoteAnswer = (videoId: string) => {
    if (quotePickedId) return;
    setQuotePickedId(videoId);
    if (videoId === quoteRound.target.videoId) {
      const next = quoteStreak + 1;
      setQuoteStreak(next);
      if (next > quoteBest) setQuoteBest(next);
    } else {
      setQuoteStreak(0);
    }
  };

  const nextQuote = () => {
    setQuotePickedId(null);
    setQuoteRound(makeQuoteRound());
  };

  const handleDuelAnswer = (chosen: ArchivePost) => {
    if (duelPickedId) return;
    setDuelPickedId(chosen.videoId);
    const other = chosen.videoId === duelRound.a.videoId ? duelRound.b : duelRound.a;
    const won = chosen.metrics[duelRound.metric] >= other.metrics[duelRound.metric];
    if (won) {
      const next = duelStreak + 1;
      setDuelStreak(next);
      if (next > duelBest) setDuelBest(next);
    } else {
      setDuelStreak(0);
    }
  };

  const nextDuel = () => {
    setDuelPickedId(null);
    setDuelRound(makeDuelRound());
  };

  const playPost = (post: ArchivePost) => {
    if (!post.previewUrl) return;
    player.playTrack({
      id: post.videoId,
      artist: post.artist,
      title: post.title,
      coverPath: post.coverPath,
      previewUrl: post.previewUrl,
      dominantColor: post.dominantColor,
    });
  };

  const isTargetCorrect = quotePickedId === quoteRound.target?.videoId;
  const duelWinnerId =
    duelRound.a && duelRound.b
      ? duelRound.a.metrics[duelRound.metric] >= duelRound.b.metrics[duelRound.metric]
        ? duelRound.a.videoId
        : duelRound.b.videoId
      : null;

  return (
    <div className="space-y-4">
      <header className="pt-1 flex items-end justify-between gap-2">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
            Kennst du deine eigene Story?
          </p>
          <h1 className="text-[31px] font-bold tracking-[-0.025em] text-[var(--text-primary)] leading-tight mt-0.5">
            Quiz
          </h1>
        </div>
        <div className="text-right pb-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.04em] text-[var(--accent-gold)]">
            Rekord
          </p>
          <p className="text-[17px] font-bold tabular-nums text-[var(--text-primary)]">
            {mode === 'quote' ? `${quoteStreak} · Best ${quoteBest}` : `${duelStreak} · Best ${duelBest}`}
          </p>
        </div>
      </header>

      <SegmentedControl
        ariaLabel="Quiz-Modus wählen"
        value={mode}
        onChange={setMode}
        options={[
          { value: 'quote', label: 'Zitat-Raten' },
          { value: 'duel', label: 'Community-Duell' },
        ]}
      />

      {mode === 'quote' && quoteRound.target && (
        <div className="space-y-4">
          {/* Quote Card */}
          <section className="ios-card p-5 space-y-3">
            <p className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-secondary)]">
              Welcher Song beginnt so?
            </p>
            <blockquote className="font-editorial italic text-[19px] leading-[1.52] text-[var(--text-primary)] m-0">
              „
              {extractQuoteTwoSentences(
                quoteRound.target.story,
                quoteRound.target.artist,
                quoteRound.target.title,
                !quotePickedId
              ).replace(/^[„"“”]+|[„"“”]+$/g, '')}
              “
            </blockquote>
          </section>

          {/* 4 Album Cover Answer Cards */}
          <div className="grid grid-cols-2 gap-2.5">
            {quoteRound.options.map((opt) => {
              const revealed = Boolean(quotePickedId);
              const isCorrect = opt.videoId === quoteRound.target.videoId;
              const isChosen = opt.videoId === quotePickedId;

              let borderStyle = 'border-[var(--border-hairline)]';
              if (revealed && isCorrect) borderStyle = 'border-[#30D158] ring-2 ring-[#30D158]/30';
              else if (revealed && isChosen && !isCorrect)
                borderStyle = 'border-[var(--accent-signal)] ring-2 ring-[var(--accent-signal)]/30';

              return (
                <button
                  key={opt.videoId}
                  type="button"
                  disabled={revealed}
                  onClick={() => handleQuoteAnswer(opt.videoId)}
                  className={`ios-card p-2.5 text-left transition-all active:scale-[0.98] ${borderStyle} ${
                    revealed && !isCorrect && !isChosen ? 'opacity-50' : ''
                  }`}
                >
                  <AlbumCover
                    src={opt.coverPath}
                    alt={`${opt.artist} – ${opt.title}`}
                    artist={opt.artist}
                    dominantColor={opt.dominantColor}
                    size="full"
                    className="!rounded-[12px]"
                  />
                  <p className="text-[13px] font-bold text-[var(--text-primary)] truncate mt-2">
                    {opt.title}
                  </p>
                  <p className="text-[12px] text-[var(--text-secondary)] truncate">{opt.artist}</p>
                </button>
              );
            })}
          </div>

          {/* Post-answer Feedback & Actions */}
          {quotePickedId && (
            <div className="ios-card p-4 space-y-3 animate-card-reveal">
              <p className="text-[16px] font-bold text-[var(--text-primary)]">
                {isTargetCorrect
                  ? 'Volltreffer! Deine eigene Handschrift erkannt.'
                  : `Fast! Gesucht war ${quoteRound.target.artist} – „${quoteRound.target.title}“.`}
              </p>

              <div className="grid grid-cols-2 gap-2">
                {quoteRound.target.previewUrl && (
                  <button
                    type="button"
                    onClick={() => playPost(quoteRound.target)}
                    className="min-h-[46px] rounded-[12px] bg-[var(--bg-card-subtle)] text-[var(--text-primary)] font-semibold text-[14px] inline-flex items-center justify-center gap-1.5"
                  >
                    {player.currentTrack?.id === quoteRound.target.videoId && player.isPlaying ? (
                      <IconPause size={15} />
                    ) : (
                      <IconPlay size={15} />
                    )}
                    <span>30s-Preview</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenPost(quoteRound.target)}
                  className="min-h-[46px] rounded-[12px] bg-[var(--bg-card-subtle)] text-[var(--text-primary)] font-semibold text-[14px] inline-flex items-center justify-center gap-1"
                >
                  <span>Volle Story</span>
                  <IconChevronRight size={15} />
                </button>
              </div>

              <button
                type="button"
                onClick={nextQuote}
                className="w-full min-h-[50px] rounded-[14px] bg-[var(--accent-signal)] text-white font-semibold text-[16px]"
              >
                Nächste Frage
              </button>
            </div>
          )}
        </div>
      )}

      {mode === 'duel' && duelRound.a && duelRound.b && (
        <div className="space-y-3.5">
          <div className="ios-card p-4 text-center">
            <p className="text-[13px] font-semibold text-[var(--text-secondary)]">
              Higher / Lower
            </p>
            <h2 className="font-editorial text-[22px] font-semibold text-[var(--text-primary)] mt-0.5">
              {duelRound.metric === 'shares'
                ? 'Welcher Song wurde öfter geteilt?'
                : 'Welcher Song wurde öfter gespeichert?'}
            </h2>
          </div>

          {[duelRound.a, duelRound.b].map((post) => {
            const revealed = Boolean(duelPickedId);
            const isWinner = post.videoId === duelWinnerId;
            const isChosen = post.videoId === duelPickedId;

            let borderStyle = 'border-[var(--border-hairline)]';
            if (revealed && isWinner) borderStyle = 'border-[#30D158] ring-2 ring-[#30D158]/30';
            else if (revealed && isChosen && !isWinner)
              borderStyle = 'border-[var(--accent-signal)] ring-2 ring-[var(--accent-signal)]/30';

            return (
              <button
                key={post.videoId}
                type="button"
                disabled={revealed}
                onClick={() => handleDuelAnswer(post)}
                className={`w-full ios-card p-3.5 flex items-center gap-3.5 text-left transition-all active:scale-[0.98] ${borderStyle}`}
              >
                <AlbumCover
                  src={post.coverPath}
                  alt={`${post.artist} – ${post.title}`}
                  artist={post.artist}
                  dominantColor={post.dominantColor}
                  size="md"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[16px] font-bold text-[var(--text-primary)] truncate">
                    {post.title}
                  </p>
                  <p className="text-[14px] text-[var(--text-secondary)] truncate">
                    {post.artist} {post.releaseYear ? `· ${post.releaseYear}` : ''}
                  </p>
                  {revealed ? (
                    <p className="text-[15px] font-bold tabular-nums text-[var(--accent-signal-text)] mt-1">
                      {formatNumber(post.metrics[duelRound.metric])}{' '}
                      {duelRound.metric === 'shares' ? 'Shares' : 'Saves'}
                    </p>
                  ) : (
                    <p className="text-[12px] font-medium text-[var(--text-secondary)] mt-1">
                      Tippen zum Wählen
                    </p>
                  )}
                </div>
              </button>
            );
          })}

          {duelPickedId && (
            <div className="ios-card p-4 space-y-3 animate-card-reveal">
              <p className="text-[16px] font-bold text-[var(--text-primary)]">
                {duelPickedId === duelWinnerId
                  ? 'Richtig getippt! Gutes Gespür für deine Community.'
                  : 'Knapp daneben — die Community überrascht manchmal.'}
              </p>
              <button
                type="button"
                onClick={nextDuel}
                className="w-full min-h-[50px] rounded-[14px] bg-[var(--accent-signal)] text-white font-semibold text-[16px]"
              >
                Nächstes Duell
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
