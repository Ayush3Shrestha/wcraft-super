import { FaFacebookF, FaInstagram, FaPinterestP, FaTiktok, FaYoutube } from "react-icons/fa6";

// The shop's social media profiles, shown in the footer, the phone menu and
// on the Contact page.
//
// Paste each profile's full address into `url`, e.g.
//   url: "https://www.facebook.com/welcomecraftcenter",
// (or set REACT_APP_FACEBOOK_URL etc. in frontend/.env, which wins).
// Until a profile has an address its icon is shown but not clickable.
// To hide one completely, delete its line.

const env = (name) => (process.env[name] || "").trim();

export const SOCIAL_LINKS = [
  { key: "facebook", label: "Facebook", Icon: FaFacebookF, url: "https://www.facebook.com/p/Welcome-CRAFT-Center-100066885885729/" || "" },
  { key: "instagram", label: "Instagram", Icon: FaInstagram, url: env("REACT_APP_INSTAGRAM_URL") || "" },
  { key: "tiktok", label: "TikTok", Icon: FaTiktok, url: env("REACT_APP_TIKTOK_URL") || "" },
  { key: "youtube", label: "YouTube", Icon: FaYoutube, url: env("REACT_APP_YOUTUBE_URL") || "" },
  { key: "pinterest", label: "Pinterest", Icon: FaPinterestP, url: env("REACT_APP_PINTEREST_URL") || "" },
];
