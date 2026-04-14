"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type {
  BookRecord,
  IdeaPageInput,
  IdeaPageRecord,
  IdeaRecord,
  ReaderPageType
} from "@shortbook/content";
import { normalizeReaderPageType } from "@shortbook/content";

import { AssetUploadField } from "@/components/asset-upload-field";
import { PhoneReaderPreview } from "@/components/preview-phone";
import { createEmptyPageInput } from "@/lib/defaults";
import { buildBookPreview } from "@/lib/preview-builders";

interface PageDraft {
  id: string;
  type: ReaderPageType;
  sortOrder: number;
  kicker: string;
  title: string;
  body: string;
  imagePath: string;
  bullets: string[];
  question: string;
  choices: string[];
  correctChoice: number | null;
  explanation: string;
  ctaLabel: string;
  sourceRefs: string[];
}

function toPageDraft(page: IdeaPageRecord): PageDraft {
  return {
    id: page.id,
    type: normalizeReaderPageType(page.type),
    sortOrder: page.sort_order,
    kicker: page.kicker ?? "",
    title: page.title ?? "",
    body: page.body ?? "",
    imagePath: page.image_path ?? "",
    bullets: page.bullets_json ?? [],
    question: page.question ?? "",
    choices: page.choices_json ?? [],
    correctChoice: page.correct_choice,
    explanation: page.explanation ?? "",
    ctaLabel: page.cta_label ?? "",
    sourceRefs: page.source_refs_json ?? []
  };
}

function reorderDrafts<T extends { id: string; sortOrder: number }>(
  items: T[],
  draggedId: string,
  targetId: string
) {
  const next = [...items];
  const fromIndex = next.findIndex((item) => item.id === draggedId);
  const toIndex = next.findIndex((item) => item.id === targetId);

  if (fromIndex < 0 || toIndex < 0) {
    return items;
  }

  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);

  return next.map((item, index) => ({
    ...item,
    sortOrder: index
  }));
}

function toPageInput(page: PageDraft): IdeaPageInput {
  return {
    type: page.type,
    sortOrder: page.sortOrder,
    kicker: page.kicker,
    title: page.title,
    body: page.body,
    imagePath: page.imagePath,
    bullets: page.bullets.filter(Boolean),
    question: page.question,
    choices: page.choices.filter(Boolean),
    correctChoice: page.correctChoice,
    explanation: page.explanation,
    ctaLabel: page.ctaLabel,
    sourceRefs: page.sourceRefs.filter(Boolean)
  };
}

