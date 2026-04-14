import {
  defaultBookTheme,
  type BookInput,
  type IdeaInput,
  type IdeaPageInput,
  type ReaderPageType
} from "@shortbook/content";

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9가-힣\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function createEmptyBookInput(): BookInput {
  return {
    slug: "",
    title: "",
    subtitle: "",
    author: "",
    category: "학습",
    description: "",
    coverImagePath: "",
    theme: defaultBookTheme,
    contentMode: "insight",
    status: "published",
    sortOrder: 0
  };
}

export function createEmptyIdeaInput(sortOrder = 0): IdeaInput {
  return {
    slug: "",
    title: "새 아이디어",
    durationMin: 4,
    thumbnailPath: "",
    status: "published",
    sortOrder
  };
}

export function createEmptyPageInput(
  type: ReaderPageType,
  sortOrder = 0
): IdeaPageInput {
  return {
    type,
    sortOrder,
    kicker: "",
    title: "",
    body: "",
    imagePath: "",
    bullets: type === "recap" ? [""] : [],
    question: type === "quizQuestion" ? "" : null,
    choices: type === "quizQuestion" ? ["", ""] : [],
    correctChoice: type === "quizQuestion" ? 0 : null,
    explanation: type === "quizFeedback" ? "" : null,
    ctaLabel: "",
    sourceRefs: []
  };
}
