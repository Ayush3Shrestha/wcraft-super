import React from "react";
import { Star } from "lucide-react";
import "../../styles/reviews.css";

export const MAX_REVIEW_WORDS = 600;
export const countWords = (text = "") => String(text).trim().split(/\s+/).filter(Boolean).length;

/** Read-only stars; half stars for averages like 4.5 */
export function Stars({ value = 0, size = 14, className = "" }) {
  const rounded = Math.round(value * 2) / 2;
  return (
    <span className={`wc-stars ${className}`} role="img" aria-label={`${rounded} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = rounded >= n ? 1 : rounded >= n - 0.5 ? 0.5 : 0;
        return (
          <span key={n} className="wc-star" style={{ width: size, height: size }} aria-hidden="true">
            <Star size={size} className="wc-star-empty" />
            {fill > 0 && (
              <span className="wc-star-fill" style={{ width: `${fill * 100}%` }}>
                <Star size={size} />
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

/** Star picker: five radio buttons, so it works with the keyboard and screen readers */
export function StarInput({ value, onChange, name = "rating", invalid, describedBy }) {
  const words = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
  return (
    <div className="wc-star-input" role="radiogroup" aria-label="Your rating" aria-invalid={invalid || undefined} aria-describedby={describedBy}>
      {[1, 2, 3, 4, 5].map((n) => (
        <label key={n} className={value >= n ? "wc-on" : ""} title={`${n} star${n > 1 ? "s" : ""}: ${words[n]}`}>
          <input type="radio" name={name} value={n} checked={value === n} onChange={() => onChange(n)} className="sr-only" />
          <Star size={26} aria-hidden="true" />
          <span className="sr-only">
            {n} star{n > 1 ? "s" : ""}, {words[n]}
          </span>
        </label>
      ))}
      {value > 0 && <span className="wc-star-word">{words[value]}</span>}
    </div>
  );
}
