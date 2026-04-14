import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type FlatListProps,
  type ListRenderItemInfo,
  type StyleProp,
  type ViewStyle
} from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider, SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  averageIdeaDuration,
  clamp,
  demoBooks,
  type Book,
  type Idea,
  type ProgressSnapshot,
  type ReaderHeaderState,
  type ReaderPage,
  type TocEntry
} from "@shortbook/content";

import { BookCover } from "./components/book-cover";
import { SceneAvatar, SceneIllustration } from "./components/scene-illustration";
import { loadLibraryContent, type LibraryLoadResult } from "./lib/content";
import {
  completeIdeaAndUnlockNext,
  getIdeaProgressKey,
  loadProgress,
  recordQuizAttempt,
  setReaderLocation,
  toggleBookmark
} from "./lib/progress";

type Screen =
  | { name: "home" }
  | { name: "book"; bookSlug: string }
  | { name: "reader"; bookSlug: string; ideaSlug: string };

interface ReaderSequenceItem {
  id: string;
  bookSlug: string;
  ideaSlug: string;
  ideaTitle: string;
  pageIndexInIdea: number;
  globalIndex: number;
  page: ReaderPage;
}

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <StatusBar barStyle="dark-content" backgroundColor="#ffffff" />
        <ShortBookApp />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function ShortBookApp() {
  const [stack, setStack] = useState<Screen[]>([{ name: "home" }]);
  const [progress, setProgress] = useState<ProgressSnapshot | null>(null);
  const [books, setBooks] = useState<Book[]>(demoBooks);
  const [libraryState, setLibraryState] = useState<LibraryLoadResult>({
    books: demoBooks,
    source: "demo"
  });
  const [isReady, setIsReady] = useState(false);

  const refreshProgress = useCallback(async () => {
    const snapshot = await loadProgress();
    setProgress(snapshot);
    return snapshot;
  }, []);

  const refreshLibrary = useCallback(async () => {
    const result = await loadLibraryContent();
    setBooks(result.books);
    setLibraryState(result);
    return result;
  }, []);

  useEffect(() => {
    let active = true;

    void Promise.all([refreshProgress(), refreshLibrary()]).then(() => {
      if (active) {
        setIsReady(true);
      }
    });

    return () => {
      active = false;
    };
  }, [refreshLibrary, refreshProgress]);

  const currentScreen = stack[stack.length - 1] ?? { name: "home" as const };

  const pushScreen = useCallback((screen: Screen) => {
    setStack((current) => [...current, screen]);
  }, []);

  const popScreen = useCallback(() => {
    setStack((current) => (current.length > 1 ? current.slice(0, -1) : current));
  }, []);

  const replaceTopScreen = useCallback((screen: Screen) => {
    setStack((current) => [...current.slice(0, -1), screen]);
  }, []);

  if (!isReady || !progress) {
    return (
      <SafeAreaView style={styles.bootShell}>
        <View style={styles.bootCard}>
          <Text style={styles.bootEyebrow}>SHORTBOOK</Text>
          <Text style={styles.bootTitle}>Preparing your mobile reader...</Text>
          <Text style={styles.bootBody}>
            책을 짧고 선명하게 읽는 흐름을 앱 화면에 맞춰 정리하고 있습니다.
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  if (currentScreen.name === "book") {
    const book = findBookBySlug(books, currentScreen.bookSlug);

    if (!book) {
      return <MissingScreen onGoHome={() => setStack([{ name: "home" }])} />;
    }

    return (
      <BookScreen
        book={book}
        progress={progress}
        onBack={popScreen}
        onOpenIdea={(ideaSlug) =>
          pushScreen({ name: "reader", bookSlug: book.slug, ideaSlug })
        }
      />
    );
  }

  if (currentScreen.name === "reader") {
    const book = findBookBySlug(books, currentScreen.bookSlug);
    const idea = findIdeaBySlug(books, currentScreen.bookSlug, currentScreen.ideaSlug);

    if (!book || !idea) {
      return <MissingScreen onGoHome={() => setStack([{ name: "home" }])} />;
    }

    return (
      <ReaderScreen
        key={`${book.slug}:${idea.slug}`}
        book={book}
        idea={idea}
        progress={progress}
        onBack={popScreen}
        onRefreshProgress={refreshProgress}
        onOpenIdea={(ideaSlug) =>
          replaceTopScreen({ name: "reader", bookSlug: book.slug, ideaSlug })
        }
        onExitToBook={() => replaceTopScreen({ name: "book", bookSlug: book.slug })}
      />
    );
  }

  return (
    <HomeScreen
      books={books}
      libraryState={libraryState}
      progress={progress}
      onOpenBook={(bookSlug) => pushScreen({ name: "book", bookSlug })}
      onOpenIdea={(bookSlug, ideaSlug) =>
        pushScreen({ name: "reader", bookSlug, ideaSlug })
      }
    />
  );
}

function HomeScreen({
  books,
  libraryState,
  progress,
  onOpenBook,
  onOpenIdea
}: {
  books: Book[];
  libraryState: LibraryLoadResult;
  progress: ProgressSnapshot;
  onOpenBook: (bookSlug: string) => void;
  onOpenIdea: (bookSlug: string, ideaSlug: string) => void;
}) {
  const { width } = useWindowDimensions();
  const continueState = useMemo(
    () => getContinueState(books, progress),
    [books, progress]
  );
  const featuredBook = books[0];
  const bookCardWidth = Math.max((width - 48) / 2, 148);
  const libraryBanner = getLibraryBanner(libraryState);

  return (
    <SafeAreaView style={styles.rootShell} edges={["top", "bottom"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.homeContent}
      >
        {libraryBanner ? (
          <View
            style={[
              styles.libraryNoticeCard,
              libraryBanner.tone === "danger"
                ? styles.libraryNoticeCardDanger
                : styles.libraryNoticeCardWarning
            ]}
          >
            <Text style={styles.libraryNoticeEyebrow}>{libraryBanner.label}</Text>
            <Text style={styles.libraryNotice}>{libraryBanner.body}</Text>
          </View>
        ) : null}

        {continueState ? (
          <Pressable
            onPress={() =>
              onOpenIdea(continueState.book.slug, continueState.idea.slug)
            }
            style={({ pressed }) => [
              styles.continueCard,
              pressed && styles.pressed
            ]}
          >
            <View style={styles.continueHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.continueEyebrow}>{continueState.label}</Text>
                <Text style={styles.continueTitle}>{continueState.idea.title}</Text>
                <Text style={styles.continueMeta}>
                  {continueState.book.title} •{" "}
                  {isNovelBook(continueState.book)
                    ? `${continueState.idea.pages.length} pages`
                    : `${continueState.idea.durationMin} min`}
                </Text>
              </View>
              <SceneAvatar scene={continueState.idea.thumbnail} style={styles.continueAvatar} />
            </View>
            <View style={styles.continueFooter}>
              <Text style={styles.continueFooterText}>
                세로 스와이프로 바로 읽기 시작
              </Text>
              <Text style={styles.continueFooterArrow}>{">"}</Text>
            </View>
          </Pressable>
        ) : null}

        {featuredBook ? (
          <>
            <View style={styles.sectionHeader}>
              <View>
                <Text style={styles.sectionEyebrow}>FEATURED</Text>
                <Text style={styles.sectionTitle}>오늘 펼칠 책</Text>
              </View>
              <Pressable onPress={() => onOpenBook(featuredBook.slug)}>
                <Text style={styles.sectionLink}>전체 보기</Text>
              </Pressable>
            </View>

            <Pressable
              onPress={() => onOpenBook(featuredBook.slug)}
              style={({ pressed }) => [
                styles.featuredBookCard,
                pressed && styles.pressed
              ]}
            >
              <View style={styles.featuredBookCardHeader}>
                <Text
                  style={[
                    styles.bookCategory,
                    styles.featuredBookCategory,
                    { backgroundColor: featuredBook.theme.accent }
                  ]}
                >
                  {featuredBook.category}
                </Text>
                <Text style={styles.featuredBookIdeas}>
                  {getSectionCountLabel(featuredBook)}
                </Text>
              </View>
              <View style={styles.featuredBookCardBody}>
                <BookCover book={featuredBook} style={styles.featuredCover} />
                <View style={styles.featuredBookText}>
                  <Text style={styles.featuredBookTitle} numberOfLines={2}>
                    {featuredBook.title}
                  </Text>
                  {featuredBook.subtitle ? (
                    <Text style={styles.featuredBookSubtitle} numberOfLines={2}>
                      {featuredBook.subtitle}
                    </Text>
                  ) : null}
                  <Text style={styles.featuredBookAuthor}>
                    {featuredBook.author}
                  </Text>
                  <Text style={styles.featuredBookDescription} numberOfLines={3}>
                    {featuredBook.description}
                  </Text>
                </View>
              </View>
              <View style={styles.featuredBookFooter}>
                <Text style={styles.featuredBookFooterText}>
                  세로 표지에서 바로 펼쳐보기
                </Text>
                <Text style={styles.featuredBookFooterArrow}>{">"}</Text>
              </View>
            </Pressable>
          </>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>아직 등록된 책이 없습니다</Text>
            <Text style={styles.emptyBody}>
              CMS에서 책을 추가하면 모바일 라이브러리에 바로 나타납니다.
            </Text>
          </View>
        )}

        <View style={[styles.sectionHeader, { marginTop: 34 }]}>
          <View>
            <Text style={styles.sectionEyebrow}>LIBRARY</Text>
            <Text style={styles.sectionTitle}>다른 테마도 짧게 읽기</Text>
          </View>
        </View>

        <View style={styles.bookList}>
          {books.map((book) => (
            <Pressable
              key={book.id}
              onPress={() => onOpenBook(book.slug)}
              style={({ pressed }) => [
                styles.bookListCard,
                { width: bookCardWidth },
                pressed && styles.pressed
              ]}
            >
              <BookCover book={book} compact style={styles.compactCover} />
              <View style={styles.bookListBody}>
                <Text
                  style={[
                    styles.bookCategory,
                    { backgroundColor: book.theme.accent }
                  ]}
                >
                  {book.category}
                </Text>
                <Text style={styles.bookListTitle} numberOfLines={2}>
                  {book.title}
                </Text>
                {book.subtitle ? (
                  <Text style={styles.bookListSubtitle} numberOfLines={3}>
                    {book.subtitle}
                  </Text>
                ) : null}
                <View style={styles.bookListFooter}>
                  <Text style={styles.bookListFooterText}>
                    {getSectionCountLabel(book)}
                  </Text>
                  <Text style={styles.bookListLink}>펼쳐보기 {">"}</Text>
                </View>
              </View>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function BookScreen({
  book,
  progress,
  onBack,
  onOpenIdea
}: {
  book: Book;
  progress: ProgressSnapshot;
  onBack: () => void;
  onOpenIdea: (ideaSlug: string) => void;
}) {
  const isNovel = isNovelBook(book);
  const completedSet = new Set(progress.completedIdeaSlugs);
  const unlockedSet = getUnlockedIdeaSet(book, progress);
  const bookmarkedSet = new Set(progress.bookmarks);
  const primaryIdea = getPrimaryIdea(book, progress);
  const completedCount = book.ideas.filter((idea) =>
    completedSet.has(getIdeaProgressKey(book.slug, idea.slug))
  ).length;
  const averageDuration = averageIdeaDuration(book.ideas.map((idea) => idea.durationMin));

  return (
    <SafeAreaView style={styles.rootShell} edges={["top", "bottom"]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.bookScreenContent}
      >
        <View style={styles.bookTopRow}>
          <RoundButton label="<" onPress={onBack} />
          <View style={styles.progressBadge}>
            <Text style={styles.progressBadgeText}>
              {completedCount}/{book.ideas.length} 완료
            </Text>
          </View>
        </View>

        <BookCover book={book} style={styles.detailCover} />

        <View style={styles.bookTitleBlock}>
          <Text style={[styles.sectionEyebrow, { color: book.theme.accent }]}>
            {book.category}
          </Text>
          <Text style={styles.bookTitle}>{book.title}</Text>
          {book.subtitle ? <Text style={styles.bookSubtitle}>{book.subtitle}</Text> : null}
          <Text style={styles.bookAuthor}>{book.author}</Text>
        </View>

        <View style={styles.statsRow}>
          <StatCard label={isNovel ? "Chapters" : "Ideas"} value={`${book.ideas.length}`} />
          <StatCard
            label={isNovel ? "Reading" : "Time per idea"}
            value={isNovel ? "Vertical pages" : `${averageDuration} min`}
          />
        </View>

        <View style={styles.descriptionCard}>
          <Text style={styles.cardEyebrow}>DESCRIPTION</Text>
          <Text style={styles.descriptionText}>{book.description}</Text>
        </View>

        {primaryIdea ? (
          <PrimaryButton
            label={
              isNovel
                ? completedCount === 0
                  ? "첫 챕터 읽기"
                  : "이어 읽기"
                : completedCount === 0
                  ? "Start Reading"
                  : "Continue Reading"
            }
            onPress={() => onOpenIdea(primaryIdea.slug)}
            style={{ marginTop: 24 }}
          />
        ) : null}

        <View style={{ marginTop: 32, gap: 14 }}>
          <Text style={styles.sectionEyebrow}>{isNovel ? "TABLE OF CONTENTS" : "MAIN IDEAS"}</Text>
          <Text style={styles.sectionTitle}>
            {isNovel ? "목차" : "한 장씩 넘기며 읽는 카드"}
          </Text>
        </View>

        <View style={styles.ideaList}>
          {book.ideas.map((idea) => {
            const key = getIdeaProgressKey(book.slug, idea.slug);
            const isCompleted = completedSet.has(key);
            const isUnlocked = unlockedSet.has(key) || isCompleted;
            const isPrimary = primaryIdea?.slug === idea.slug;
            const isBookmarked = bookmarkedSet.has(key);

            return (
              <Pressable
                key={idea.id}
                disabled={!isUnlocked}
                onPress={() => {
                  if (isUnlocked) {
                    onOpenIdea(idea.slug);
                  }
                }}
                style={({ pressed }) => [
                  styles.ideaRow,
                  isPrimary && styles.ideaRowPrimary,
                  !isUnlocked && styles.ideaRowLocked,
                  pressed && styles.pressed
                ]}
              >
                <SceneAvatar scene={idea.thumbnail} style={styles.ideaAvatar} />
                <View style={{ flex: 1 }}>
                  <View style={styles.ideaTitleRow}>
                    <Text style={styles.ideaTitle}>{idea.title}</Text>
                    {isBookmarked ? <Text style={styles.ideaBookmark}>Save</Text> : null}
                  </View>
                  <Text style={styles.ideaMeta}>
                    {isNovel ? `${idea.pages.length} pages` : `${idea.durationMin} min`}
                  </Text>
                </View>
                <View
                  style={[
                    styles.ideaActionBadge,
                    !isUnlocked
                      ? styles.ideaLockedBadge
                      : isCompleted
                      ? styles.ideaCompletedBadge
                      : isPrimary
                        ? styles.ideaPrimaryBadge
                        : styles.ideaIdleBadge
                  ]}
                >
                  <Text
                    style={[
                      styles.ideaActionText,
                      isCompleted || isPrimary || !isUnlocked
                        ? styles.ideaActionTextLight
                        : null
                    ]}
                  >
                    {!isUnlocked ? "Lock" : isCompleted ? "Done" : ">"}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ReaderScreen({
  book,
  idea,
  progress,
  onBack,
  onRefreshProgress,
  onOpenIdea,
  onExitToBook
}: {
  book: Book;
  idea: Idea;
  progress: ProgressSnapshot;
  onBack: () => void;
  onRefreshProgress: () => Promise<ProgressSnapshot>;
  onOpenIdea: (ideaSlug: string) => void;
  onExitToBook: () => void;
}) {
  const isNovel = isNovelBook(book);
  const { height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<ReaderSequenceItem>>(null);
  const currentIndexRef = useRef(0);
  const hasInitializedScrollRef = useRef(false);
  const [headerHeight, setHeaderHeight] = useState(128);
  const [isTocVisible, setIsTocVisible] = useState(false);
  const sequence = useMemo(
    () => buildReaderSequence(book, idea.slug, book.contentMode ?? "insight"),
    [book, idea.slug]
  );
  const initialIndexRef = useRef(
    (() => {
      const shouldResume =
        progress.currentLessonId === book.slug &&
        progress.currentIdeaId === idea.slug;
      return resolveSequenceAnchor(
        sequence,
        shouldResume ? progress.currentIdeaId ?? idea.slug : idea.slug,
        shouldResume ? progress.currentCardIndex : 0
      );
    })()
  );
  const [currentIndex, setCurrentIndex] = useState(() =>
    clamp(initialIndexRef.current, 0, Math.max(sequence.length - 1, 0))
  );
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>(
    () => getSavedSelectedAnswers(progress, book.slug, idea.slug)
  );
  const [bookmarks, setBookmarks] = useState(progress.bookmarks);
  const [completedIdeaSlugs, setCompletedIdeaSlugs] = useState(progress.completedIdeaSlugs);
  const [unlockedIdeaSlugs, setUnlockedIdeaSlugs] = useState(progress.unlockedIdeaSlugs);
  const [isCompleting, setIsCompleting] = useState(false);
  const bodyTopOffset = headerHeight + 20;
  const bottomInset = Math.max(insets.bottom + 24, 36);
  const pageViewportHeight = Math.max(windowHeight, 640);
  const currentItem = getCurrentChapterFromSequence(sequence, currentIndex) ?? sequence[0];
  const currentIdea =
    (currentItem
      ? book.ideas.find((entry) => entry.slug === currentItem.ideaSlug)
      : null) ?? idea;
  const completedSet = useMemo(
    () => new Set(completedIdeaSlugs),
    [completedIdeaSlugs]
  );
  const unlockedSet = useMemo(
    () => getUnlockedIdeaSetFromKeys(book, unlockedIdeaSlugs, completedIdeaSlugs),
    [book, completedIdeaSlugs, unlockedIdeaSlugs]
  );
  const tocEntries = useMemo(
    () => buildTocEntries(book, currentIdea.slug, unlockedSet, completedSet),
    [book, completedSet, currentIdea.slug, unlockedSet]
  );
  const headerState = useMemo<ReaderHeaderState>(
    () => ({
      currentIdeaTitle: currentIdea.title,
      currentCardIndex: currentItem?.pageIndexInIdea ?? 0,
      totalCardsInIdea: currentIdea.pages.length,
      completedIdeasCount: book.ideas.filter((entry) =>
        completedSet.has(getIdeaProgressKey(book.slug, entry.slug))
      ).length,
      totalIdeasCount: book.ideas.length
    }),
    [book, completedSet, currentIdea.pages.length, currentIdea.title, currentItem]
  );
  currentIndexRef.current = currentIndex;

  useEffect(() => {
    if (hasInitializedScrollRef.current) {
      return;
    }

    hasInitializedScrollRef.current = true;
    const timer = setTimeout(() => {
      listRef.current?.scrollToOffset({
        offset: initialIndexRef.current * pageViewportHeight,
        animated: false
      });
    }, 0);

    return () => {
      clearTimeout(timer);
    };
  }, [pageViewportHeight]);

  useEffect(() => {
    if (!currentItem) {
      return;
    }

    void setReaderLocation(book.slug, currentItem.ideaSlug, currentItem.pageIndexInIdea);
  }, [book.slug, currentItem]);

  const syncCurrentIndex = useCallback(
    (nextIndex: number) => {
      const safeIndex = clamp(nextIndex, 0, Math.max(sequence.length - 1, 0));
      setCurrentIndex((current) => (current === safeIndex ? current : safeIndex));
    },
    [sequence.length]
  );

  const goToIndex = useCallback(
    (index: number) => {
      const nextIndex = clamp(index, 0, Math.max(sequence.length - 1, 0));
      listRef.current?.scrollToOffset({
        offset: nextIndex * pageViewportHeight,
        animated: true
      });
      syncCurrentIndex(nextIndex);
    },
    [pageViewportHeight, sequence.length, syncCurrentIndex]
  );

  const canLeavePage = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (toIndex <= fromIndex) {
        return true;
      }

      const page = sequence[fromIndex]?.page;

      if (page?.type !== "quizQuestion") {
        return true;
      }

      return selectedAnswers[page.id] !== undefined;
    },
    [selectedAnswers, sequence]
  );

  const handleMomentumEnd: NonNullable<
    FlatListProps<ReaderSequenceItem>["onMomentumScrollEnd"]
  > = (event) => {
    const nextIndex = clamp(
      Math.round(event.nativeEvent.contentOffset.y / pageViewportHeight),
      0,
      Math.max(sequence.length - 1, 0)
    );

    if (!canLeavePage(currentIndexRef.current, nextIndex)) {
      goToIndex(currentIndexRef.current);
      return;
    }

    syncCurrentIndex(nextIndex);
  };

  const handleToggleBookmark = useCallback(async (ideaSlug: string) => {
    const next = await toggleBookmark(book.slug, ideaSlug);
    setBookmarks(next.bookmarks);
    await onRefreshProgress();
  }, [book.slug, onRefreshProgress]);

  const handleSelectAnswer = useCallback(
    (page: ReaderPage, choiceIndex: number) => {
      setSelectedAnswers((current) => ({
        ...current,
        [page.id]: choiceIndex
      }));

      void recordQuizAttempt({
        lessonId: book.slug,
        ideaId: currentIdea.slug,
        pageId: page.id,
        selectedChoice: choiceIndex,
        isCorrect: choiceIndex === page.correctChoice,
        answeredAt: new Date().toISOString()
      });
    },
    [book.slug, currentIdea.slug]
  );

  const handleCompletion = useCallback(async () => {
    if (isCompleting) {
      return;
    }

    setIsCompleting(true);
    const nextIdeaSlug = findNextIdeaSlug(book, currentIdea.slug);
    const next = await completeIdeaAndUnlockNext(book.slug, currentIdea.slug, nextIdeaSlug);
    setCompletedIdeaSlugs(next.completedIdeaSlugs);
    setUnlockedIdeaSlugs(next.unlockedIdeaSlugs);
    await onRefreshProgress();
    setIsCompleting(false);

    if (nextIdeaSlug) {
      onOpenIdea(nextIdeaSlug);
      return;
    }

    onExitToBook();
  }, [book, currentIdea.slug, isCompleting, onExitToBook, onOpenIdea, onRefreshProgress]);

  const renderReaderPage = ({ item, index }: ListRenderItemInfo<ReaderSequenceItem>) => {
    const selectedAnswer = selectedAnswers[item.page.id];
    const previousPage = sequence[index - 1]?.page;
    const previousAnswer =
      previousPage?.type === "quizQuestion"
        ? selectedAnswers[previousPage.id]
        : undefined;
    const previousCorrectChoice =
      previousPage?.type === "quizQuestion" ? previousPage.correctChoice : undefined;
    const isQuestionReady =
      item.page.type !== "quizQuestion" || selectedAnswer !== undefined;
    const showsActionButton =
      !isNovel &&
      ["recap", "quizQuestion", "quizFeedback", "completion"].includes(item.page.type);
    const isCompletionPage = item.page.type === "completion";
    const nextIdeaSlug = findNextIdeaSlug(book, item.ideaSlug);

    return (
      <ReaderSequenceCard
        item={item}
        isNovel={isNovel}
        bodyTopOffset={bodyTopOffset}
        bottomInset={bottomInset}
        viewportHeight={pageViewportHeight}
        surfaceColor={book.theme.surface}
        accentColor={book.theme.accent}
        isBookmarked={bookmarks.includes(getIdeaProgressKey(book.slug, item.ideaSlug))}
        isCompleted={completedIdeaSlugs.includes(getIdeaProgressKey(book.slug, item.ideaSlug))}
        selectedAnswer={selectedAnswer}
        previousAnswer={previousAnswer}
        previousCorrectChoice={previousCorrectChoice}
        page={item.page}
        showsActionButton={showsActionButton}
        isActionDisabled={!isQuestionReady || isCompleting}
        actionLabel={
          isCompletionPage
            ? isCompleting
              ? "이동 중..."
              : nextIdeaSlug
                ? item.page.ctaLabel ?? "다음 아이디어 열기"
                : item.page.ctaLabel ?? "레슨으로 돌아가기"
            : item.page.type === "quizQuestion" && selectedAnswer === undefined
              ? "답을 먼저 선택해 주세요"
              : item.page.ctaLabel ?? "계속하기"
        }
        onSelectAnswer={(choiceIndex) => handleSelectAnswer(item.page, choiceIndex)}
        onToggleBookmark={() => void handleToggleBookmark(item.ideaSlug)}
        onActionPress={() => {
          if (isCompletionPage) {
            void handleCompletion();
            return;
          }

          goToIndex(index + 1);
        }}
      />
    );
  };

  return (
    <View style={[styles.readerShell, { backgroundColor: book.theme.shell }]}>
      <IdeaTocSheet
        book={book}
        entries={tocEntries}
        onClose={() => setIsTocVisible(false)}
        onOpenIdea={(ideaSlug) => {
          setIsTocVisible(false);

          if (ideaSlug !== currentIdea.slug) {
            onOpenIdea(ideaSlug);
          }
        }}
        visible={isTocVisible}
      />

      <View
        style={[
          styles.readerHeaderWrap,
          {
            paddingTop: insets.top + 14
          }
        ]}
        onLayout={(event) => {
          const nextHeight = event.nativeEvent.layout.height;
          if (Math.abs(nextHeight - headerHeight) > 1) {
            setHeaderHeight(nextHeight);
          }
        }}
      >
        <View style={styles.readerHeader}>
          <View style={styles.readerHeaderRow}>
            <RoundButton label="<" onPress={onBack} />
            <Pressable
              onPress={() => setIsTocVisible(true)}
              style={({ pressed }) => [
                styles.readerTocChip,
                pressed && styles.pressed
              ]}
            >
              <Text style={styles.readerTocChipEyebrow}>현재 아이디어</Text>
              <Text style={styles.readerIdeaLabel} numberOfLines={1}>
                {headerState.currentIdeaTitle}
              </Text>
            </Pressable>
            <RoundButton label="≡" onPress={() => setIsTocVisible(true)} />
          </View>
          <View style={styles.readerStatsRow}>
            <View style={styles.readerStatChip}>
              <Text style={styles.readerStatChipText}>
                카드 {headerState.currentCardIndex + 1}/{headerState.totalCardsInIdea}
              </Text>
            </View>
            <View style={styles.readerStatChip}>
              <Text style={styles.readerStatChipText}>
                전체 {headerState.completedIdeasCount}/{headerState.totalIdeasCount}
              </Text>
            </View>
          </View>
          <View style={styles.readerProgressRow}>
            {currentIdea.pages.map((page, index) => (
              <View
                key={page.id}
                style={[
                  styles.readerProgressSegment,
                  {
                    backgroundColor:
                      index <= (currentItem?.pageIndexInIdea ?? 0)
                        ? book.theme.accent
                        : "rgba(120,86,56,0.14)"
                  }
                ]}
              />
            ))}
          </View>
          <View style={styles.readerOverallProgressTrack}>
            <View
              style={[
                styles.readerOverallProgressFill,
                {
                  width: `${Math.max(
                    8,
                    ((headerState.completedIdeasCount +
                      (completedSet.has(getIdeaProgressKey(book.slug, currentIdea.slug)) ? 0 : 1)) /
                      Math.max(headerState.totalIdeasCount, 1)) *
                      100
                  )}%`,
                  backgroundColor: book.theme.accentStrong
                }
              ]}
            />
          </View>
        </View>
      </View>

      <FlatList
        ref={listRef}
        data={sequence}
        keyExtractor={(item) => item.id}
        renderItem={renderReaderPage}
        bounces={false}
        showsVerticalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumEnd}
        scrollEventThrottle={16}
        pagingEnabled
        decelerationRate="fast"
        contentContainerStyle={{
          paddingBottom: bottomInset
        }}
        getItemLayout={(_, index) => ({
          length: pageViewportHeight,
          offset: pageViewportHeight * index,
          index
        })}
      />
    </View>
  );
}

function IdeaTocSheet({
  book,
  entries,
  visible,
  onClose,
  onOpenIdea
}: {
  book: Book;
  entries: TocEntry[];
  visible: boolean;
  onClose: () => void;
  onOpenIdea: (ideaSlug: string) => void;
}) {
  return (
    <Modal
      animationType="slide"
      onRequestClose={onClose}
      transparent
      visible={visible}
    >
      <Pressable onPress={onClose} style={styles.tocBackdrop}>
        <Pressable onPress={() => {}} style={styles.tocSheet}>
          <View style={styles.tocHeader}>
            <View style={{ flex: 1 }}>
              <Text style={styles.tocEyebrow}>TABLE OF CONTENTS</Text>
              <Text style={styles.tocTitle} numberOfLines={2}>
                {book.title}
              </Text>
            </View>
            <RoundButton label="X" onPress={onClose} />
          </View>

          <View style={styles.tocList}>
            {entries.map((entry, index) => {
              const isLocked = entry.state === "locked";

              return (
                <Pressable
                  disabled={isLocked}
                  key={entry.ideaId}
                  onPress={() => onOpenIdea(entry.ideaId)}
                  style={({ pressed }) => [
                    styles.tocItem,
                    entry.state === "current" ? styles.tocItemCurrent : null,
                    isLocked ? styles.tocItemLocked : null,
                    pressed && !isLocked ? styles.pressed : null
                  ]}
                >
                  <View style={styles.tocItemMeta}>
                    <Text style={styles.tocItemIndex}>#{index + 1}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.tocItemTitle}>{entry.title}</Text>
                      <Text style={styles.tocItemState}>
                        {entry.state === "completed"
                          ? "완료"
                          : entry.state === "current"
                            ? "현재 읽는 중"
                            : entry.state === "available"
                              ? "열림"
                              : "잠김"}
                      </Text>
                    </View>
                  </View>
                  <Text style={styles.tocItemAction}>
                    {isLocked ? "잠김" : entry.state === "current" ? "현재" : "열기"}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function ReaderSequenceCard({
  item,
  isNovel,
  bodyTopOffset,
  bottomInset,
  viewportHeight,
  surfaceColor,
  accentColor,
  page,
  isBookmarked,
  isCompleted,
  selectedAnswer,
  previousAnswer,
  previousCorrectChoice,
  showsActionButton,
  isActionDisabled,
  actionLabel,
  onSelectAnswer,
  onToggleBookmark,
  onActionPress
}: {
  item: ReaderSequenceItem;
  isNovel: boolean;
  bodyTopOffset: number;
  bottomInset: number;
  viewportHeight: number;
  surfaceColor: string;
  accentColor: string;
  page: ReaderPage;
  isBookmarked: boolean;
  isCompleted: boolean;
  selectedAnswer?: number;
  previousAnswer?: number;
  previousCorrectChoice?: number;
  showsActionButton: boolean;
  isActionDisabled: boolean;
  actionLabel: string;
  onSelectAnswer: (choiceIndex: number) => void;
  onToggleBookmark: () => void;
  onActionPress: () => void;
}) {
  return (
    <View
      style={[
        styles.readerPageWrap,
        {
          height: viewportHeight,
          paddingTop: bodyTopOffset,
          paddingBottom: bottomInset
        }
      ]}
    >
      <View
        style={[
          styles.readerPageCard,
          isNovel ? styles.readerPageCardNovel : styles.readerPageCardInsight,
          !isNovel
            ? {
                backgroundColor: withOpacity(surfaceColor, 0.92),
                borderColor: withOpacity(accentColor, 0.08)
              }
            : null
        ]}
      >
        <View style={[styles.readerPageContent, isNovel ? styles.readerPageContentNovel : null]}>
          {!isNovel && page.kicker ? (
            <Text style={[styles.readerKicker, { color: accentColor }]}>
              {page.kicker}
            </Text>
          ) : null}
          <ReaderPageBody
            page={page}
            selectedAnswer={selectedAnswer}
            previousAnswer={previousAnswer}
            previousCorrectChoice={previousCorrectChoice}
            isBookmarked={isBookmarked}
            isCompleted={isCompleted}
            onSelectAnswer={onSelectAnswer}
            onToggleBookmark={onToggleBookmark}
          />
        </View>

        {!isNovel ? (
          showsActionButton ? (
            <View style={styles.readerActionArea}>
              <PrimaryButton
                label={actionLabel}
                disabled={isActionDisabled}
                onPress={onActionPress}
              />
            </View>
          ) : (
            <View style={styles.readerActionArea}>
              <Text style={styles.swipeHint}>위로 넘겨 계속 읽기</Text>
            </View>
          )
        ) : null}
      </View>
    </View>
  );
}

function ReaderPageBody({
  page,
  selectedAnswer,
  previousAnswer,
  previousCorrectChoice,
  isBookmarked,
  isCompleted,
  onSelectAnswer,
  onToggleBookmark
}: {
  page: ReaderPage;
  selectedAnswer?: number;
  previousAnswer?: number;
  previousCorrectChoice?: number;
  isBookmarked: boolean;
  isCompleted: boolean;
  onSelectAnswer: (choiceIndex: number) => void;
  onToggleBookmark: () => void;
}) {
  if (page.type === "recap") {
    return (
      <View style={styles.cardSurface}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={styles.cardEyebrow}>RECAP CARD</Text>
            <Text style={styles.recapTitle}>{page.title}</Text>
          </View>
          <Pressable
            onPress={onToggleBookmark}
            style={[
              styles.bookmarkButton,
              isBookmarked ? styles.bookmarkButtonActive : null
            ]}
          >
            <Text
              style={[
                styles.bookmarkButtonText,
                isBookmarked ? styles.bookmarkButtonTextActive : null
              ]}
            >
              Save
            </Text>
          </Pressable>
        </View>
        <View style={{ marginTop: 22, gap: 16 }}>
          {page.bullets?.map((bullet) => (
            <View key={bullet} style={styles.bulletRow}>
              <View style={styles.bulletDot} />
              <Text style={styles.bulletText}>{bullet}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (page.type === "quizQuestion") {
    return (
      <View style={{ gap: 18 }}>
        <View style={styles.cardSurface}>
          <Text style={styles.cardEyebrow}>QUICK PRACTICE</Text>
          <Text style={styles.questionTitle}>{page.question}</Text>
        </View>
        <View style={{ gap: 14 }}>
          {page.choices?.map((choice, index) => (
            <Pressable
              key={choice}
              onPress={() => onSelectAnswer(index)}
              style={[
                styles.choiceCard,
                selectedAnswer === index ? styles.choiceCardSelected : null
              ]}
            >
              <Text
                style={[
                  styles.choiceText,
                  selectedAnswer === index ? styles.choiceTextSelected : null
                ]}
              >
                {choice}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    );
  }

  if (page.type === "quizFeedback") {
    const answerTone =
      previousAnswer === undefined
        ? "다음으로 넘어가면 해설이 이어집니다."
        : typeof previousCorrectChoice === "number"
          ? previousAnswer === previousCorrectChoice
            ? "좋은 판단입니다."
            : "괜찮습니다. 핵심만 다시 잡으면 됩니다."
          : "";

    return (
      <View style={[styles.cardSurface, { gap: 16 }]}>
        <View style={styles.feedbackHeader}>
          <View
            style={[
              styles.feedbackBadge,
              isCompleted ? styles.feedbackBadgeDone : null
            ]}
          >
            <Text style={styles.feedbackBadgeText}>OK</Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.cardEyebrow}>FEEDBACK</Text>
            <Text style={styles.feedbackTitle}>{page.title}</Text>
          </View>
        </View>
        {answerTone ? <Text style={styles.feedbackTone}>{answerTone}</Text> : null}
        <Text style={styles.feedbackBody}>{page.explanation}</Text>
      </View>
    );
  }

  if (page.type === "completion") {
    return (
      <View style={[styles.cardSurface, styles.completionSurface]}>
        <Text style={styles.cardEyebrow}>IDEA COMPLETE</Text>
        {page.title ? <Text style={styles.completionTitle}>{page.title}</Text> : null}
        {page.body ? <Text style={styles.completionBody}>{page.body}</Text> : null}
        <View style={styles.completionBadge}>
          <Text style={styles.completionBadgeText}>
            {isCompleted ? "다음 아이디어 준비 완료" : "퀴즈 완료 시 다음 아이디어 해금"}
          </Text>
        </View>
      </View>
    );
  }

  if (page.type === "storyWithImage") {
    return (
      <View style={{ gap: 18 }}>
        <View>
          <Text style={styles.readerStoryTitle}>{page.title}</Text>
          <Text style={styles.readerStoryBody}>{page.body}</Text>
        </View>
        {page.image ? (
          <SceneIllustration
            scene={page.image}
            title={page.title ?? ""}
            style={styles.readerSceneIllustration}
          />
        ) : null}
      </View>
    );
  }

  return (
    <View>
      {page.title ? <Text style={styles.readerStoryTitle}>{page.title}</Text> : null}
      <Text style={styles.readerStoryBody}>{page.body}</Text>
    </View>
  );
}

function RoundButton({
  label,
  onPress,
  disabled = false
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.roundButton,
        disabled ? styles.roundButtonDisabled : null,
        pressed && !disabled ? styles.pressed : null
      ]}
    >
      <Text style={[styles.roundButtonText, disabled ? styles.roundButtonTextDisabled : null]}>
        {label}
      </Text>
    </Pressable>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
    </View>
  );
}

function PrimaryButton({
  label,
  onPress,
  disabled = false,
  style
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.primaryButton,
        disabled ? styles.primaryButtonDisabled : null,
        pressed && !disabled ? styles.pressed : null,
        style
      ]}
    >
      <Text
        style={[
          styles.primaryButtonText,
          disabled ? styles.primaryButtonTextDisabled : null
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function MissingScreen({ onGoHome }: { onGoHome: () => void }) {
  return (
    <SafeAreaView style={styles.bootShell}>
      <View style={styles.bootCard}>
        <Text style={styles.bootEyebrow}>MISSING</Text>
        <Text style={styles.bootTitle}>This screen is no longer available.</Text>
        <Text style={styles.bootBody}>
          찾는 책이나 아이디어를 열 수 없습니다. 홈으로 돌아가 다시 시작하세요.
        </Text>
        <PrimaryButton label="Go Home" onPress={onGoHome} style={{ marginTop: 20 }} />
      </View>
    </SafeAreaView>
  );
}

function getContinueState(books: Book[], progress: ProgressSnapshot) {
  if (!progress.currentLessonId) {
    return null;
  }

  const currentBook = books.find((book) => book.slug === progress.currentLessonId);

  if (!currentBook) {
    return null;
  }

  const completedSet = new Set(progress.completedIdeaSlugs);
  const unlockedSet = getUnlockedIdeaSet(currentBook, progress);
  const lastIdea =
    progress.currentIdeaId &&
    currentBook.ideas.find((idea) => idea.slug === progress.currentIdeaId);

  if (
    lastIdea &&
    unlockedSet.has(getIdeaProgressKey(currentBook.slug, lastIdea.slug)) &&
    !completedSet.has(getIdeaProgressKey(currentBook.slug, lastIdea.slug))
  ) {
    return { book: currentBook, idea: lastIdea, label: "이어서 읽기" };
  }

  const nextIdea = currentBook.ideas.find(
    (idea) =>
      unlockedSet.has(getIdeaProgressKey(currentBook.slug, idea.slug)) &&
      !completedSet.has(getIdeaProgressKey(currentBook.slug, idea.slug))
  );

  if (!nextIdea) {
    return { book: currentBook, idea: currentBook.ideas[0], label: "다시 펼쳐보기" };
  }

  return {
    book: currentBook,
    idea: nextIdea,
    label: isNovelBook(currentBook) ? "다음 챕터" : "다음 아이디어"
  };
}

function isNovelBook(book: Book) {
  return (book.contentMode ?? "insight") === "novel";
}

function getSectionCountLabel(book: Book) {
  return `${book.ideas.length} ${isNovelBook(book) ? "chapters" : "ideas"}`;
}

function getLibraryBanner(libraryState: LibraryLoadResult) {
  if (!libraryState.note || libraryState.source !== "demo") {
    return null;
  }

  if (libraryState.reason === "load-error") {
    return {
      tone: "danger" as const,
      label: "REMOTE CONTENT ERROR",
      body: `${libraryState.note} 네트워크, Supabase 설정, 또는 마이그레이션 상태를 확인하세요.`
    };
  }

  if (libraryState.reason === "missing-config") {
    return {
      tone: "warning" as const,
      label: "DEMO MODE",
      body: `${libraryState.note} EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY를 확인하세요.`
    };
  }

  return {
    tone: "warning" as const,
    label: "EMPTY LIBRARY",
    body: libraryState.note
  };
}

function findBookBySlug(books: Book[], bookSlug: string) {
  return books.find((book) => book.slug === bookSlug) ?? null;
}

function findIdeaBySlug(books: Book[], bookSlug: string, ideaSlug: string) {
  const book = findBookBySlug(books, bookSlug);

  if (!book) {
    return null;
  }

  return book.ideas.find((idea) => idea.slug === ideaSlug) ?? null;
}

function findNextIdeaSlug(book: Book, ideaSlug: string) {
  const currentIndex = book.ideas.findIndex((idea) => idea.slug === ideaSlug);

  if (currentIndex < 0 || currentIndex === book.ideas.length - 1) {
    return null;
  }

  return book.ideas[currentIndex + 1]?.slug ?? null;
}

function buildReaderSequence(
  book: Book,
  initialIdeaSlug: string,
  contentMode: Book["contentMode"] = "insight"
) {
  const scopedIdeas =
    contentMode === "novel"
      ? book.ideas
      : book.ideas.filter((entry) => entry.slug === initialIdeaSlug);

  let globalIndex = 0;

  return scopedIdeas.flatMap((entry) =>
    entry.pages.map((page, pageIndexInIdea) => {
      const item: ReaderSequenceItem = {
        id: `${entry.slug}:${page.id}:${pageIndexInIdea}`,
        bookSlug: book.slug,
        ideaSlug: entry.slug,
        ideaTitle: entry.title,
        pageIndexInIdea,
        globalIndex,
        page
      };

      globalIndex += 1;
      return item;
    })
  );
}

function resolveSequenceAnchor(
  sequence: ReaderSequenceItem[],
  ideaSlug: string,
  pageIndex: number
) {
  const exactMatch = sequence.findIndex(
    (item) => item.ideaSlug === ideaSlug && item.pageIndexInIdea === pageIndex
  );

  if (exactMatch >= 0) {
    return exactMatch;
  }

  const chapterMatch = sequence.findIndex((item) => item.ideaSlug === ideaSlug);
  return chapterMatch >= 0 ? chapterMatch : 0;
}

function getCurrentChapterFromSequence(
  sequence: ReaderSequenceItem[],
  globalIndex: number
) {
  if (sequence.length === 0) {
    return null;
  }

  return sequence[clamp(globalIndex, 0, sequence.length - 1)] ?? null;
}

function withOpacity(color: string, opacity: number) {
  if (color.startsWith("#")) {
    const hex = color.replace("#", "");
    const normalized =
      hex.length === 3
        ? hex
            .split("")
            .map((value) => value + value)
            .join("")
        : hex;
    const value = Number.parseInt(normalized, 16);

    if (Number.isFinite(value)) {
      const r = (value >> 16) & 255;
      const g = (value >> 8) & 255;
      const b = value & 255;
      return `rgba(${r}, ${g}, ${b}, ${opacity})`;
    }
  }

  if (color.startsWith("rgb(")) {
    return color.replace("rgb(", "rgba(").replace(")", `, ${opacity})`);
  }

  if (color.startsWith("rgba(")) {
    return color.replace(/rgba\(([^,]+),([^,]+),([^,]+),[^)]+\)/, `rgba($1,$2,$3,${opacity})`);
  }

  return color;
}

function getPrimaryIdea(book: Book, progress: ProgressSnapshot) {
  const completedSet = new Set(progress.completedIdeaSlugs);
  const unlockedSet = getUnlockedIdeaSet(book, progress);

  if (progress.currentLessonId === book.slug && progress.currentIdeaId) {
    const lastIdea = book.ideas.find((idea) => idea.slug === progress.currentIdeaId);

    if (
      lastIdea &&
      unlockedSet.has(getIdeaProgressKey(book.slug, lastIdea.slug)) &&
      !completedSet.has(getIdeaProgressKey(book.slug, lastIdea.slug))
    ) {
      return lastIdea;
    }
  }

  return (
    book.ideas.find(
      (idea) =>
        unlockedSet.has(getIdeaProgressKey(book.slug, idea.slug)) &&
        !completedSet.has(getIdeaProgressKey(book.slug, idea.slug))
    ) ??
    book.ideas[0] ??
    null
  );
}

function getSavedSelectedAnswers(
  progress: ProgressSnapshot,
  lessonId: string,
  ideaId: string
) {
  return Object.fromEntries(
    progress.quizAttempts
      .filter((attempt) => attempt.lessonId === lessonId && attempt.ideaId === ideaId)
      .map((attempt) => [attempt.pageId, attempt.selectedChoice])
  );
}

function getUnlockedIdeaSet(book: Book, progress: ProgressSnapshot) {
  return getUnlockedIdeaSetFromKeys(book, progress.unlockedIdeaSlugs, progress.completedIdeaSlugs);
}

function getUnlockedIdeaSetFromKeys(
  book: Book,
  unlockedIdeaSlugs: string[],
  completedIdeaSlugs: string[]
) {
  const set = new Set<string>([
    ...unlockedIdeaSlugs,
    ...completedIdeaSlugs
  ]);

  if (book.ideas[0]) {
    set.add(getIdeaProgressKey(book.slug, book.ideas[0].slug));
  }

  return set;
}

function buildTocEntries(
  book: Book,
  currentIdeaSlug: string,
  unlockedSet: Set<string>,
  completedSet: Set<string>
): TocEntry[] {
  return book.ideas.map((entry) => {
    const key = getIdeaProgressKey(book.slug, entry.slug);

    return {
      ideaId: entry.slug,
      title: entry.title,
      durationMin: entry.durationMin,
      state:
        entry.slug === currentIdeaSlug
          ? "current"
          : completedSet.has(key)
            ? "completed"
            : unlockedSet.has(key)
              ? "available"
              : "locked"
    };
  });
}

const styles = StyleSheet.create({
  rootShell: {
    flex: 1,
    backgroundColor: "#ffffff"
  },
  homeContent: {
    paddingTop: 8,
    paddingHorizontal: 18,
    paddingBottom: 28,
    gap: 22
  },
  libraryNoticeCard: {
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1
  },
  libraryNoticeCardWarning: {
    backgroundColor: "#fff8eb",
    borderColor: "#eed3a6"
  },
  libraryNoticeCardDanger: {
    backgroundColor: "#fff2ef",
    borderColor: "#efb5a8"
  },
  libraryNoticeEyebrow: {
    color: "#8a5d17",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.1
  },
  libraryNotice: {
    marginTop: 6,
    color: "#7b6248",
    fontSize: 13,
    lineHeight: 20
  },
  emptyCard: {
    borderRadius: 30,
    backgroundColor: "#ffffff",
    paddingHorizontal: 22,
    paddingVertical: 24
  },
  emptyTitle: {
    color: "#371104",
    fontSize: 22,
    fontWeight: "700"
  },
  emptyBody: {
    marginTop: 10,
    color: "#6c5442",
    fontSize: 15,
    lineHeight: 24
  },
  continueCard: {
    overflow: "hidden",
    borderRadius: 34,
    backgroundColor: "#351003",
    shadowColor: "#2a1202",
    shadowOpacity: 0.22,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 7
  },
  continueHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    paddingHorizontal: 20,
    paddingTop: 20
  },
  continueEyebrow: {
    color: "rgba(255,255,255,0.58)",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
    textTransform: "uppercase"
  },
  continueTitle: {
    marginTop: 8,
    color: "#ffffff",
    fontSize: 24,
    fontWeight: "700"
  },
  continueMeta: {
    marginTop: 8,
    color: "rgba(255,255,255,0.7)",
    fontSize: 13
  },
  continueAvatar: {
    width: 64,
    height: 64
  },
  continueFooter: {
    marginTop: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(255,255,255,0.08)",
    paddingHorizontal: 20,
    paddingVertical: 16
  },
  continueFooterText: {
    color: "rgba(255,255,255,0.86)",
    fontSize: 14,
    fontWeight: "600"
  },
  continueFooterArrow: {
    color: "rgba(255,255,255,0.92)",
    fontSize: 18,
    fontWeight: "700"
  },
  sectionHeader: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between"
  },
  sectionEyebrow: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.7,
    color: "#866955"
  },
  sectionTitle: {
    marginTop: 8,
    fontSize: 32,
    lineHeight: 34,
    letterSpacing: -1.4,
    fontWeight: "700",
    color: "#2d1408"
  },
  sectionLink: {
    color: "#8d5e07",
    fontSize: 14,
    fontWeight: "700"
  },
  featuredBookCard: {
    borderRadius: 34,
    backgroundColor: "rgba(255,255,255,0.78)",
    paddingHorizontal: 18,
    paddingVertical: 18,
    shadowColor: "#371c06",
    shadowOpacity: 0.12,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5
  },
  featuredBookCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12
  },
  featuredBookCategory: {
    color: "#fff8f0"
  },
  featuredBookIdeas: {
    color: "#7a614a",
    fontSize: 13,
    fontWeight: "700"
  },
  featuredBookCardBody: {
    marginTop: 16,
    alignItems: "center",
    gap: 18
  },
  featuredCover: {
    width: 172
  },
  featuredBookText: {
    width: "100%",
    gap: 8,
    alignItems: "flex-start"
  },
  featuredBookTitle: {
    fontSize: 22,
    lineHeight: 26,
    letterSpacing: -0.8,
    fontWeight: "700",
    color: "#2d1408"
  },
  featuredBookSubtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: "#6e5643"
  },
  featuredBookAuthor: {
    fontSize: 13,
    fontWeight: "700",
    color: "#7f6244"
  },
  featuredBookDescription: {
    fontSize: 13,
    lineHeight: 20,
    color: "#725844"
  },
  featuredBookFooter: {
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: "rgba(66,38,16,0.08)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  featuredBookFooterText: {
    fontSize: 14,
    fontWeight: "700",
    color: "#8d5e07"
  },
  featuredBookFooterArrow: {
    fontSize: 16,
    fontWeight: "800",
    color: "#8d5e07"
  },
  bookList: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12
  },
  bookListCard: {
    gap: 12,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.78)",
    padding: 12,
    shadowColor: "#371c06",
    shadowOpacity: 0.1,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5
  },
  compactCover: {
    width: "100%",
    alignSelf: "stretch"
  },
  bookListBody: {
    gap: 8
  },
  bookCategory: {
    alignSelf: "flex-start",
    borderRadius: 999,
    overflow: "hidden",
    paddingHorizontal: 10,
    paddingVertical: 5,
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.3
  },
  bookListTitle: {
    fontSize: 18,
    lineHeight: 22,
    letterSpacing: -0.5,
    fontWeight: "700",
    color: "#2d1408"
  },
  bookListSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: "#6e5643"
  },
  bookListFooter: {
    marginTop: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  bookListFooterText: {
    fontSize: 14,
    color: "#775c48"
  },
  bookListLink: {
    fontSize: 14,
    fontWeight: "700",
    color: "#8d5e07"
  },
  bookScreenContent: {
    paddingHorizontal: 18,
    paddingBottom: 30
  },
  bookTopRow: {
    marginTop: 6,
    marginBottom: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between"
  },
  roundButton: {
    width: 48,
    height: 48,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.75)"
  },
  roundButtonDisabled: {
    backgroundColor: "rgba(255,255,255,0.58)"
  },
  roundButtonText: {
    fontSize: 20,
    fontWeight: "700",
    color: "#3b1707"
  },
  roundButtonTextDisabled: {
    color: "#8f7968"
  },
  progressBadge: {
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.72)",
    paddingHorizontal: 16,
    paddingVertical: 10
  },
  progressBadgeText: {
    color: "#6d533c",
    fontSize: 14,
    fontWeight: "700"
  },
  detailCover: {
    width: 226
  },
  bookTitleBlock: {
    alignItems: "center",
    marginTop: 26
  },
  bookTitle: {
    marginTop: 14,
    textAlign: "center",
    fontSize: 42,
    lineHeight: 48,
    letterSpacing: -1.6,
    color: "#2d1408",
    fontWeight: "700"
  },
  bookSubtitle: {
    marginTop: 16,
    textAlign: "center",
    fontSize: 20,
    lineHeight: 28,
    color: "#5f4738"
  },
  bookAuthor: {
    marginTop: 6,
    textAlign: "center",
    fontSize: 16,
    fontWeight: "600",
    color: "#765a49"
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 24
  },
  statCard: {
    flex: 1,
    borderRadius: 28,
    backgroundColor: "rgba(255,255,255,0.78)",
    paddingHorizontal: 16,
    paddingVertical: 18,
    shadowColor: "#371c06",
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4
  },
  statLabel: {
    color: "#8d6c57",
    fontSize: 14
  },
  statValue: {
    marginTop: 12,
    fontSize: 34,
    lineHeight: 36,
    letterSpacing: -1.3,
    fontWeight: "700",
    color: "#2d1408"
  },
  descriptionCard: {
    marginTop: 18,
    borderRadius: 30,
    backgroundColor: "rgba(255,255,255,0.76)",
    padding: 20,
    shadowColor: "#371c06",
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4
  },
  cardEyebrow: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.7,
    color: "#8d6c57"
  },
  descriptionText: {
    marginTop: 14,
    fontSize: 18,
    lineHeight: 30,
    color: "#3d1807"
  },
  primaryButton: {
    borderRadius: 999,
    backgroundColor: "#451103",
    paddingHorizontal: 24,
    paddingVertical: 20,
    shadowColor: "#4f2005",
    shadowOpacity: 0.24,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6
  },
  primaryButtonDisabled: {
    backgroundColor: "#c4b9a6",
    shadowOpacity: 0
  },
  primaryButtonText: {
    textAlign: "center",
    color: "#ffffff",
    fontSize: 20,
    fontWeight: "700"
  },
  primaryButtonTextDisabled: {
    color: "rgba(255,255,255,0.8)"
  },
  ideaList: {
    marginTop: 18,
    gap: 14
  },
  ideaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
    borderRadius: 32,
    backgroundColor: "rgba(255,255,255,0.8)",
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.05)",
    paddingHorizontal: 16,
    paddingVertical: 16,
    shadowColor: "#371c06",
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4
  },
  ideaRowPrimary: {
    borderColor: "#d8a332",
    borderWidth: 2
  },
  ideaRowLocked: {
    opacity: 0.62
  },
  ideaAvatar: {
    width: 60,
    height: 60
  },
  ideaTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  ideaTitle: {
    flex: 1,
    fontSize: 24,
    lineHeight: 28,
    letterSpacing: -0.9,
    fontWeight: "700",
    color: "#2d1408"
  },
  ideaBookmark: {
    color: "#8d5e07",
    fontSize: 12,
    fontWeight: "800"
  },
  ideaMeta: {
    marginTop: 6,
    fontSize: 14,
    color: "#6b5548"
  },
  ideaActionBadge: {
    minWidth: 52,
    height: 52,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center"
  },
  ideaCompletedBadge: {
    backgroundColor: "#28b463"
  },
  ideaPrimaryBadge: {
    backgroundColor: "#451103"
  },
  ideaLockedBadge: {
    backgroundColor: "#b9ae9f"
  },
  ideaIdleBadge: {
    backgroundColor: "#f3ead0"
  },
  ideaActionText: {
    fontSize: 16,
    fontWeight: "800",
    color: "#451103"
  },
  ideaActionTextLight: {
    color: "#ffffff"
  },
  readerShell: {
    flex: 1
  },
  readerHeaderWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    paddingHorizontal: 18
  },
  readerHeader: {
    borderRadius: 28,
    backgroundColor: "#ffffff",
    paddingHorizontal: 14,
    paddingVertical: 14,
    shadowColor: "#2a1202",
    shadowOpacity: 0.06,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3
  },
  readerHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10
  },
  readerTocChip: {
    flex: 1,
    borderRadius: 22,
    backgroundColor: "#f7f1e4",
    paddingHorizontal: 14,
    paddingVertical: 12
  },
  readerTocChipEyebrow: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: "#8d6c57"
  },
  readerBookLabel: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.6,
    color: "#8d6c57"
  },
  readerIdeaLabel: {
    marginTop: 4,
    fontSize: 16,
    fontWeight: "700",
    color: "#2c1207"
  },
  readerStatsRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 12
  },
  readerStatChip: {
    borderRadius: 999,
    backgroundColor: "#f3eadf",
    paddingHorizontal: 12,
    paddingVertical: 8
  },
  readerStatChipText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#6d533c"
  },
  readerProgressRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 14
  },
  readerProgressSegment: {
    flex: 1,
    height: 8,
    borderRadius: 999
  },
  readerOverallProgressTrack: {
    marginTop: 10,
    height: 6,
    borderRadius: 999,
    backgroundColor: "rgba(77, 43, 17, 0.12)",
    overflow: "hidden"
  },
  readerOverallProgressFill: {
    height: "100%",
    borderRadius: 999
  },
  readerPageWrap: {
    width: "100%",
    paddingHorizontal: 18
  },
  readerPageCard: {
    flex: 1,
    overflow: "hidden"
  },
  readerPageCardNovel: {
    paddingBottom: 0
  },
  readerPageCardInsight: {
    borderRadius: 34,
    borderWidth: 1,
    padding: 22,
    shadowColor: "#371c06",
    shadowOpacity: 0.08,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5
  },
  readerPageContent: {
    gap: 14
  },
  readerPageContentNovel: {
    paddingBottom: 2
  },
  readerActionArea: {
    marginTop: 18
  },
  readerKicker: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.7
  },
  readerStoryTitle: {
    fontSize: 40,
    lineHeight: 48,
    letterSpacing: -1.2,
    color: "#2c1207",
    fontWeight: "700"
  },
  readerStoryBody: {
    marginTop: 16,
    fontSize: 21,
    lineHeight: 33,
    letterSpacing: -0.2,
    color: "#3d1807"
  },
  readerSceneIllustration: {
    minHeight: 228
  },
  swipeHint: {
    textAlign: "center",
    fontSize: 15,
    fontWeight: "700",
    color: "#8d6c57"
  },
  cardSurface: {
    borderRadius: 34,
    backgroundColor: "rgba(255,255,255,0.8)",
    padding: 22,
    shadowColor: "#371c06",
    shadowOpacity: 0.1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 5
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start"
  },
  bookmarkButton: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.1)",
    backgroundColor: "#f8f0d7",
    paddingHorizontal: 14,
    paddingVertical: 10
  },
  bookmarkButtonActive: {
    borderColor: "#d39b22",
    backgroundColor: "#f8e1a0"
  },
  bookmarkButtonText: {
    color: "#6d533c",
    fontSize: 13,
    fontWeight: "700"
  },
  bookmarkButtonTextActive: {
    color: "#4b1800"
  },
  recapTitle: {
    marginTop: 12,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -1.4,
    fontWeight: "700",
    color: "#2c1207"
  },
  bulletRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "flex-start"
  },
  bulletDot: {
    width: 10,
    height: 10,
    borderRadius: 999,
    marginTop: 11,
    backgroundColor: "#b87904"
  },
  bulletText: {
    flex: 1,
    fontSize: 18,
    lineHeight: 29,
    color: "#3f1908"
  },
  questionTitle: {
    marginTop: 14,
    fontSize: 40,
    lineHeight: 44,
    letterSpacing: -1.6,
    fontWeight: "700",
    color: "#2c1207"
  },
  choiceCard: {
    borderRadius: 30,
    borderWidth: 1,
    borderColor: "rgba(0,0,0,0.06)",
    backgroundColor: "rgba(255,255,255,0.82)",
    paddingHorizontal: 20,
    paddingVertical: 22
  },
  choiceCardSelected: {
    borderColor: "#d39b22",
    backgroundColor: "#f6d47b"
  },
  choiceText: {
    fontSize: 22,
    lineHeight: 34,
    color: "#3d1807"
  },
  choiceTextSelected: {
    color: "#341108",
    fontWeight: "700"
  },
  feedbackHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14
  },
  feedbackBadge: {
    width: 48,
    height: 48,
    borderRadius: 999,
    backgroundColor: "#f6d47b",
    alignItems: "center",
    justifyContent: "center"
  },
  feedbackBadgeDone: {
    backgroundColor: "#28b463"
  },
  feedbackBadgeText: {
    color: "#341108",
    fontSize: 13,
    fontWeight: "800"
  },
  feedbackTitle: {
    marginTop: 8,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -1.3,
    fontWeight: "700",
    color: "#2c1207"
  },
  feedbackTone: {
    color: "#8d5e07",
    fontSize: 17,
    fontWeight: "700"
  },
  feedbackBody: {
    fontSize: 20,
    lineHeight: 33,
    color: "#3d1807"
  },
  completionSurface: {
    gap: 18,
    justifyContent: "center",
    minHeight: 320
  },
  completionTitle: {
    marginTop: 10,
    fontSize: 38,
    lineHeight: 42,
    letterSpacing: -1.5,
    fontWeight: "700",
    color: "#2c1207"
  },
  completionBody: {
    fontSize: 20,
    lineHeight: 32,
    color: "#3d1807"
  },
  completionBadge: {
    borderRadius: 24,
    backgroundColor: "#f7ead4",
    paddingHorizontal: 16,
    paddingVertical: 14
  },
  completionBadgeText: {
    fontSize: 15,
    fontWeight: "700",
    color: "#6a4b36"
  },
  tocBackdrop: {
    flex: 1,
    backgroundColor: "rgba(26, 14, 6, 0.32)",
    justifyContent: "flex-end"
  },
  tocSheet: {
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    backgroundColor: "#fffaf3",
    paddingHorizontal: 18,
    paddingTop: 18,
    paddingBottom: 28
  },
  tocHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12
  },
  tocEyebrow: {
    fontSize: 11,
    fontWeight: "800",
    letterSpacing: 1.5,
    color: "#8d6c57"
  },
  tocTitle: {
    marginTop: 8,
    fontSize: 26,
    lineHeight: 30,
    fontWeight: "700",
    color: "#2d1408"
  },
  tocList: {
    marginTop: 18,
    gap: 10
  },
  tocItem: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 24,
    backgroundColor: "#ffffff",
    paddingHorizontal: 16,
    paddingVertical: 16
  },
  tocItemCurrent: {
    borderWidth: 2,
    borderColor: "#d8a332"
  },
  tocItemLocked: {
    opacity: 0.55
  },
  tocItemMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    flex: 1
  },
  tocItemIndex: {
    width: 34,
    textAlign: "center",
    fontSize: 13,
    fontWeight: "800",
    color: "#8d6c57"
  },
  tocItemTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#2d1408"
  },
  tocItemState: {
    marginTop: 4,
    fontSize: 13,
    color: "#6d533c"
  },
  tocItemAction: {
    fontSize: 13,
    fontWeight: "800",
    color: "#8d5e07"
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.985 }]
  },
  bootShell: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#ffffff",
    paddingHorizontal: 22
  },
  bootCard: {
    width: "100%",
    borderRadius: 34,
    backgroundColor: "#ffffff",
    paddingHorizontal: 24,
    paddingVertical: 28
  },
  bootEyebrow: {
    fontSize: 12,
    fontWeight: "800",
    letterSpacing: 1.7,
    color: "#8d6c57"
  },
  bootTitle: {
    marginTop: 14,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -1.4,
    fontWeight: "700",
    color: "#2d1408"
  },
  bootBody: {
    marginTop: 14,
    fontSize: 17,
    lineHeight: 28,
    color: "#5f4738"
  }
});
