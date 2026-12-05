import { Instagram } from "lucide-react";
import { ImageWithFallback } from "../figma/ImageWithFallback";

/**
 * A post's cover: its own image when it has one, otherwise a branded
 * Instagram-style gradient card with the category, so no post shows a stock photo.
 */
export function BlogCover({
  src,
  alt,
  category,
  className = "",
  size = "md",
}: {
  src?: string | null;
  alt: string;
  category?: string | null;
  className?: string;
  size?: "md" | "lg";
}) {
  if (src) {
    return <ImageWithFallback src={src} alt={alt} className={`w-full h-full object-cover ${className}`} />;
  }

  const large = size === "lg";
  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br from-[#4f5bd5] via-[#d62976] to-[#feda75] ${className}`}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.25),transparent_55%)]" aria-hidden="true" />
      <div className="absolute -right-10 -bottom-10 w-56 h-56 rounded-full bg-white/10 blur-2xl" aria-hidden="true" />
      <div className="relative h-full flex flex-col items-center justify-center gap-3 text-white p-6 text-center">
        <span
          className={`${large ? "w-28 h-28 rounded-[2rem]" : "w-16 h-16 rounded-2xl"} bg-white/15 backdrop-blur-sm border border-white/30 shadow-2xl flex items-center justify-center`}
          aria-hidden="true"
        >
          <Instagram size={large ? 56 : 32} strokeWidth={1.75} />
        </span>
        <span className={`${large ? "text-xl" : "text-sm"} font-semibold tracking-wide drop-shadow`}>
          @the_kharagpur_wala_
        </span>
        {category && large && (
          <span className="text-sm text-white/85 uppercase tracking-[0.2em]">{category}</span>
        )}
      </div>
    </div>
  );
}
