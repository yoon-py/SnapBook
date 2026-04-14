import { resolveAssetUrl, type AssetUrlOptions } from "./asset";
import { bookThemeSchema } from "./schema";
import type {
  BookContent,
  BookRecord,
  BookRecordSet,
  BookTheme,
  IdeaContent,
  IdeaPageRecord,
  IdeaRecord,
  ReaderPageContent
} from "./types";
import { normalizeReaderPageType } from "./types";

export const defaultBookTheme: BookTheme = {
  shell: "#ffffff",
  surface: "#f6f7f9",
  accent: "#ba7a03",
  accentStrong: "#4a0d00",
  glow: "#ffe7ad",
  ink: "#321006"
};

export interface ContentMapperOptions extends AssetUrlOptions {
  fallbackTheme?: BookTheme;
}

function sortByOrder<T extends { sort_order: number; created_at?: string }>(items: T[]) {
  return [...items].sort((left, right) => {
    if (left.sort_order !== right.sort_order) {
      return left.sort_order - right.sort_order;
    }

    return (left.created_at ?? "").localeCompare(right.created_at ?? "");
  });
}

export function mapTheme(
  value: unknown,
  fallbackTheme: BookTheme = defaultBookTheme
) {
  const parsed = bookThemeSchema.safeParse(value);
  return parsed.success ? parsed.data : fallbackTheme;
}

export function mapReaderPageContent(
  record: IdeaPageRecord,
  options: ContentMapperOptions = {}
): ReaderPageContent {
  return {
    id: record.id,
    type: normalizeReaderPageType(record.type),
    kicker: record.kicker ?? undefined,
    title: record.title ?? undefined,
    body: record.body ?? undefined,
    image: resolveAssetUrl(record.image_path, options) ?? undefined,
    bullets: record.bullets_json ?? undefined,
    question: record.question ?? undefined,
    choices: record.choices_json ?? undefined,
    correctChoice: record.correct_choice ?? undefined,
    explanation: record.explanation ?? undefined,
    ctaLabel: record.cta_label ?? undefined,
    sourceRefs: record.source_refs_json ?? undefined
  };
}

export function mapIdeaContent(
  record: IdeaRecord,
  pageRecords: IdeaPageRecord[],
  options: ContentMapperOptions = {}
): IdeaContent {
  return {
    id: record.id,
    slug: record.slug,
    order: record.sort_order,
    title: record.title,
    durationMin: record.duration_min,
    estimatedDurationSec: record.duration_min * 60,
    thumbnail:
      resolveAssetUrl(record.thumbnail_path, options) ?? "sunrise-archive",
    pages: sortByOrder(pageRecords).map((page) =>
      mapReaderPageContent(page, options)
    )
  };
}

export function mapBookContent(
  record: BookRecord,
  ideaRecords: IdeaRecord[],
  pageRecords: IdeaPageRecord[],
  options: ContentMapperOptions = {}
): BookContent {
  return {
    id: record.id,
    slug: record.slug,
    title: record.title,
    subtitle: record.subtitle ?? "",
    author: record.author,
    category: record.category,
    coverImage:
      resolveAssetUrl(record.cover_image_path, options) ?? record.slug,
    theme: mapTheme(record.theme_json, options.fallbackTheme),
    description: record.description,
    contentMode: record.content_mode ?? "insight",
    status: record.status,
    ideas: sortByOrder(ideaRecords).map((idea) =>
      mapIdeaContent(
        idea,
        pageRecords.filter((page) => page.idea_id === idea.id),
        options
      )
    )
  };
}

export function mapBooksContent(
  recordSet: BookRecordSet,
  options: ContentMapperOptions = {}
) {
  return sortByOrder(recordSet.books).map((book) =>
    mapBookContent(
      book,
      recordSet.ideas.filter((idea) => idea.book_id === book.id),
      recordSet.ideaPages,
      options
    )
  );
}
