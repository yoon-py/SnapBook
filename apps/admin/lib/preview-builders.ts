import {
  resolveAssetUrl,
  type Book,
  type BookTheme,
  type Idea,
  type IdeaPageInput,
  type ReaderPage
} from "@shortbook/content";

interface PreviewBookSource {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  author: string;
  category: string;
  description: string;
  coverImagePath?: string | null;
  theme: BookTheme;
  contentMode?: "insight" | "novel";
  status?: "published";
}

interface PreviewIdeaSource {
  id: string;
  slug: string;
  title: string;
  durationMin: number;
  thumbnailPath?: string | null;
  order: number;
  pages?: PreviewPageSource[];
}

interface PreviewPageSource {
  id: string;
  type: IdeaPageInput["type"];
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

function mapPreviewPage(
  page: PreviewPageSource,
  assetBase: string | null
): ReaderPage {
  return {
    id: page.id,
    type: page.type,
    kicker: page.kicker ?? undefined,
    title: page.title ?? undefined,
    body: page.body ?? undefined,
    image: resolveAssetUrl(page.imagePath, { publicUrlBase: assetBase }) ?? undefined,
    bullets: page.bullets?.filter(Boolean),
    question: page.question ?? undefined,
    choices: page.choices?.filter(Boolean),
    correctChoice:
      typeof page.correctChoice === "number" ? page.correctChoice : undefined,
    explanation: page.explanation ?? undefined,
    ctaLabel: page.ctaLabel ?? undefined,
    sourceRefs: page.sourceRefs?.filter(Boolean)
  };
}

function mapPreviewIdea(
  idea: PreviewIdeaSource,
  assetBase: string | null
): Idea {
  return {
    id: idea.id,
    slug: idea.slug,
    order: idea.order,
    title: idea.title,
    durationMin: idea.durationMin,
    thumbnail:
      resolveAssetUrl(idea.thumbnailPath, { publicUrlBase: assetBase }) ??
      "sunrise-archive",
    pages: [...(idea.pages ?? [])]
      .sort((left, right) => left.sortOrder - right.sortOrder)
      .map((page) => mapPreviewPage(page, assetBase))
  };
}

export function buildBookPreview(
  book: PreviewBookSource,
  ideas: PreviewIdeaSource[],
  assetBase: string | null
): Book {
  return {
    id: book.id,
    slug: book.slug,
    title: book.title,
    subtitle: book.subtitle ?? "",
    author: book.author,
    category: book.category,
    description: book.description,
    coverImage:
      resolveAssetUrl(book.coverImagePath, { publicUrlBase: assetBase }) ??
      book.slug,
    theme: book.theme,
    contentMode: book.contentMode ?? "insight",
    status: book.status,
    ideas: [...ideas]
      .sort((left, right) => left.order - right.order)
      .map((idea) => mapPreviewIdea(idea, assetBase))
  };
}
