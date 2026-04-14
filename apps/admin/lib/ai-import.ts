import { z } from "zod";
import {
  defaultBookTheme,
  type BookInput,
  type IdeaInput,
  type IdeaPageInput
} from "@shortbook/content";

import { slugify } from "./defaults";

const chapterSceneNames = [
  "sunrise-archive",
  "mirror-note",
  "anchor-ledger",
  "signal-radar",
  "halo-stage",
  "tower-voice",
  "compass-trail",
  "mountain-lantern",
  "seed-loop",
  "window-tag",
  "river-step",
  "ledger-check"
] as const;

const aiIdeaPlanSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  sourceFocus: z.string().min(1)
});

export const aiImportRequestSchema = z.object({
  sourceTitle: z.string().trim().optional().default(""),
  sourceAuthor: z.string().trim().optional().default(""),
  sourceCategory: z.string().trim().optional().default("학습"),
  sourceSubtitle: z.string().trim().optional().default(""),
  coverImagePath: z.string().trim().optional().default(""),
  toc: z.string().trim().optional().default(""),
  rawText: z.string().trim().min(400, "원문을 400자 이상 붙여넣어 주세요."),
  notes: z.string().trim().optional().default("")
});

export const aiImportResultSchema = z.object({
  title: z.string().min(1),
  subtitle: z.string().optional().default(""),
  description: z.string().min(1),
  category: z.string().min(1),
  ideas: z.array(aiIdeaPlanSchema).min(2).max(6)
});

const aiStoryCardSchema = z.object({
  kicker: z.string().optional().default(""),
  title: z.string().min(1),
  body: z.string().min(1),
  useImage: z.boolean().optional().default(false),
  sourceRefs: z.array(z.string().min(1)).min(1).max(3)
});

const aiQuizItemSchema = z.object({
  question: z.string().min(1),
  choices: z.array(z.string().min(1)).min(2).max(4),
  correctChoice: z.number().int().min(0),
  feedbackTitle: z.string().min(1),
  explanation: z.string().min(1),
  sourceRefs: z.array(z.string().min(1)).min(1).max(3)
});

export const aiIdeaCompositionSchema = z.object({
  title: z.string().min(1),
  durationMin: z.number().int().min(1).max(3),
  storyCards: z.array(aiStoryCardSchema).min(2).max(6),
  recapTitle: z.string().min(1),
  recapBullets: z.array(z.string().min(1)).min(3).max(5),
  quizItems: z.array(aiQuizItemSchema).min(2).max(3),
  completionTitle: z.string().min(1),
  completionBody: z.string().min(1)
});

export type AIImportRequest = z.infer<typeof aiImportRequestSchema>;
export type AIImportResult = z.infer<typeof aiImportResultSchema>;
type AIIdeaPlan = z.infer<typeof aiIdeaPlanSchema>;
type AIIdeaComposition = z.infer<typeof aiIdeaCompositionSchema>;

const aiLessonPlanJsonSchema = {
  name: "shortbook_lesson_plan",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      title: { type: "string" },
      subtitle: { type: "string" },
      description: { type: "string" },
      category: { type: "string" },
      ideas: {
        type: "array",
        minItems: 2,
        maxItems: 6,
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            title: { type: "string" },
            summary: { type: "string" },
            sourceFocus: { type: "string" }
          },
          required: ["title", "summary", "sourceFocus"]
        }
      }
    },
    required: ["title", "subtitle", "description", "category", "ideas"]
  }
} as const;

const aiIdeaCompositionJsonSchema = {
  name: "shortbook_idea_composition",
  strict: true,
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      title: { type: "string" },
      durationMin: { type: "integer", minimum: 1, maximum: 3 },
      storyCards: {
        type: "array",
        minItems: 2,
        maxItems: 6,
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            kicker: { type: "string" },
            title: { type: "string" },
            body: { type: "string" },
            useImage: { type: "boolean" },
            sourceRefs: {
              type: "array",
              minItems: 1,
              maxItems: 3,
              items: { type: "string" }
            }
          },
          required: ["kicker", "title", "body", "useImage", "sourceRefs"]
        }
      },
      recapTitle: { type: "string" },
      recapBullets: {
        type: "array",
        minItems: 3,
        maxItems: 5,
        items: { type: "string" }
      },
      quizItems: {
        type: "array",
        minItems: 2,
        maxItems: 3,
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            question: { type: "string" },
            choices: {
              type: "array",
              minItems: 2,
              maxItems: 4,
              items: { type: "string" }
            },
            correctChoice: { type: "integer", minimum: 0 },
            feedbackTitle: { type: "string" },
            explanation: { type: "string" },
            sourceRefs: {
              type: "array",
              minItems: 1,
              maxItems: 3,
              items: { type: "string" }
            }
          },
          required: [
            "question",
            "choices",
            "correctChoice",
            "feedbackTitle",
            "explanation",
            "sourceRefs"
          ]
        }
      },
      completionTitle: { type: "string" },
      completionBody: { type: "string" }
    },
    required: [
      "title",
      "durationMin",
      "storyCards",
      "recapTitle",
      "recapBullets",
      "quizItems",
      "completionTitle",
      "completionBody"
    ]
  }
} as const;