export function IdeaEditor({
  assetBase,
  book,
  idea,
  pages: initialPages
}: {
  assetBase: string | null;
  book: BookRecord;
  idea: IdeaRecord;
  pages: IdeaPageRecord[];
}) {
  const router = useRouter();
  const isNovelBook = (book.content_mode ?? "insight") === "novel";
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [draggedPageId, setDraggedPageId] = useState<string | null>(null);
  const [ideaForm, setIdeaForm] = useState({
    slug: idea.slug,
    title: idea.title,
    durationMin: idea.duration_min,
    thumbnailPath: idea.thumbnail_path ?? "",
    status: "published" as const,
    sortOrder: idea.sort_order
  });
  const [pages, setPages] = useState<PageDraft[]>(initialPages.map(toPageDraft));
  const [selectedPageId, setSelectedPageId] = useState<string | null>(
    initialPages[0]?.id ?? null
  );

  const selectedPage =
    pages.find((page) => page.id === selectedPageId) ?? pages[0] ?? null;

  const previewBook = useMemo(() => {
    const preview = buildBookPreview(
      {
        id: book.id,
        slug: book.slug,
        title: book.title,
        subtitle: book.subtitle ?? "",
        author: book.author,
        category: book.category,
        description: book.description,
        coverImagePath: book.cover_image_path ?? "",
        theme: book.theme_json ?? {
          shell: "#efe3bf",
          surface: "#f7f3ea",
          accent: "#ba7a03",
          accentStrong: "#4a0d00",
          glow: "#ffe7ad",
          ink: "#321006"
        },
        contentMode: book.content_mode ?? "insight",
        status: book.status
      },
      [
        {
          id: idea.id,
          slug: ideaForm.slug || idea.id,
          title: ideaForm.title || (isNovelBook ? "새 챕터" : "새 아이디어"),
          durationMin: ideaForm.durationMin,
          thumbnailPath: ideaForm.thumbnailPath,
          order: ideaForm.sortOrder,
          pages: pages.map((page) => ({
            ...page
          }))
        }
      ],
      assetBase
    );

    return preview;
  }, [assetBase, book, idea.id, ideaForm, pages]);

  const previewIdea = previewBook.ideas[0];
  const previewPage =
    previewIdea?.pages.find((page) => page.id === selectedPage?.id) ??
    previewIdea?.pages[0];

  function updateSelectedPage(updater: (page: PageDraft) => PageDraft) {
    if (!selectedPage) {
      return;
    }

    setPages((current) =>
      current.map((page) => (page.id === selectedPage.id ? updater(page) : page))
    );
  }

  function persistPageOrder(nextPages: PageDraft[]) {
    startTransition(async () => {
      const response = await fetch(
        `/api/books/${book.id}/ideas/${idea.id}/pages/reorder`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            items: nextPages.map((page) => ({
              id: page.id,
              sortOrder: page.sortOrder
            }))
          })
        }
      );

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        setError(payload.error ?? "페이지 순서를 저장하지 못했습니다.");
        return;
      }

      router.refresh();
    });
  }

  return (
    <div className="editorGrid">
      <section className="panel stack">
        <div className="rowBetween">
          <div>
            <span className="eyebrow">IDEA EDITOR</span>
            <h2 style={{ marginBottom: 8 }}>{idea.title}</h2>
            <p className="pageLead">
              {isNovelBook ? "챕터" : "아이디어"} 메타데이터와 개별 읽기 페이지를
              구조화된 폼으로 수정합니다.
            </p>
          </div>
          <Link className="ghostButton" href={`/books/${book.id}`}>
            책으로 돌아가기
          </Link>
        </div>

        <div className="formGrid">
          <div className="field">
            <label>{isNovelBook ? "챕터 제목" : "아이디어 제목"}</label>
            <input
              className="input"
              onChange={(event) =>
                setIdeaForm((current) => ({ ...current, title: event.target.value }))
              }
              value={ideaForm.title}
            />
          </div>
          <div className="field">
            <label>{isNovelBook ? "예상 읽기 시간(분)" : "분 단위 예상 시간"}</label>
            <input
              className="input"
              min={1}
              onChange={(event) =>
                setIdeaForm((current) => ({
                  ...current,
                  durationMin: Number(event.target.value) || 1
                }))
              }
              type="number"
              value={ideaForm.durationMin}
            />
          </div>
        </div>

        <AssetUploadField
          folder={`books/${book.id}/ideas/${idea.id}/thumb`}
          label={isNovelBook ? "챕터 썸네일" : "아이디어 썸네일"}
          onChange={(value) =>
            setIdeaForm((current) => ({ ...current, thumbnailPath: value }))
          }
          value={ideaForm.thumbnailPath}
        />

        <div className="row">
          <button
            className="button"
            disabled={isPending}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                const response = await fetch(`/api/books/${book.id}/ideas/${idea.id}`, {
                  method: "PATCH",
                  headers: {
                    "Content-Type": "application/json"
                  },
                  body: JSON.stringify(ideaForm)
                });

                if (!response.ok) {
                  const payload = (await response.json()) as { error?: string };
                  setError(
                    payload.error ??
                      `${isNovelBook ? "챕터" : "아이디어"} 저장에 실패했습니다.`
                  );
                  return;
                }

                router.refresh();
              });
            }}
            type="button"
          >
            {isPending ? "저장 중..." : `${isNovelBook ? "챕터" : "아이디어"} 저장`}
          </button>

          <button
            className="ghostButton"
            disabled={isPending}
            onClick={() => {
              const newPage = createEmptyPageInput("story", pages.length);

              startTransition(async () => {
                const response = await fetch(
                  `/api/books/${book.id}/ideas/${idea.id}/pages`,
                  {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json"
                    },
                    body: JSON.stringify(newPage)
                  }
                );

                const payload = (await response.json()) as {
                  error?: string;
                  page?: IdeaPageRecord;
                };

                if (!response.ok || !payload.page) {
                  setError(payload.error ?? "페이지를 추가하지 못했습니다.");
                  return;
                }

                const nextPage = toPageDraft(payload.page);
                setPages((current) => [...current, nextPage]);
                setSelectedPageId(nextPage.id);
                router.refresh();
              });
            }}
            type="button"
          >
            새 페이지 추가
          </button>
        </div>

        {error ? (
          <div className="badge" style={{ background: "rgba(159,52,18,0.12)" }}>
            {error}
          </div>
        ) : null}

        <div className="panel stack" style={{ padding: 18 }}>
          <div className="rowBetween">
            <div>
              <span className="eyebrow">PAGES</span>
              <h3 style={{ margin: "8px 0 4px" }}>리더 페이지 목록</h3>
            </div>
            <span className="muted">{pages.length} pages</span>
          </div>

          <div className="cardList">
            {pages.map((page) => (
              <div
                className="draggableRow"
                draggable
                key={page.id}
                onClick={() => setSelectedPageId(page.id)}
                onDragOver={(event) => event.preventDefault()}
                onDragStart={() => setDraggedPageId(page.id)}
                onDrop={() => {
                  if (!draggedPageId || draggedPageId === page.id) {
                    return;
                  }

                  const nextPages = reorderDrafts(pages, draggedPageId, page.id);
                  setPages(nextPages);
                  setDraggedPageId(null);
                  persistPageOrder(nextPages);
                }}
                style={{
                  borderColor:
                    selectedPageId === page.id ? "rgba(191,123,8,0.55)" : undefined
                }}
              >
                <div className="cardMeta">
                  <span className="dragHandle">⋮⋮</span>
                  <div>
                    <strong>{page.title || `Untitled ${page.type}`}</strong>
                    <span>
                      {page.type} · order {page.sortOrder}
                    </span>
                  </div>
                </div>
                <span className="badge">{page.type}</span>
              </div>
            ))}
          </div>
        </div>

        {selectedPage ? (
          <div className="panel stack" style={{ padding: 18 }}>
            <div className="rowBetween">
              <div>
                <span className="eyebrow">PAGE</span>
                <h3 style={{ margin: "8px 0 4px" }}>선택된 페이지 편집</h3>
              </div>
              <select
                className="select"
                onChange={(event) =>
                  updateSelectedPage((page) => ({
                    ...page,
                    type: event.target.value as ReaderPageType
                  }))
                }
                value={selectedPage.type}
              >
                <option value="story">story</option>
                <option value="storyWithImage">storyWithImage</option>
                <option value="recap">recap</option>
                <option value="quizQuestion">quizQuestion</option>
                <option value="quizFeedback">quizFeedback</option>
                <option value="completion">completion</option>
              </select>
            </div>

            <div className="formGrid">
              <div className="field">
                <label>Kicker</label>
                <input
                  className="input"
                  onChange={(event) =>
                    updateSelectedPage((page) => ({
                      ...page,
                      kicker: event.target.value
                    }))
                  }
                  value={selectedPage.kicker}
                />
              </div>
              <div className="field">
                <label>CTA Label</label>
                <input
                  className="input"
                  onChange={(event) =>
                    updateSelectedPage((page) => ({
                      ...page,
                      ctaLabel: event.target.value
                    }))
                  }
                  value={selectedPage.ctaLabel}
                />
              </div>
            </div>

            <div className="field">
              <label>제목</label>
              <input
                className="input"
                onChange={(event) =>
                  updateSelectedPage((page) => ({
                    ...page,
                    title: event.target.value
                  }))
                }
                value={selectedPage.title}
              />
            </div>

            <div className="field">
              <label>본문</label>
              <textarea
                className="textarea"
                onChange={(event) =>
                  updateSelectedPage((page) => ({
                    ...page,
                    body: event.target.value
                  }))
                }
                value={selectedPage.body}
              />
            </div>

            <AssetUploadField
              folder={`books/${book.id}/ideas/${idea.id}/pages/${selectedPage.id}`}
              label="페이지 이미지"
              onChange={(value) =>
                updateSelectedPage((page) => ({
                  ...page,
                  imagePath: value
                }))
              }
              value={selectedPage.imagePath}
            />

            {selectedPage.type === "recap" ? (
              <div className="field">
                <label>핵심 bullet</label>
                <div className="stack">
                  {selectedPage.bullets.map((bullet, index) => (
                    <input
                      className="input"
                      key={`${selectedPage.id}-bullet-${index}`}
                      onChange={(event) =>
                        updateSelectedPage((page) => ({
                          ...page,
                          bullets: page.bullets.map((item, itemIndex) =>
                            itemIndex === index ? event.target.value : item
                          )
                        }))
                      }
                      value={bullet}
                    />
                  ))}
                  <button
                    className="ghostButton"
                    onClick={() =>
                      updateSelectedPage((page) => ({
                        ...page,
                        bullets: [...page.bullets, ""]
                      }))
                    }
                    type="button"
                  >
                    bullet 추가
                  </button>
                </div>
              </div>
            ) : null}

            {selectedPage.type === "quizQuestion" ? (
              <>
                <div className="field">
                  <label>질문</label>
                  <textarea
                    className="textarea"
                    onChange={(event) =>
                      updateSelectedPage((page) => ({
                        ...page,
                        question: event.target.value
                      }))
                    }
                    value={selectedPage.question}
                  />
                </div>
                <div className="formGrid">
                  {selectedPage.choices.map((choice, index) => (
                    <div className="field" key={`${selectedPage.id}-choice-${index}`}>
                      <label>선택지 {index + 1}</label>
                      <input
                        className="input"
                        onChange={(event) =>
                          updateSelectedPage((page) => ({
                            ...page,
                            choices: page.choices.map((item, itemIndex) =>
                              itemIndex === index ? event.target.value : item
                            )
                          }))
                        }
                        value={choice}
                      />
                    </div>
                  ))}
                </div>
                <div className="field">
                  <label>정답 인덱스</label>
                  <input
                    className="input"
                    min={0}
                    onChange={(event) =>
                      updateSelectedPage((page) => ({
                        ...page,
                        correctChoice: Number(event.target.value) || 0
                      }))
                    }
                    type="number"
                    value={selectedPage.correctChoice ?? 0}
                  />
                </div>
              </>
            ) : null}

            {selectedPage.type === "quizFeedback" ? (
              <div className="field">
                <label>해설</label>
                <textarea
                  className="textarea"
                  onChange={(event) =>
                    updateSelectedPage((page) => ({
                      ...page,
                      explanation: event.target.value
                    }))
                  }
                  value={selectedPage.explanation}
                />
              </div>
            ) : null}

            <div className="field">
              <label>Source refs</label>
              <div className="stack">
                {selectedPage.sourceRefs.map((ref, index) => (
                  <input
                    className="input"
                    key={`${selectedPage.id}-source-ref-${index}`}
                    onChange={(event) =>
                      updateSelectedPage((page) => ({
                        ...page,
                        sourceRefs: page.sourceRefs.map((item, itemIndex) =>
                          itemIndex === index ? event.target.value : item
                        )
                      }))
                    }
                    value={ref}
                  />
                ))}
                <button
                  className="ghostButton"
                  onClick={() =>
                    updateSelectedPage((page) => ({
                      ...page,
                      sourceRefs: [...page.sourceRefs, ""]
                    }))
                  }
                  type="button"
                >
                  source ref 추가
                </button>
              </div>
            </div>

            <div className="row">
              <button
                className="button"
                disabled={isPending}
                onClick={() => {
                  startTransition(async () => {
                    const response = await fetch(
                      `/api/books/${book.id}/ideas/${idea.id}/pages/${selectedPage.id}`,
                      {
                        method: "PATCH",
                        headers: {
                          "Content-Type": "application/json"
                        },
                        body: JSON.stringify(toPageInput(selectedPage))
                      }
                    );

                    if (!response.ok) {
                      const payload = (await response.json()) as { error?: string };
                      setError(payload.error ?? "페이지 저장에 실패했습니다.");
                      return;
                    }

                    router.refresh();
                  });
                }}
                type="button"
              >
                {isPending ? "저장 중..." : "페이지 저장"}
              </button>
            </div>
          </div>
        ) : null}
      </section>

      <aside className="stack">
        {previewIdea && previewPage ? (
          <PhoneReaderPreview
            book={previewBook}
            currentPage={previewPage}
            idea={previewIdea}
          />
        ) : (
          <div className="panel">
            <span className="eyebrow">PREVIEW</span>
            <h3>페이지를 추가하면 프리뷰가 나타납니다.</h3>
          </div>
        )}
      </aside>
    </div>
  );
}
