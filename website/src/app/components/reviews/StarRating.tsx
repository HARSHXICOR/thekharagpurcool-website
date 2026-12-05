"use client";

import { useId, useState } from "react";
import { Star } from "lucide-react";

const LABELS = ["Poor", "Fair", "Good", "Very good", "Excellent"];

/** Read-only stars, e.g. on testimonials and in the admin list. */
export function StarDisplay({ rating, size = 16 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          size={size}
          aria-hidden="true"
          className={value <= rating ? "fill-yellow-400 text-yellow-400" : "text-gray-600"}
        />
      ))}
    </span>
  );
}

/**
 * 1–5 star picker built on native radio inputs, so keyboard (arrow keys) and
 * screen readers work without extra code. Each star is a 44×44 pt target.
 */
export function StarRatingInput({
  value,
  onChange,
  disabled,
}: {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
}) {
  const name = useId();
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  return (
    <fieldset disabled={disabled} className="min-w-0">
      <legend className="text-sm text-gray-300 mb-1">Your rating</legend>
      <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((star) => (
          <label
            key={star}
            className="relative w-11 h-11 flex items-center justify-center rounded-lg cursor-pointer has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-purple-400"
            onMouseEnter={() => setHover(star)}
          >
            <input
              type="radio"
              name={name}
              value={star}
              checked={value === star}
              onChange={() => onChange(star)}
              className="sr-only"
              aria-label={`${star} star${star > 1 ? "s" : ""}, ${LABELS[star - 1]}`}
            />
            <Star
              size={28}
              aria-hidden="true"
              className={`transition-colors ${
                star <= shown ? "fill-yellow-400 text-yellow-400" : "text-gray-600"
              }`}
            />
          </label>
        ))}
        <span className="ml-2 text-sm text-gray-400 min-w-[5rem]" aria-live="polite">
          {shown ? LABELS[shown - 1] : "Not rated"}
        </span>
      </div>
    </fieldset>
  );
}