export function hasOpenAIConfig() {
  return Boolean(process.env.OPENAI_API_KEY);
}

function getOpenAIModel() {
  return process.env.OPENAI_MODEL ?? "gpt-4o-mini";
}

function buildSourceSnapshot(rawText: string) {
  const normalized = rawText.trim();

  if (normalized.length <= 18000) {
    return normalized;
  }

  const windowSize = 5200;
  const sections = [
    { label: "시작", start: 0 },
    { label: "중간", start: Math.max(0, Math.floor(normalized.length / 2) - Math.floor(windowSize / 2)) },
    { label: "끝", start: Math.max(0, normalized.length - windowSize) }
  ];

  return Array.from(
    new Set(
      sections.map(({ label, start }) => {
        const end = Math.min(normalized.length, start + windowSize);
        const chunk = normalized.slice(start, end).trim();
        return chunk ? `[본문 ${label} 구간]\n${chunk}` : "";
      })
    )
  )
    .filter(Boolean)
    .join("\n\n");
}

function parseTocLines(toc: string) {
  return toc
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

async function callOpenAIJson<T>({
  schema,
  userPrompt
}: {
  schema: { name: string; strict: true; schema: object };
  userPrompt: string;
}): Promise<T> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("OPENAI_API_KEY가 없어 AI 구조화를 실행할 수 없습니다.");
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: getOpenAIModel(),
      temperature: 0.3,
      messages: [
        {
          role: "system",
          content:
            "You turn source-grounded study material into a Korean mobile microlearning lesson. Stay faithful to the source, allow only light connective phrasing, and output only valid JSON."
        },
        {
          role: "user",
          content: userPrompt
        }
      ],
      response_format: {
        type: "json_schema",
        json_schema: schema
      }
    })
  });

  if (!response.ok) {
    const errorPayload = (await response.json().catch(() => null)) as
      | { error?: { message?: string } }
      | null;

    throw new Error(
      errorPayload?.error?.message ?? "OpenAI 응답을 가져오지 못했습니다."
    );
  }

  const payload = (await response.json()) as {
    choices?: Array<{
      message?: {
        content?: string | null;
        refusal?: string | null;
      };
    }>;
  };

  const message = payload.choices?.[0]?.message;

  if (message?.refusal) {
    throw new Error(`AI가 요청을 거부했습니다: ${message.refusal}`);
  }

  if (!message?.content) {
    throw new Error("AI 응답에서 구조화된 JSON을 찾지 못했습니다.");
  }

  return JSON.parse(message.content) as T;
}

function buildPlannerPrompt(input: AIImportRequest) {
  const sourceSnapshot = buildSourceSnapshot(input.rawText);
  const toc = parseTocLines(input.toc);

  return [
    "다음 원문을 모바일 숏폼 학습 앱용 lesson으로 구조화해 주세요.",
    "중요 규칙:",
    "1. 원문에 없는 사실을 추가하지 마세요.",
    "2. lesson은 2~6개의 아이디어로 나누세요.",
    "3. 각 아이디어는 독립된 핵심 주장이어야 하며, 1~3분 안에 소비 가능한 분량이어야 합니다.",
    "4. summary와 sourceFocus는 나중에 카드와 퀴즈를 만들 때 사용할 내부 힌트입니다.",
    "",
    "[메타데이터 힌트]",
    `제목: ${input.sourceTitle || "미입력"}`,
    `저자: ${input.sourceAuthor || "미입력"}`,
    `카테고리: ${input.sourceCategory || "학습"}`,
    `서브타이틀 힌트: ${input.sourceSubtitle || "없음"}`,
    `추가 요청: ${input.notes || "없음"}`,
    "",
    "[목차 힌트]",
    toc.length > 0 ? toc.join("\n") : "없음",
    "",
    "[원문 샘플 구간]",
    sourceSnapshot
  ].join("\n");
}

