import React from "react";

/**
 * Three featured photos in a modern layout: a tall main photo with two
 * staggered photos beside it, rounded and softly lit. Used on the home page
 * banner (tone="dark") and the About page
 * (tone="light"). Photos come from Admin → Page Photos.
 *
 * images: [mainTall, top, bottom], each { src, alt } (src may be null while
 * the admin's choice loads).
 */
// One photo; empty until the page knows which photo the admin chose
const Tile = ({ image, variant }) => (
  <figure className={`wc-showcase-tile wc-${variant}`}>{image?.src && <img src={image.src} alt={image.alt} loading={variant === "main" ? "eager" : "lazy"} />}</figure>
);

export default function PhotoShowcase({ images, tone = "dark", className = "" }) {
  const [main, top, bottom] = images;

  return (
    <div className={`wc-showcase wc-showcase-${tone} ${className}`}>
      <span className="wc-showcase-glow" aria-hidden="true" />
      <span className="wc-showcase-ring" aria-hidden="true" />

      <Tile image={main} variant="main" />
      <Tile image={top} variant="top" />
      <Tile image={bottom} variant="bottom" />
    </div>
  );
}
