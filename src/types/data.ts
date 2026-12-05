export type SubGenre =
  | 'Synthpop & New Wave'
  | 'Rock & Powerballade'
  | 'Soul, Funk & Boogie'
  | 'Italo Disco'
  | 'NDW & Deutsch'
  | 'Dark Wave'
  | 'Old School Hip-Hop'
  | 'Pop & Soundtrack'
  | 'Weihnachten';

export interface PostMetrics {
  views: number;
  likes: number;
  shares: number;
  saves: number;
  comments: number;
  shareRate: number;
  saveRate: number;
  commentRate: number;
  engagementRate: number;
}

export interface ArchivePost {
  videoId: string;
  artist: string;
  title: string;
  canonicalKey: string;
  releaseYear: number | null;
  rawYear: string | null;
  subGenre: SubGenre;
  mood: string | null;
  isChristmas: boolean;
  story: string;
  openingSentence: string;
  hashtags: string[];
  publishedAt: string;
  tiktokUrl: string;
  metrics: PostMetrics;
  coverPath: string | null;
  dominantColor: string;
  previewUrl: string | null;
  itunesTrackUrl: string | null;
  rematchGroupId: string | null;
  needsEnrichment?: boolean;
}

export interface DecadeYearBucket {
  year: number;
  count: number;
  avgEngagement: number;
  avgViews: number;
  topVideoId: string | null;
  videoIds: string[];
}

export interface RematchPair {
  groupId: string;
  artist: string;
  title: string;
  coverPath: string | null;
  previewUrl: string | null;
  videoIds: string[];
  viewsMultiplier: number;
}

export interface RegularArtist {
  artist: string;
  count: number;
  totalViews: number;
  videoIds: string[];
  covers: string[];
}

export interface GenreBucket {
  name: SubGenre;
  count: number;
  percentage: number;
}

export interface ArchiveData {
  generatedAt: string;
  summary: {
    totalPosts: number;
    uniqueSongs: number;
    activeDays: number;
    firstPostAt: string | null;
    lastPostAt: string | null;
    totalViews: number;
    totalLikes: number;
    totalShares: number;
    totalSaves: number;
    totalComments: number;
  };
  medians: {
    views: number;
    likes: number;
    shares: number;
    saves: number;
    comments: number;
    shareRate: number;
    saveRate: number;
    commentRate: number;
    engagementRate: number;
  };
  replayHighlights: {
    topYearByCount: DecadeYearBucket;
    topYearByEcho: DecadeYearBucket;
    topSharedVideoId: string | null;
  };
  decadeTimeline: DecadeYearBucket[];
  borderCrosserVideoIds: string[];
  rematches: RematchPair[];
  regularArtists: RegularArtist[];
  genres: GenreBucket[];
  creatorDna: {
    hourlyActivity: { hour: number; count: number }[];
    peakHour: number;
    nightOwlPercent: number;
    openingFormulas: { label: string; count: number; percentage: number }[];
    monthlyStyle: { month: string; total: number; mancheSongs: number; freeOrOther: number }[];
  };
  christmasVideoIds: string[];
  posts: ArchivePost[];
}

export interface RecommendationItem {
  id: string;
  artist: string;
  title: string;
  canonicalKey: string;
  releaseYear: number | null;
  subGenre: SubGenre;
  coverPath: string | null;
  dominantColor: string;
  previewUrl: string | null;
  itunesTrackUrl: string | null;
  matchedVideoId: string | null;
}

export interface RecommendationsData {
  generatedAt: string;
  total: number;
  alreadyPostedCount: number;
  items: RecommendationItem[];
}

export interface PlayableTrack {
  id: string;
  artist: string;
  title: string;
  coverPath: string | null;
  previewUrl?: string | null;
  dominantColor?: string;
}

export type TabId = 'replay' | 'archiv' | 'ideen' | 'quiz' | 'export';
