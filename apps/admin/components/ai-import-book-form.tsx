"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { AssetUploadField } from "@/components/asset-upload-field";

export function AIImportBookForm() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [isExtracting, setIsExtracting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceFileName, setSourceFileName] = useState<string | null>(null);
  const [form, setForm] = useState({
    sourceTitle: "",
    sourceAuthor: "",
    sourceCategory: "학습",
    sourceSubtitle: "",
    coverImagePath: "",
    toc: "",
    rawText: "",
    notes: ""
  });

  async function handleSourceFile(file: File) {
    setError(null);
    setIsExtracting(true);

    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/ai/extract-text", {
        method: "POST",
        body: formData
      });

      const payload = (await response.json()) as {
        error?: string;
        text?: string;
        fileName?: string;
      };

      if (!response.ok || !payload.text) {
        throw new Error(payload.error ?? "문서 내용을 읽지 못했습니다.");
      }

      const extractedText = payload.text;

      setSourceFileName(payload.fileName ?? file.name);
      setForm((current) => ({
        ...current,
        sourceTitle:
          current.sourceTitle.trim() ||
          file.name.replace(/\.(docx|txt|md)$/i, "").trim(),
        rawText: extractedText
      }));
    } catch (extractError) {
      setError(
        extractError instanceof Error
          ? extractError.message
          : "문서 불러오기에 실패했습니다."
      );
    } finally {
      setIsExtracting(false);
    }
  }

  return (
    <section className="panel stack">
      <div>
        <span className="eyebrow">AI IMPORT</span>
        <h2>원문으로 숏폼 lesson 만들기</h2>
        <p className="pageLead">
          제목과 원문만 넣어도 AI가 lesson 메타데이터, 핵심 아이디어, 카드 시퀀스,
          recap, 퀴즈를 한 번에 생성합니다. 목차는 선택값이고, 넣으면 아이디어
          분해 정확도가 더 높아집니다.
        </p>
      </div>

      <div className="formGrid">
        <div className="field">
          <label>책 제목</label>
          <input
            className="input"
            onChange={(event) =>
              setForm((current) => ({ ...current, sourceTitle: event.target.value }))
            }
            placeholder="없으면 AI가 원문에서 추출합니다."
            value={form.sourceTitle}
          />
        </div>
        <div className="field">
          <label>저자</label>
          <input
            className="input"
            onChange={(event) =>
              setForm((current) => ({ ...current, sourceAuthor: event.target.value }))
            }
            placeholder="없으면 저자 미상으로 저장됩니다."
            value={form.sourceAuthor}
          />
        </div>
        <div className="field">
          <label>카테고리</label>
          <input
            className="input"
            onChange={(event) =>
              setForm((current) => ({ ...current, sourceCategory: event.target.value }))
            }
            value={form.sourceCategory}
          />
        </div>
      </div>

      <div className="field">
        <label>서브타이틀 힌트</label>
        <input
          className="input"
          onChange={(event) =>
            setForm((current) => ({ ...current, sourceSubtitle: event.target.value }))
          }
          placeholder="비워두면 AI가 생성합니다."
          value={form.sourceSubtitle}
        />
        <span className="uploadHint">
          비워두면 빈값으로 저장하거나, AI가 짧게 보완합니다.
        </span>
      </div>

      <AssetUploadField
        folder="books/import/cover"
        label="책 표지 이미지"
        onChange={(value) =>
          setForm((current) => ({ ...current, coverImagePath: value }))
        }
        value={form.coverImagePath}
      />

      <div className="field">
        <label>원문 파일</label>
        <div className="row">
          <input
            accept=".docx,.txt,.md,text/plain,text/markdown,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            onChange={(event) => {
              const file = event.target.files?.[0];

              if (file) {
                void handleSourceFile(file);
              }
            }}
            type="file"
          />
          <span className="uploadHint">
            {isExtracting
              ? "문서에서 텍스트를 추출하는 중..."
              : sourceFileName
                ? `${sourceFileName} 내용을 원문 입력칸에 채웠습니다.`
                : "docx, txt, md 파일을 올리면 원문 입력칸이 자동으로 채워집니다."}
          </span>
        </div>
      </div>

      <div className="field">
        <label>목차 / 핵심 포인트 목록 (선택)</label>
        <textarea
          className="textarea"
          onChange={(event) =>
            setForm((current) => ({ ...current, toc: event.target.value }))
          }
          placeholder={`비워두면 AI가 원문에서 아이디어를 추출합니다.\n1. ...\n2. ...\n3. ...`}
          value={form.toc}
        />
        <span className="uploadHint">
          목차를 안 넣으면 원문 구조를 보고 AI가 아이디어 제목과 순서를 추정합니다.
        </span>
      </div>

      <div className="field">
        <label>원문 / 학습 소스</label>
        <textarea
          className="textarea"
          onChange={(event) =>
            setForm((current) => ({ ...current, rawText: event.target.value }))
          }
          placeholder="책, 글, 노트, 강의 요약 등 학습시키고 싶은 원문을 붙여넣으세요."
          style={{ minHeight: 320 }}
          value={form.rawText}
        />
      </div>

      <div className="field">
        <label>추가 지시사항</label>
        <textarea
          className="textarea"
          onChange={(event) =>
            setForm((current) => ({ ...current, notes: event.target.value }))
          }
          placeholder="예: 챕터 제목은 목차 그대로 유지해줘, 프롤로그를 따로 잡아줘"
          value={form.notes}
        />
      </div>

      {error ? (
        <div className="badge" style={{ background: "rgba(159,52,18,0.12)" }}>
          {error}
        </div>
      ) : null}

      <div className="rowBetween">
        <p className="muted" style={{ margin: 0 }}>
          긴 원문도 시작, 중간, 끝 구간을 함께 보고 핵심 아이디어를 추정합니다. 다만 줄바꿈이
          많이 깨진 문서라면 목차나 핵심 포인트를 함께 넣는 편이 더 안정적입니다.
        </p>

        <button
          className="button"
          disabled={isPending}
          onClick={() => {
            setError(null);

            if (!form.rawText.trim()) {
              setError("원문을 붙여넣어 주세요.");
              return;
            }

            startTransition(async () => {
              const response = await fetch("/api/ai/import-book", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json"
                },
                body: JSON.stringify(form)
              });

              const payload = (await response.json()) as {
                error?: string;
                book?: { id: string };
              };

              if (!response.ok || !payload.book?.id) {
                setError(payload.error ?? "lesson 생성에 실패했습니다.");
                return;
              }

              router.push(`/books/${payload.book.id}`);
            });
          }}
          type="button"
        >
          {isPending ? "AI가 lesson 생성 중..." : "AI로 lesson 생성"}
        </button>
      </div>
    </section>
  );
}
