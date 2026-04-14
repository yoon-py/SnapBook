"use client";

import { useState } from "react";

export function AssetUploadField({
  label,
  value,
  folder,
  onChange
}: {
  label: string;
  value: string;
  folder: string;
  onChange: (value: string) => void;
}) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFile(file: File) {
    setIsUploading(true);
    setError(null);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("folder", folder);

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData
      });

      const payload = (await response.json()) as {
        error?: string;
        path?: string;
        publicUrl?: string;
      };

      if (!response.ok || (!payload.publicUrl && !payload.path)) {
        throw new Error(payload.error ?? "업로드에 실패했습니다.");
      }

      onChange(payload.publicUrl ?? payload.path!);
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "업로드 중 오류가 발생했습니다."
      );
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <div className="field">
      <label>{label}</label>
      <input
        className="input"
        onChange={(event) => onChange(event.target.value)}
        placeholder="Supabase public URL 또는 직접 입력한 이미지 URL"
        value={value}
      />
      <div className="row">
        <input
          accept="image/*"
          onChange={(event) => {
            const file = event.target.files?.[0];

            if (file) {
              void handleFile(file);
            }
          }}
          type="file"
        />
        <span className="uploadHint">
          {isUploading
            ? "업로드 중..."
            : "이미지를 올리면 Supabase public URL이 자동으로 채워집니다. 책 표지는 세로 2:3 비율을 권장합니다."}
        </span>
      </div>
      {error ? <span className="uploadHint" style={{ color: "#9f3412" }}>{error}</span> : null}
    </div>
  );
}
