import AsyncStorage from "@react-native-async-storage/async-storage";
import type { ProgressSnapshot, QuizAttempt } from "@shortbook/content";

const STORAGE_KEY = "shortbook.progress.v2";

export const defaultProgress: ProgressSnapshot = {
  currentLessonId: null,
  currentIdeaId: null,
  currentCardIndex: 0,
  unlockedIdeaSlugs: [],
  completedIdeaSlugs: [],
  bookmarks: [],
  quizAttempts: [],
  updatedAt: null
};

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isQuizAttemptArray(value: unknown): value is QuizAttempt[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item) =>
        item &&
        typeof item === "object" &&
        typeof item.lessonId === "string" &&
        typeof item.ideaId === "string" &&
        typeof item.pageId === "string" &&
        typeof item.selectedChoice === "number" &&
        typeof item.isCorrect === "boolean" &&
        typeof item.answeredAt === "string"
    )
  );
}

export function getIdeaProgressKey(bookSlug: string, ideaSlug: string) {
  return `${bookSlug}:${ideaSlug}`;
}

function migrateLegacyProgress(parsed: Record<string, unknown>): ProgressSnapshot {
  return {
    currentLessonId:
      typeof parsed.currentLessonId === "string"
        ? parsed.currentLessonId
        : typeof parsed.lastBookSlug === "string"
          ? parsed.lastBookSlug
          : null,
    currentIdeaId:
      typeof parsed.currentIdeaId === "string"
        ? parsed.currentIdeaId
        : typeof parsed.lastIdeaSlug === "string"
          ? parsed.lastIdeaSlug
          : null,
    currentCardIndex:
      typeof parsed.currentCardIndex === "number" &&
      Number.isFinite(parsed.currentCardIndex) &&
      parsed.currentCardIndex >= 0
        ? parsed.currentCardIndex
        : typeof parsed.currentPageIndex === "number" &&
            Number.isFinite(parsed.currentPageIndex) &&
            parsed.currentPageIndex >= 0
          ? parsed.currentPageIndex
          : 0,
    unlockedIdeaSlugs: isStringArray(parsed.unlockedIdeaSlugs)
      ? parsed.unlockedIdeaSlugs
      : [],
    completedIdeaSlugs: isStringArray(parsed.completedIdeaSlugs)
      ? parsed.completedIdeaSlugs
      : [],
    bookmarks: isStringArray(parsed.bookmarks) ? parsed.bookmarks : [],
    quizAttempts: isQuizAttemptArray(parsed.quizAttempts) ? parsed.quizAttempts : [],
    updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : null
  };
}

export async function loadProgress(): Promise<ProgressSnapshot> {
  try {
    const rawValue = await AsyncStorage.getItem(STORAGE_KEY);
    const legacyValue = rawValue ?? (await AsyncStorage.getItem("shortbook.progress.v1"));

    if (!legacyValue) {
      return defaultProgress;
    }

    const parsed = JSON.parse(legacyValue) as Record<string, unknown>;
    return migrateLegacyProgress(parsed);
  } catch {
    return defaultProgress;
  }
}

export async function saveProgress(
  nextProgress: Partial<ProgressSnapshot>
): Promise<ProgressSnapshot> {
  const current = await loadProgress();
  const merged: ProgressSnapshot = {
    ...current,
    ...nextProgress,
    updatedAt: new Date().toISOString()
  };

  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  return merged;
}

export async function setReaderLocation(
  lessonId: string,
  ideaId: string,
  currentCardIndex: number
) {
  return saveProgress({
    currentLessonId: lessonId,
    currentIdeaId: ideaId,
    currentCardIndex
  });
}

export async function markIdeaComplete(lessonId: string, ideaId: string) {
  const current = await loadProgress();
  const key = getIdeaProgressKey(lessonId, ideaId);

  return saveProgress({
    completedIdeaSlugs: current.completedIdeaSlugs.includes(key)
      ? current.completedIdeaSlugs
      : [...current.completedIdeaSlugs, key]
  });
}

export async function unlockIdea(lessonId: string, ideaId: string) {
  const current = await loadProgress();
  const key = getIdeaProgressKey(lessonId, ideaId);

  return saveProgress({
    unlockedIdeaSlugs: current.unlockedIdeaSlugs.includes(key)
      ? current.unlockedIdeaSlugs
      : [...current.unlockedIdeaSlugs, key]
  });
}

export async function completeIdeaAndUnlockNext(
  lessonId: string,
  ideaId: string,
  nextIdeaId: string | null
) {
  const current = await loadProgress();
  const completedKey = getIdeaProgressKey(lessonId, ideaId);
  const nextKey = nextIdeaId ? getIdeaProgressKey(lessonId, nextIdeaId) : null;

  return saveProgress({
    currentLessonId: lessonId,
    currentIdeaId: nextIdeaId,
    currentCardIndex: 0,
    completedIdeaSlugs: current.completedIdeaSlugs.includes(completedKey)
      ? current.completedIdeaSlugs
      : [...current.completedIdeaSlugs, completedKey],
    unlockedIdeaSlugs:
      nextKey && !current.unlockedIdeaSlugs.includes(nextKey)
        ? [...current.unlockedIdeaSlugs, nextKey]
        : current.unlockedIdeaSlugs
  });
}

export async function toggleBookmark(lessonId: string, ideaId: string) {
  const current = await loadProgress();
  const key = getIdeaProgressKey(lessonId, ideaId);
  const nextBookmarks = current.bookmarks.includes(key)
    ? current.bookmarks.filter((bookmark) => bookmark !== key)
    : [...current.bookmarks, key];

  return saveProgress({ bookmarks: nextBookmarks });
}

export async function recordQuizAttempt(attempt: QuizAttempt) {
  const current = await loadProgress();
  const nextAttempts = [
    ...current.quizAttempts.filter(
      (item) =>
        !(
          item.lessonId === attempt.lessonId &&
          item.ideaId === attempt.ideaId &&
          item.pageId === attempt.pageId
        )
    ),
    attempt
  ];

  return saveProgress({ quizAttempts: nextAttempts });
}
