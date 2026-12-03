// Photos on the home and about pages that the admin can change (Admin →
// Page Photos). Each slot has a built-in photo, shown until the admin uploads
// one. Keep the slot names in step with backend/src/Config/siteImageSlots.js.

import { useSyncExternalStore } from "react";
import { API_BASE_URL } from "../services/apiService";
import { imageUrl } from "./productDisplay";

const pub = (file) => `${process.env.PUBLIC_URL}/images/${file}`;

export const SITE_IMAGE_GROUPS = [
  {
    title: "Home page banner",
    description: "The large banner at the top of the home page: a background photo and three photos on the right.",
    slots: [
      { slot: "home-hero-background", label: "Background", hint: "Wide photo, shown darkened behind the text", fallback: pub("hero-tara.webp"), alt: "", wide: true },
      { slot: "home-hero-1", label: "Top left photo", fallback: pub("guru.jpg"), alt: "Gold finished statue of Guru Rinpoche" },
      { slot: "home-hero-2", label: "Bottom left photo", fallback: pub("bajra.jpg"), alt: "Hand-finished deity statue" },
      { slot: "home-hero-3", label: "Tall right photo", hint: "Tall (portrait) photos fit best", fallback: pub("Buddha1.jpg"), alt: "Seated Buddha statue" },
    ],
  },
  {
    title: "About page",
    description: "The banner behind “About Us” and the three photos next to “Our Story”.",
    slots: [
      { slot: "about-hero-background", label: "Banner background", hint: "Wide photo, shown darkened behind the title", fallback: pub("image.png"), alt: "", wide: true },
      { slot: "about-story-1", label: "Story: top left photo", fallback: pub("guru.jpg"), alt: "Gold finished statue of Guru Rinpoche" },
      { slot: "about-story-2", label: "Story: bottom left photo", fallback: pub("bajra.jpg"), alt: "Hand-finished deity statue" },
      { slot: "about-story-3", label: "Story: tall right photo", hint: "Tall (portrait) photos fit best", fallback: pub("Buddha1.jpg"), alt: "Seated Buddha statue" },
    ],
  },
];

const SLOTS = Object.fromEntries(SITE_IMAGE_GROUPS.flatMap((g) => g.slots).map((s) => [s.slot, s]));

// Shared, loaded once per visit
let state = { images: {}, loaded: false };
const listeners = new Set();
let loading = null;

function load() {
  if (!loading) {
    // Always check with the server, so a photo the admin just changed shows
    loading = fetch(`${API_BASE_URL}/site-images`, { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : { images: {} }))
      .then((data) => {
        state = { images: data.images || {}, loaded: true };
      })
      .catch(() => {
        state = { ...state, loaded: true };
      })
      .finally(() => listeners.forEach((l) => l()));
  }
  return loading;
}

/** After the admin changes a photo, so the pages show it without a reload */
export function setSiteImage(slot, value) {
  const images = { ...state.images };
  if (value) images[slot] = value;
  else delete images[slot];
  state = { ...state, images };
  listeners.forEach((l) => l());
}

const subscribe = (l) => {
  listeners.add(l);
  load();
  return () => listeners.delete(l);
};

/**
 * Returns photo(slot) -> { src, alt, custom }. src is null for the moment
 * before the admin's choices have loaded, so a replaced built-in photo never
 * flashes up first; if they can't be loaded, the built-in photos are shown.
 */
export function useSiteImages() {
  const snapshot = useSyncExternalStore(subscribe, () => state);
  return (slot) => {
    const def = SLOTS[slot] || {};
    const set = snapshot.images[slot];
    if (set?.image) return { src: imageUrl(set.image), alt: set.alt || def.alt || "", custom: true };
    return { src: snapshot.loaded ? def.fallback : null, alt: def.alt || "", custom: false };
  };
}
