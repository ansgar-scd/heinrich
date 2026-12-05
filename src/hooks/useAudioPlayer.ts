import { useState, useRef, useEffect, useCallback } from 'react';
import type { PlayableTrack } from '../types/data';

export interface AudioPlayerController {
  currentTrack: PlayableTrack | null;
  queue: PlayableTrack[];
  isPlaying: boolean;
  isLoading: boolean;
  progress: number;
  currentTime: number;
  duration: number;
  error: string | null;
  playTrack: (track: PlayableTrack, queue?: PlayableTrack[]) => void;
  togglePlayPause: () => void;
  nextTrack: () => void;
  closePlayer: () => void;
}

const PREVIEW_CACHE_KEY = 'heinrich80er_itunes_previews_v1';

// Tiny 44-byte silent WAV to unlock iOS Safari audio synchronously inside tap gesture
const SILENT_WAV =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

function loadPreviewCache(): Record<string, string> {
  try {
    const raw = window.localStorage.getItem(PREVIEW_CACHE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function savePreviewCache(cache: Record<string, string>) {
  try {
    window.localStorage.setItem(PREVIEW_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // ignore quota errors
  }
}

function normStr(s: string): string {
  return (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function isPermanentAppleUrl(url?: string | null): url is string {
  return Boolean(url && url.includes('apple.com') && !url.includes('dzcdn.net'));
}

async function resolveItunesPreview(artist: string, title: string): Promise<string | null> {
  const cleanArtist = artist.replace(/\b(feat\.?|ft\.?|&|and)\b.*/i, '').trim();
  const cleanTitle = title.replace(/\([^)]*\)/g, '').replace(/^Album:\s*/i, '').trim();
  const queries = [
    `${artist} ${title}`,
    `${cleanArtist} ${cleanTitle}`,
  ];

  const normA = normStr(cleanArtist || artist);
  const normT = normStr(cleanTitle || title);

  for (const q of queries) {
    const term = q.replace(/\s+/g, ' ').trim();
    if (!term) continue;
    try {
      const url = `https://itunes.apple.com/search?term=${encodeURIComponent(
        term
      )}&media=music&entity=song&country=DE&limit=6`;
      const res = await fetch(url);
      if (!res.ok) continue;
      const data = await res.json();
      const results: Array<{
        artistName?: string;
        trackName?: string;
        collectionName?: string;
        previewUrl?: string;
      }> = data?.results || [];

      let bestUrl: string | null = null;
      let bestScore = -999;

      for (const item of results) {
        if (!item.previewUrl) continue;
        const meta = `${item.artistName || ''} ${item.trackName || ''} ${item.collectionName || ''}`;
        if (/karaoke|tribute|in the style of|made famous|ringtone|lullaby|8-bit/i.test(meta)) {
          continue;
        }
        const ca = normStr(item.artistName || '');
        const ct = normStr(item.trackName || '');
        let score = 0;
        if (ca === normA) score += 50;
        else if (ca.includes(normA) || normA.includes(ca)) score += 30;
        if (ct === normT) score += 50;
        else if (ct.includes(normT) || normT.includes(ct)) score += 30;
        if (score > bestScore) {
          bestScore = score;
          bestUrl = item.previewUrl;
        }
      }

      if (bestUrl && bestScore >= 20) return bestUrl;
      // If first query had any non-karaoke preview, keep as fallback
      if (bestUrl) return bestUrl;
    } catch {
      // try next query
    }
  }
  return null;
}

export function useAudioPlayer(): AudioPlayerController {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cacheRef = useRef<Record<string, string>>(loadPreviewCache());
  const requestIdRef = useRef<number>(0);

  const [queue, setQueue] = useState<PlayableTrack[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const [error, setError] = useState<string | null>(null);

  const queueRef = useRef<PlayableTrack[]>(queue);
  useEffect(() => {
    queueRef.current = queue;
  }, [queue]);

  const currentTrack =
    currentIndex >= 0 && currentIndex < queue.length ? queue[currentIndex] : null;

  const startTrackAudio = useCallback(async (track: PlayableTrack, unlockSync: boolean) => {
    const audio = audioRef.current;
    if (!audio) return;

    const myReq = ++requestIdRef.current;
    setError(null);
    setCurrentTime(0);
    setDuration(30);

    const cacheKey = `${normStr(track.artist)}::${normStr(track.title)}`;
    let url: string | null = isPermanentAppleUrl(track.previewUrl)
      ? track.previewUrl
      : cacheRef.current[cacheKey] || null;

    if (url) {
      setIsLoading(true);
      audio.src = url;
      audio.currentTime = 0;
      audio
        .play()
        .then(() => {
          if (requestIdRef.current === myReq) setIsLoading(false);
        })
        .catch(() => {
          if (requestIdRef.current === myReq) {
            setIsLoading(false);
            setIsPlaying(false);
            setError('Tippe erneut zum Abspielen');
          }
        });
      return;
    }

    // Unlock audio element synchronously inside user tap gesture for iOS Safari
    setIsLoading(true);
    if (unlockSync) {
      try {
        audio.src = SILENT_WAV;
        await audio.play().catch(() => {});
        audio.pause();
      } catch {
        // ignore unlock failure
      }
    }

    url = await resolveItunesPreview(track.artist, track.title);
    if (requestIdRef.current !== myReq) return;

    if (!url) {
      setIsLoading(false);
      setIsPlaying(false);
      setError('Keine 30s-Hörprobe bei Apple Music gefunden');
      return;
    }

    cacheRef.current[cacheKey] = url;
    savePreviewCache(cacheRef.current);

    audio.src = url;
    audio.currentTime = 0;
    audio
      .play()
      .then(() => {
        if (requestIdRef.current === myReq) setIsLoading(false);
      })
      .catch(() => {
        if (requestIdRef.current === myReq) {
          setIsLoading(false);
          setIsPlaying(false);
          setError('Tippe auf Play zum Starten');
        }
      });
  }, []);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    // Important: do NOT set crossOrigin='anonymous' so CDNs play without CORS preflight failures
    audioRef.current = audio;

    const onTimeUpdate = () => {
      if (audio.src === SILENT_WAV) return;
      setCurrentTime(audio.currentTime || 0);
      if (audio.duration && Number.isFinite(audio.duration) && audio.duration > 1) {
        setDuration(audio.duration);
      }
    };
    const onPlay = () => {
      if (audio.src === SILENT_WAV) return;
      setIsPlaying(true);
      setIsLoading(false);
      setError(null);
    };
    const onPause = () => {
      if (audio.src === SILENT_WAV) return;
      setIsPlaying(false);
    };
    const onEnded = () => {
      if (audio.src === SILENT_WAV) return;
      setIsPlaying(false);
      setCurrentIndex((prev) => {
        if (prev + 1 < queueRef.current.length) {
          const next = queueRef.current[prev + 1];
          void startTrackAudio(next, false);
          return prev + 1;
        }
        return prev;
      });
    };
    const onError = () => {
      if (audio.src === SILENT_WAV || !audio.src) return;
      setIsPlaying(false);
      setIsLoading(false);
      setError('Hörprobe konnte nicht geladen werden');
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('ended', onEnded);
    audio.addEventListener('error', onError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('ended', onEnded);
      audio.removeEventListener('error', onError);
    };
  }, [startTrackAudio]);

  const playTrack = useCallback(
    (track: PlayableTrack, newQueue?: PlayableTrack[]) => {
      const audio = audioRef.current;
      if (!audio) return;

      // Toggle if tapping currently active track
      if (
        currentIndex >= 0 &&
        queueRef.current[currentIndex]?.id === track.id &&
        !newQueue
      ) {
        if (audio.src && audio.src !== SILENT_WAV) {
          if (audio.paused) {
            audio.play().catch(() => setError('Wiedergabe blockiert'));
          } else {
            audio.pause();
          }
          return;
        }
      }

      const list = newQueue && newQueue.length > 0 ? newQueue : [track];
      const idx = Math.max(
        0,
        list.findIndex((t) => t.id === track.id)
      );
      queueRef.current = list;
      setQueue(list);
      setCurrentIndex(idx);
      void startTrackAudio(track, true);
    },
    [currentIndex, startTrackAudio]
  );

  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;
    if (!audio.src || audio.src === SILENT_WAV) {
      void startTrackAudio(currentTrack, true);
      return;
    }
    if (audio.paused) {
      audio.play().catch(() => setError('Wiedergabe blockiert'));
    } else {
      audio.pause();
    }
  }, [currentTrack, startTrackAudio]);

  const nextTrack = useCallback(() => {
    if (queueRef.current.length <= 1) return;
    const nextIdx = (currentIndex + 1) % queueRef.current.length;
    const next = queueRef.current[nextIdx];
    setCurrentIndex(nextIdx);
    void startTrackAudio(next, true);
  }, [currentIndex, startTrackAudio]);

  const closePlayer = useCallback(() => {
    requestIdRef.current++;
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
    }
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentIndex(-1);
    setQueue([]);
    setCurrentTime(0);
    setError(null);
  }, []);

  const progress = duration > 0 ? Math.min(1, currentTime / duration) : 0;

  return {
    currentTrack,
    queue,
    isPlaying,
    isLoading,
    progress,
    currentTime,
    duration,
    error,
    playTrack,
    togglePlayPause,
    nextTrack,
    closePlayer,
  };
}
