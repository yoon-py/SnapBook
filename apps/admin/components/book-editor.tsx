"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { BookRecord, IdeaRecord } from "@shortbook/content";

import { AssetUploadField } from "@/components/asset-upload-field";
import { PhoneBookPreview } from "@/components/preview-phone";
import { createEmptyIdeaInput, slugify } from "@/lib/defaults";
import { buildBookPreview } from "@/lib/preview-builders";

interface IdeaDraft {
  id: string;
  slug: string;
  title: string;
  durationMin: number;
  thumbnailPath: string;
  status: "published";
  sortOrder: number;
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

export function BookEditor({
  assetBase,
  book,
  ideas: initialIdeas
}: {
  assetBase: string | null;
  book: BookRecord;
  ideas: IdeaRecord[];
}) {
  const router = useRouter();
  const isNovelBook = (book.content_mode ?? "insight") === "novel";
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [draggedIdeaId, setDraggedIdeaId] = useState<string | null>(null);
  const [form, setForm] = useState({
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
    status: "published" as const,
    sortOrder: book.sort_order
  });
  const [ideas, setIdeas] = useState<IdeaDraft[]>(
    initialIdeas.map((idea) => ({
      id: idea.id,
      slug: idea.slug,
      title: idea.title,
      durationMin: idea.duration_min,
      thumbnailPath: idea.thumbnail_path ?? "",
      status: "published",
      sortOrder: idea.sort_order
    }))
  );

  const previewBook = useMemo(
    () =>
      buildBookPreview(
        {
          id: book.id,
          slug: form.slug || book.id,
          title: form.title || "제목 없는 책",
          subtitle: form.subtitle ?? "",
          author: form.author || "저자명",
          category: form.category || "카테고리",
          description: form.description || "책 설명이 아직 없습니다.",
          coverImagePath: form.coverImagePath,
          theme: form.theme,
          contentMode: form.contentMode,
          status: form.status
        },
        ideas.map((idea) => ({
          id: idea.id,
          slug: idea.slug || idea.id,
          title: idea.title || (isNovelBook ? "새 챕터" : "새 아이디어"),
          durationMin: idea.durationMin,
          thumbnailPath: idea.thumbnailPath,
          order: idea.sortOrder,
          pages: []
        })),
        assetBase
      ),
    [assetBase, book.id, form, ideas]
  );

  function persistIdeaOrder(nextIdeas: IdeaDraft[]) {
    startTransition(async () => {
      const response = await fetch(`/api/books/${book.id}/ideas/reorder`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          items: nextIdeas.map((idea) => ({
            id: idea.id,
            sortOrder: idea.sortOrder
          }))
        })
      });

      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        setError(payload.error ?? "아이디어 순서를 저장하지 못했습니다.");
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
            <span className="eyebrow">BOOK EDITOR</span>
            <h2 style={{ marginBottom: 8 }}>{book.title}</h2>
            <p className="pageLead">
              책 메타데이터를 수정하고, {isNovelBook ? "챕터" : "아이디어"}를
              추가하거나 순서를 바꾼 뒤 모바일 화면과 같은 미리보기를 즉시 확인할 수 있습니다.
            </p>
          </div>
          <span className="badge published">공개 중</span>
        </div>

        <div className="formGrid">
          <div className="field">
            <label>제목</label>
            <input
              className="input"
              onChange={(event) =>
                setForm((current) => ({ ...current, title: event.target.value }))
              }
              value={form.title}
            />
          </div>
          <div className="field">
            <label>저자</label>
            <input
              className="input"
              onChange={(event) =>
                setForm((current) => ({ ...current, author: event.target.value }))
              }
              value={form.author}
            />
          </div>
          <div className="field">
            <label>카테고리</label>
            <input
              className="input"
              onChange={(event) =>
                setForm((current) => ({ ...current, category: event.target.value }))
              }
              value={form.category}
            />
          </div>
        </div>

        <div className="field">
          <label>서브타이틀 (선택)</label>
          <input
            className="input"
            onChange={(event) =>
              setForm((current) => ({ ...current, subtitle: event.target.value }))
            }
            value={form.subtitle}
          />
        </div>

        <div className="field">
          <label>설명</label>
          <textarea
            className="textarea"
            onChange={(event) =>
              setForm((current) => ({ ...current, description: event.target.value }))
            }
            value={form.description}
          />
        </div>

        <AssetUploadField
          folder={`books/${book.id}/cover`}
          label="책 커버 이미지"
          onChange={(value) =>
            setForm((current) => ({ ...current, coverImagePath: value }))
          }
          value={form.coverImagePath}
        />

        <div className="formGrid">
          {Object.entries(form.theme).map(([key, value]) => (
            <div className="field" key={key}>
              <label>{key}</label>
              <div className="row">
                <input
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      theme: {
                        ...current.theme,
                        [key]: event.target.value
                      }
                    }))
                  }
                  type="color"
                  value={value}
                />
                <input
                  className="input"
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      theme: {
                        ...current.theme,
                        [key]: event.target.value
                      }
                    }))
                  }
                  value={value}
                />
              </div>
            </div>
          ))}
        </div>

        {error ? (
          <div className="badge" style={{ background: "rgba(159,52,18,0.12)" }}>
            {error}
          </div>
        ) : null}

        <div className="row">
          <button
            className="button"
            disabled={isPending}
            onClick={() => {
              setError(null);
              startTransition(async () => {
                const response = await fetch(`/api/books/${book.id}`, {
                  method: "PATCH",
                  headers: {
                    "Content-Type": "application/json"
                  },
                  body: JSON.stringify(form)
                });

                if (!response.ok) {
                  const payload = (await response.json()) as { error?: string };
                  setError(payload.error ?? "책 저장에 실패했습니다.");
                  return;
                }

                router.refresh();
              });
            }}
            type="button"
          >
            {isPending ? "저장 중..." : "책 저장"}
          </button>

        </div>

        <div className="panel stack" style={{ padding: 18 }}>
          <div className="rowBetween">
            <div>
              <span className="eyebrow">{isNovelBook ? "CHAPTERS" : "IDEAS"}</span>
              <h3 style={{ margin: "8px 0 4px" }}>
                {isNovelBook ? "챕터 목록" : "아이디어 목록"}
              </h3>
              <p className="muted">
                드래그해서 순서를 바꾸고, 개별 편집 화면에서 페이지를 작성하세요.
              </p>
            </div>
            <button
              className="button"
              disabled={isPending}
              onClick={() => {
                setError(null);
                startTransition(async () => {
                  const seed = createEmptyIdeaInput(ideas.length);
                  const ideaTitle = isNovelBook
                    ? `새 챕터 ${ideas.length + 1}`
                    : `새 아이디어 ${ideas.length + 1}`;
                  const payload = {
                    ...seed,
                    title: ideaTitle,
                    slug: slugify(ideaTitle)
                  };
                  const response = await fetch(`/api/books/${book.id}/ideas`, {
                    method: "POST",
                    headers: {
                      "Content-Type": "application/json"
                    },
                    body: JSON.stringify(payload)
                  });
                  const data = (await response.json()) as {
                    error?: string;
                    idea?: IdeaRecord;
                  };

                  if (!response.ok || !data.idea) {
                    setError(
                      data.error ??
                        `${isNovelBook ? "챕터" : "아이디어"}를 추가하지 못했습니다.`
                    );
                    return;
                  }

                  const newIdea = data.idea;

                  setIdeas((current) => [
                    ...current,
                    {
                      id: newIdea.id,
                      slug: newIdea.slug,
                      title: newIdea.title,
                      durationMin: newIdea.duration_min,
                      thumbnailPath: newIdea.thumbnail_path ?? "",
                      status: "published",
                      sortOrder: newIdea.sort_order
                    }
                  ]);
                  router.push(`/books/${book.id}/ideas/${newIdea.id}`);
                });
              }}
              type="button"
            >
              {isNovelBook ? "새 챕터" : "새 아이디어"}
            </button>
          </div>

          <div className="cardList">
            {ideas.map((idea) => (
              <div
                className="draggableRow"
                draggable
                key={idea.id}
                onDragOver={(event) => event.preventDefault()}
                onDragStart={() => setDraggedIdeaId(idea.id)}
                onDrop={() => {
                  if (!draggedIdeaId || draggedIdeaId === idea.id) {
                    return;
                  }

                  const nextIdeas = reorderDrafts(ideas, draggedIdeaId, idea.id);
                  setIdeas(nextIdeas);
                  setDraggedIdeaId(null);
                  persistIdeaOrder(nextIdeas);
                }}
              >
                <div className="cardMeta">
                  <span className="dragHandle">⋮⋮</span>
                  <div>
                    <strong>{idea.title}</strong>
                    <span>{idea.durationMin} min</span>
                  </div>
                </div>

                <div className="row">
                  <span className="badge published">공개 중</span>
                  <Link className="ghostButton" href={`/books/${book.id}/ideas/${idea.id}`}>
                    페이지 편집
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <aside className="stack">
        <PhoneBookPreview
          book={previewBook}
          highlightIdeaSlug={previewBook.ideas[0]?.slug}
        />
      </aside>
    </div>
  );
}
