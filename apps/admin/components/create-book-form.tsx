"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { AssetUploadField } from "@/components/asset-upload-field";
import { PhoneBookPreview } from "@/components/preview-phone";
import { createEmptyBookInput, slugify } from "@/lib/defaults";
import { buildBookPreview } from "@/lib/preview-builders";

function validateBookForm(form: ReturnType<typeof createEmptyBookInput>) {
  if (!form.title.trim()) {
    return "제목을 입력하세요.";
  }

  if (!slugify(form.title).trim()) {
    return "제목을 조금 더 구체적으로 입력하세요.";
  }

  if (!form.author.trim()) {
    return "저자를 입력하세요.";
  }

  if (!form.category.trim()) {
    return "카테고리를 입력하세요.";
  }

  if (!form.description.trim()) {
    return "설명을 입력하세요.";
  }

  return null;
}

export function CreateBookForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState(createEmptyBookInput());
  const derivedSlug = useMemo(() => slugify(form.title), [form.title]);

  const previewBook = useMemo(
    () =>
      buildBookPreview(
        {
          id: "preview-book",
          slug: derivedSlug || "preview-book",
          title: form.title || "책 제목",
          subtitle: form.subtitle ?? "",
          author: form.author || "저자명",
          category: form.category || "카테고리",
          description: form.description || "책 소개를 입력하세요.",
          coverImagePath: form.coverImagePath,
          theme: form.theme,
          contentMode: form.contentMode,
          status: form.status
        },
        [],
        null
      ),
    [derivedSlug, form]
  );

  return (
    <div className="editorGrid">
      <section className="panel stack">
        <div>
          <span className="eyebrow">BOOK</span>
          <h2>새 책 만들기</h2>
          <p className="pageLead">
            기본 정보를 저장하면 책 편집 화면으로 이동해 챕터와 페이지를 더 추가할 수 있습니다.
          </p>
        </div>

        <div className="formGrid">
          <div className="field">
            <label>제목</label>
            <input
              className="input"
              required
              onChange={(event) => {
                const title = event.target.value;
                setForm((current) => ({
                  ...current,
                  title,
                  slug: slugify(title)
                }));
              }}
              value={form.title}
            />
          </div>
          <div className="field">
            <label>저자</label>
            <input
              className="input"
              required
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
              required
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
            required
            onChange={(event) =>
              setForm((current) => ({ ...current, description: event.target.value }))
            }
            value={form.description}
          />
        </div>

        <AssetUploadField
          folder="books/new/cover"
          label="책 표지 이미지"
          onChange={(value) =>
            setForm((current) => ({ ...current, coverImagePath: value }))
          }
          value={form.coverImagePath ?? ""}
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

        {error ? <div className="badge" style={{ background: "rgba(159,52,18,0.12)" }}>{error}</div> : null}

        <div className="row">
          <button
            className="button"
            disabled={isPending}
            onClick={() => {
              setError(null);
              const validationMessage = validateBookForm(form);

              if (validationMessage) {
                setError(validationMessage);
                return;
              }

              startTransition(async () => {
                const requestBody = {
                  ...form,
                  slug: derivedSlug
                };
                const response = await fetch("/api/books", {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json"
                  },
                  body: JSON.stringify(requestBody)
                });

                const payload = (await response.json()) as {
                  error?: string;
                  book?: { id: string };
                };

                if (!response.ok || !payload.book?.id) {
                  setError(payload.error ?? "책을 만들지 못했습니다.");
                  return;
                }

                router.push(`/books/${payload.book.id}`);
              });
            }}
            type="button"
          >
            {isPending ? "생성 중..." : "책 만들기"}
          </button>
        </div>
      </section>

      <aside className="stack">
        <PhoneBookPreview book={previewBook} />
      </aside>
    </div>
  );
}
