import React, { useMemo, useState } from 'react';
import archiveRaw from './data/archive.generated.json';
import recomsRaw from './data/recommendations.generated.json';
import type {
  ArchiveData,
  ArchivePost,
  RecommendationsData,
  SubGenre,
  TabId,
} from './types/data';
import { useLocalStorage } from './hooks/useLocalStorage';
import { useAudioPlayer } from './hooks/useAudioPlayer';
import { BottomTabBar } from './components/BottomTabBar';
import { FloatingMiniPlayer } from './components/FloatingMiniPlayer';
import { UnwrappingFlow } from './components/UnwrappingFlow';
import { LinerNotesSheet } from './components/LinerNotesSheet';
import { ReplayTab } from './components/tabs/ReplayTab';
import { ArchivTab } from './components/tabs/ArchivTab';
import { IdeenTab } from './components/tabs/IdeenTab';
import { QuizTab } from './components/tabs/QuizTab';
import { ExportTab } from './components/tabs/ExportTab';

const archive = archiveRaw as ArchiveData;
const recommendations = recomsRaw as RecommendationsData;

export const App: React.FC = () => {
  const [hasUnwrapped, setHasUnwrapped] = useLocalStorage<boolean>(
    'heinrich80er_unwrapped_2026',
    false
  );
  const [showIntro, setShowIntro] = useState<boolean>(!hasUnwrapped);
  const [activeTab, setActiveTab] = useState<TabId>('replay');
  const [selectedPost, setSelectedPost] = useState<ArchivePost | null>(null);
  const [archiveGenreJump, setArchiveGenreJump] = useState<SubGenre | null>(null);

  const player = useAudioPlayer();

  const postsById = useMemo(() => {
    const map = new Map<string, ArchivePost>();
    for (const p of archive.posts) {
      map.set(p.videoId, p);
    }
    return map;
  }, []);

  const handleCompleteIntro = () => {
    setHasUnwrapped(true);
    setShowIntro(false);
  };

  const handleJumpToArchiveGenre = (genre: SubGenre) => {
    setArchiveGenreJump(genre);
    setActiveTab('archiv');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleTabSelect = (tab: TabId) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentArchivePost = useMemo(() => {
    if (!player.currentTrack) return null;
    return postsById.get(player.currentTrack.id) || null;
  }, [player.currentTrack, postsById]);

  const bottomPadding = player.currentTrack
    ? 'calc(var(--safe-bottom) + 162px)'
    : 'calc(var(--safe-bottom) + 96px)';

  return (
    <div className="ios-shell">
      {/* Main scrollable content layer (strictly opaque surfaces, no glass) */}
      <main
        className="px-4"
        style={{
          paddingTop: 'calc(var(--safe-top) + 14px)',
          paddingBottom: bottomPadding,
        }}
      >
        {activeTab === 'replay' && (
          <ReplayTab
            archive={archive}
            postsById={postsById}
            player={player}
            onOpenPost={setSelectedPost}
            onJumpToArchiveGenre={handleJumpToArchiveGenre}
            onReplayIntro={() => setShowIntro(true)}
          />
        )}

        {activeTab === 'archiv' && (
          <ArchivTab
            archive={archive}
            player={player}
            initialGenreFilter={archiveGenreJump}
            onClearInitialGenre={() => setArchiveGenreJump(null)}
            onOpenPost={setSelectedPost}
          />
        )}

        {activeTab === 'ideen' && (
          <IdeenTab
            recommendations={recommendations}
            postsById={postsById}
            player={player}
            onOpenPost={setSelectedPost}
          />
        )}

        {activeTab === 'quiz' && (
          <QuizTab
            archive={archive}
            player={player}
            onOpenPost={setSelectedPost}
          />
        )}

        {activeTab === 'export' && <ExportTab archive={archive} />}
      </main>

      {/* Scroll edge fade beneath floating bottom chrome (HIG Layout › Visual hierarchy) */}
      <div
        aria-hidden="true"
        className="scroll-edge-bottom fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[430px] h-28 z-30"
      />

      {/* Functional Layer: Floating Mini-Player + Floating Bottom Tab Bar */}
      <FloatingMiniPlayer
        player={player}
        canOpenDetails={Boolean(currentArchivePost)}
        onOpenDetails={() => {
          if (currentArchivePost) setSelectedPost(currentArchivePost);
        }}
      />
      <BottomTabBar activeTab={activeTab} onSelect={handleTabSelect} />

      {/* Interactive Liner Notes Bottom Sheet */}
      <LinerNotesSheet
        post={selectedPost}
        archive={archive}
        postsById={postsById}
        player={player}
        onClose={() => setSelectedPost(null)}
        onSelectPost={(next) => setSelectedPost(next)}
      />

      {/* First-visit Heiligabend Gift Card & 3-Step Replay */}
      {showIntro && (
        <UnwrappingFlow
          archive={archive}
          postsById={postsById}
          player={player}
          onComplete={handleCompleteIntro}
        />
      )}
    </div>
  );
};

export default App;