function buildComposerPrompt(
  input: AIImportRequest,
  lesson: AIImportResult,
  idea: AIIdeaPlan,
  ideaIndex: number
) {
  const sourceSnapshot = buildSourceSnapshot(input.rawText);
  const siblingIdeas = lesson.ideas
    .map((entry, index) =>
      `${index + 1}. ${entry.title} — ${entry.summary}`
    )
    .join("\n");

  return [
    "다음 원문 기반 lesson의 한 아이디어를 모바일 숏폼 카드 시퀀스로 구성해 주세요.",
    "중요 규칙:",
    "1. storyCards는 2~6장으로 유연하게 구성하세요.",
    "2. 모든 문장은 한국어로 짧고 명확하게 쓰세요.",
    "3. recap은 앞선 카드 내용을 압축만 해야 하며 새 사실을 넣지 마세요.",
    "4. quizItems는 2~3개, 적용형 객관식으로 만드세요.",
    "5. explanation은 정답 이유를 짧고 선명하게 설명하세요.",
    "6. sourceRefs에는 원문 근거가 되는 짧은 표현이나 단서를 1~3개 넣으세요.",
    "",
    `[lesson 제목] ${lesson.title}`,
    `[lesson 설명] ${lesson.description}`,
    "[전체 아이디어 목록]",
    siblingIdeas,
    "",
    `[현재 아이디어 순서] ${ideaIndex + 1}/${lesson.ideas.length}`,
    `[현재 아이디어 제목] ${idea.title}`,
    `[현재 아이디어 요약] ${idea.summary}`,
    `[현재 아이디어 source focus] ${idea.sourceFocus}`,
    `[추가 요청] ${input.notes || "없음"}`,
    "",
    "[원문 샘플 구간]",
    sourceSnapshot
  ].join("\n");
}

export async function generateInsightLessonPlan(input: AIImportRequest) {
  if (input.rawText.trim().length < 400) {
    throw new Error("원문이 너무 짧아 lesson 구조화를 진행할 수 없습니다.");
  }

  const parsed = await callOpenAIJson<unknown>({
    schema: aiLessonPlanJsonSchema,
    userPrompt: buildPlannerPrompt(input)
  });

  const result = aiImportResultSchema.parse(parsed);

  if (result.ideas.length < 2) {
    throw new Error("아이디어를 충분히 뽑지 못했습니다. 원문을 더 길게 넣어 주세요.");
  }

  return result;
}

async function composeIdeaCards(
  input: AIImportRequest,
  lesson: AIImportResult,
  idea: AIIdeaPlan,
  ideaIndex: number
) {
  const parsed = await callOpenAIJson<unknown>({
    schema: aiIdeaCompositionJsonSchema,
    userPrompt: buildComposerPrompt(input, lesson, idea, ideaIndex)
  });

  return aiIdeaCompositionSchema.parse(parsed);
}

export function makeUniqueSlug(base: string, used: Set<string>, fallbackPrefix: string) {
  const normalizedBase = slugify(base) || `${fallbackPrefix}-${used.size + 1}`;
  let candidate = normalizedBase;
  let suffix = 2;

  while (used.has(candidate)) {
    candidate = `${normalizedBase}-${suffix}`;
    suffix += 1;
  }

  used.add(candidate);
  return candidate;
}

function pickTheme(category: string) {
  const normalized = category.trim();

  if (/(심리|인문|철학)/.test(normalized)) {
    return {
      shell: "#fffaf3",
      surface: "#fff7eb",
      accent: "#d86b15",
      accentStrong: "#4a1600",
      glow: "#ffd6a5",
      ink: "#2b1105"
    };
  }

  if (/(마케팅|세일즈|브랜딩|비즈니스)/.test(normalized)) {
    return {
      shell: "#fff8f0",
      surface: "#fff4e7",
      accent: "#cf4f17",
      accentStrong: "#3c1107",
      glow: "#ffc5aa",
      ink: "#2c120b"
    };
  }

  if (/(생산성|습관|자기계발)/.test(normalized)) {
    return {
      shell: "#f8fff5",
      surface: "#eff9eb",
      accent: "#398a3c",
      accentStrong: "#163b18",
      glow: "#caf2ba",
      ink: "#133118"
    };
  }

  return defaultBookTheme;
}

