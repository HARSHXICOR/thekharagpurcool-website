"use client";

import { useRef, useState } from "react";
import { ImagePlus, Link2, Loader2, Trash2 } from "lucide-react";
import { BlogCover } from "./BlogCover";

const MAX_INPUT_BYTES = 20 * 1024 * 1024;
const MAX_WIDTH = 1600;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "image/gif"];

/** Scales a photo down to at most 1600px wide and re-encodes it, so covers load fast. GIFs are kept as they are. */
async function shrink(file: File): Promise<Blob> {
  if (file.type === "image/gif") return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_WIDTH / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
  return blob && blob.size < file.size ? blob : file;
}

type Props = {
  value: string;
  onChange: (url: string) => void;
  fetchWithAuth: (input: string, init?: RequestInit) => Promise<Response>;
  category: string;
  inputClass: string;
};

/** Cover image picker for the blog editor: upload a file, or paste a link. */
export function CoverImageField({ value, onChange, fetchWithAuth, category, inputClass }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showUrl, setShowUrl] = useState(Boolean(value) && !value.startsWith("/api/blog-images/"));

  async function upload(file: File) {
    setError(null);
    if (!ACCEPTED.includes(file.type)) {
      setError("Choose a JPG, PNG, WebP or GIF image.");
      return;
    }
    if (file.size > MAX_INPUT_BYTES) {
      setError("That image is larger than 20 MB. Choose a smaller one.");
      return;
    }
    setUploading(true);
    try {
      const blob = await shrink(file);
      const form = new FormData();
      const ext = blob.type.split("/")[1] || "img";
      form.append("file", blob, `cover.${ext}`);
      const response = await fetchWithAuth("/api/admin/blog-images", { method: "POST", body: form });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(payload.message || "Upload failed.");
      onChange(payload.url);
      setShowUrl(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="block text-sm text-gray-300 mb-2" id="cover-image-label">
        Cover image
      </span>

      <div className="aspect-[2/1] rounded-2xl overflow-hidden border border-white/10 mb-3 relative">
        <BlogCover src={value || null} alt={value ? "Cover preview" : "Default cover preview"} category={category || null} size="lg" />
        {uploading && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center gap-2 text-sm" role="status">
            <Loader2 size={18} className="animate-spin motion-reduce:animate-none" aria-hidden="true" /> Uploading…
          </div>
        )}
      </div>
      {!value && (
        <p className="text-xs text-gray-500 mb-3">
          No image yet, so the post uses the Instagram-style cover shown above.
        </p>
      )}

      <input
        ref={fileRef}
        type="file"
        accept={ACCEPTED.join(",")}
        className="sr-only"
        id="cover-image-file"
        aria-labelledby="cover-image-label"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void upload(file);
        }}
      />

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="min-h-11 px-4 rounded-full gradient-purple-teal inline-flex items-center gap-2 text-sm disabled:opacity-50"
        >
          <ImagePlus size={16} aria-hidden="true" />
          {value ? "Replace image" : "Upload image"}
        </button>
        <button
          type="button"
          onClick={() => setShowUrl((v) => !v)}
          aria-expanded={showUrl}
          className="min-h-11 px-4 rounded-full glass-light hover:glass inline-flex items-center gap-2 text-sm"
        >
          <Link2 size={16} aria-hidden="true" /> Use a link
        </button>
        {value && (
          <button
            type="button"
            onClick={() => {
              onChange("");
              setError(null);
            }}
            className="min-h-11 px-4 rounded-full bg-red-500/10 border border-red-500/25 text-red-300 hover:bg-red-500/20 inline-flex items-center gap-2 text-sm"
          >
            <Trash2 size={16} aria-hidden="true" /> Remove
          </button>
        )}
      </div>

      {showUrl && (
        <div className="mt-3">
          <label htmlFor="blog-image" className="block text-xs text-gray-400 mb-1">
            Image link (https://…)
          </label>
          <input
            id="blog-image"
            type="url"
            value={value.startsWith("/api/blog-images/") ? "" : value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="https://…"
            className={inputClass}
          />
        </div>
      )}

      <p className="mt-2 text-xs text-gray-500">
        JPG, PNG, WebP or GIF. Large photos are resized automatically. A wide image (2:1) looks best.
      </p>
      {error && (
        <p className="mt-2 text-sm text-red-400" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
