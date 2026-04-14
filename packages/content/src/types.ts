export type ReaderPageType =
  | "story"
  | "storyWithImage"
  | "recap"
  | "quizQuestion"
  | "quizFeedback"
  | "completion";

export type LegacyReaderPageType = "question" | "answer";
export type StoredReaderPageType = ReaderPageType | LegacyReaderPageType;

export type ContentStatus = "published";
export type ContentMode = "insight" | "novel";

export interface SourceDocument {
  id: string;
  title?: string;
  author?: string;
  category?: string;
  toc?: string;
  rawText: string;
  notes?: string;
}

export interface BookTheme {
  shell: string;
  surface: string;
  accent: string;
  accentStrong: string;
  glow: string;
  ink: string;
}

export interface ReaderPageContent {
  id: string;
  type: ReaderPageType;
  title?: string;
  body?: string;
  image?: string;
  bullets?: string[];
  question?: string;
  choices?: string[];
  correctChoice?: number;
  explanation?: string;
  ctaLabel?: string;
  kicker?: string;
  note?: string;
  sourceRefs?: string[];
}

export interface IdeaContent {
  id: string;
  slug: string;
  order: number;
  title: string;
  durationMin: number;
  estimatedDurationSec?: number;
  thumbnail: string;
  pages: ReaderPageContent[];
  unlockState?: "locked" | "available" | "current" | "completed";
}

export interface BookContent {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  author: string;
  category: string;
  coverImage: string;
  theme: BookTheme;
  description: string;
  ideas: IdeaContent[];
  sourceId?: string;
  contentMode?: ContentMode;
  status?: ContentStatus;
}

export type ReaderPage = ReaderPageContent;
export type Idea = IdeaContent;
export type Book = BookContent;
export type Lesson = BookContent;
export type Card = ReaderPageContent;

export interface QuizQuestion {
  pageId: string;
  prompt: string;
  choices: string[];
  correctChoice: number;
  explanation: string;
  sourceRefs: string[];
}

export interface QuizAttempt {
  lessonId: string;
  ideaId: string;
  pageId: string;
  selectedChoice: number;
  isCorrect: boolean;
  answeredAt: string;
}

export interface TocEntry {
  ideaId: string;
  title: string;
  durationMin: number;
  state: "locked" | "available" | "current" | "completed";
}

export interface ReaderHeaderState {
  currentIdeaTitle: string;
  currentCardIndex: number;
  totalCardsInIdea: number;
  completedIdeasCount: number;
  totalIdeasCount: number;
}

export interface ProgressSnapshot {
  currentLessonId: string | null;
  currentIdeaId: string | null;
  currentCardIndex: number;
  unlockedIdeaSlugs: string[];
  completedIdeaSlugs: string[];
  bookmarks: string[];
  quizAttempts: QuizAttempt[];
  updatedAt: string | null;
}

export interface BookRecord {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  author: string;
  category: string;
  description: string;
  cover_image_path: string | null;
  theme_json: BookTheme | null;
  content_mode?: ContentMode | null;
  status: ContentStatus;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface IdeaRecord {
  id: string;
  book_id: string;
  slug: string;
  title: string;
  duration_min: number;
  thumbnail_path: string | null;
  status: ContentStatus;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface IdeaPageRecord {
  id: string;
  idea_id: string;
  type: StoredReaderPageType;
  sort_order: number;
  kicker: string | null;
  title: string | null;
  body: string | null;
  image_path: string | null;
  bullets_json: string[] | null;
  question: string | null;
  choices_json: string[] | null;
  correct_choice: number | null;
  explanation: string | null;
  cta_label: string | null;
  source_refs_json: string[] | null;
  created_at: string;
  updated_at: string;
}

export interface BookRecordSet {
  books: BookRecord[];
  ideas: IdeaRecord[];
  ideaPages: IdeaPageRecord[];
}

export interface BookInput {
  slug: string;
  title: string;
  subtitle?: string;
  author: string;
  category: string;
  description: string;
  coverImagePath?: string | null;
  theme: BookTheme;
  contentMode?: ContentMode;
  status: ContentStatus;
  sortOrder: number;
}

export interface IdeaInput {
  slug: string;
  title: string;
  durationMin: number;
  thumbnailPath?: string | null;
  status: ContentStatus;
  sortOrder: number;
}

export interface IdeaPageInput {
  type: ReaderPageType;
  sortOrder: number;
  kicker?: string | null;
  title?: string | null;
  body?: string | null;
  imagePath?: string | null;
  bullets?: string[];
  question?: string | null;
  choices?: string[];
  correctChoice?: number | null;
  explanation?: string | null;
  ctaLabel?: string | null;
  sourceRefs?: string[];
}

export interface ReorderInput {
  items: Array<{
    id: string;
    sortOrder: number;
  }>;
}

export function normalizeReaderPageType(type: StoredReaderPageType): ReaderPageType {
  if (type === "question") {
    return "quizQuestion";
  }

  if (type === "answer") {
    return "quizFeedback";
  }

  return type;
}