function buildFallbackDescription(title: string) {
  return `${title} 원문을 핵심 아이디어 단위로 나누고, 세로 스와이프형 카드와 퀴즈로 다시 구성했습니다.`;
}

function buildIdeaPages(
  composition: AIIdeaComposition,
  ideaIndex: number,
  totalIdeas: number
) {
  const scene = chapterSceneNames[ideaIndex % chapterSceneNames.length];
  const pages: IdeaPageInput[] = [];
  let sortOrder = 0;

  composition.storyCards.forEach((card, cardIndex) => {
    pages.push({
      type: card.useImage || cardIndex === 1 ? "storyWithImage" : "story",
      sortOrder,
      kicker: card.kicker || `#${ideaIndex + 1}`,
      title: card.title,
      body: card.body,
      imagePath:
        card.useImage || cardIndex === 1 ? `${scene}${cardIndex === 0 ? "" : "-practice"}` : null,
      ctaLabel: "계속 보기",
      sourceRefs: card.sourceRefs
    });
    sortOrder += 1;
  });

  pages.push({
    type: "recap",
    sortOrder,
    title: composition.recapTitle,
    bullets: composition.recapBullets,
    ctaLabel: "퀴즈 시작"
  });
  sortOrder += 1;

  composition.quizItems.forEach((quiz, quizIndex) => {
    pages.push({
      type: "quizQuestion",
      sortOrder,
      title: `${composition.title} 점검 ${quizIndex + 1}`,
      question: quiz.question,
      choices: quiz.choices,
      correctChoice: quiz.correctChoice,
      ctaLabel: "해설 보기",
      sourceRefs: quiz.sourceRefs
    });
    sortOrder += 1;

    pages.push({
      type: "quizFeedback",
      sortOrder,
      title: quiz.feedbackTitle,
      explanation: quiz.explanation,
      ctaLabel:
        quizIndex === composition.quizItems.length - 1 ? "완료 화면" : "다음 문제",
      sourceRefs: quiz.sourceRefs
    });
    sortOrder += 1;
  });

  pages.push({
    type: "completion",
    sortOrder,
    kicker: "완료",
    title: composition.completionTitle,
    body: composition.completionBody,
    ctaLabel: ideaIndex === totalIdeas - 1 ? "레슨으로 돌아가기" : "다음 아이디어 열기"
  });

  return {
    thumbnailPath: scene,
    pages
  };
}

export async function buildImportRecords(
  generated: AIImportResult,
  request: AIImportRequest,
  bookSortOrder: number,
  usedBookSlugs: Set<string>
) {
  const title = request.sourceTitle.trim() || generated.title;
  const category = request.sourceCategory.trim() || generated.category || "학습";
  const subtitle = request.sourceSubtitle.trim() || generated.subtitle || "";
  const author = request.sourceAuthor.trim() || "출처 미상";
  const bookSlug = makeUniqueSlug(title, usedBookSlugs, "lesson");
  const theme = pickTheme(category);
  const description = generated.description.trim() || buildFallbackDescription(title);

  const bookInput: BookInput = {
    slug: bookSlug,
    title,
    subtitle,
    author,
    category,
    description,
    coverImagePath: request.coverImagePath?.trim() || null,
    theme,
    contentMode: "insight",
    status: "published",
    sortOrder: bookSortOrder
  };

  const usedIdeaSlugs = new Set<string>();
  const ideas = [];

  for (const [index, ideaPlan] of generated.ideas.entries()) {
    const composition = await composeIdeaCards(request, generated, ideaPlan, index);
    const built = buildIdeaPages(composition, index, generated.ideas.length);

    const ideaInput: IdeaInput = {
      slug: makeUniqueSlug(ideaPlan.title, usedIdeaSlugs, "idea"),
      title: composition.title,
      durationMin: composition.durationMin,
      thumbnailPath: built.thumbnailPath,
      status: "published",
      sortOrder: index
    };

    ideas.push({
      idea: ideaInput,
      pages: built.pages
    });
  }

  return {
    book: bookInput,
    ideas
  };
}
