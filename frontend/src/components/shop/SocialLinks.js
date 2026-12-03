import React from "react";
import { SOCIAL_LINKS } from "../../content/socialLinks";

/**
 * Round social media icons. tone="dark" for maroon/dark backgrounds (footer),
 * "light" for cream pages. Profiles without an address yet show their icon,
 * marked "coming soon", but aren't links.
 */
export default function SocialLinks({ tone = "light", className = "" }) {
  return (
    <ul className={`wc-social ${tone === "dark" ? "wc-social-dark" : ""} ${className}`} aria-label="Follow us">
      {SOCIAL_LINKS.map(({ key, label, Icon, url }) => (
        <li key={key}>
          {url ? (
            <a href={url} target="_blank" rel="noopener noreferrer" className="wc-social-icon" aria-label={`${label} (opens in a new tab)`} title={label}>
              <Icon aria-hidden="true" />
            </a>
          ) : (
            <span className="wc-social-icon wc-soon" role="img" aria-label={`${label}, coming soon`} title={`${label}: coming soon`}>
              <Icon aria-hidden="true" />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
