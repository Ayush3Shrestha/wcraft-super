import { FaFacebookF, FaInstagram, FaPinterestP, FaTiktok } from "react-icons/fa6";

// The shop's social media profiles, shown in the footer, the phone menu and
// on the Contact page.
//
// Paste each profile's full address into `url`, e.g.
//   url: "https://www.facebook.com/welcomecraftcenter",
// (or set REACT_APP_FACEBOOK_URL etc. in frontend/.env, which wins).
// Until a profile has an address its icon is shown but not clickable.
// To hide one completely, delete its line.


export const SOCIAL_LINKS = [
  { key: "facebook", label: "Facebook", Icon: FaFacebookF, url: "https://www.facebook.com/profile.php?id=100075917438149&mibextid=wwXIfr&rdid=TgDLuEK13wILYLCm&share_url=https%3A%2F%2Fwww.facebook.com%2Fshare%2F1Dj7jpjqVT%2F%3Fmibextid%3DwwXIfr#" || "" },
  { key: "instagram", label: "Instagram", Icon: FaInstagram, url: "https://www.instagram.com/welcome_craft_center?dmpr=ZGNjM2ZoOHRhZm1x" || "" },
  { key: "tiktok", label: "TikTok", Icon: FaTiktok, url: "https://www.tiktok.com/@welcomecraftcenter4788?_r=1&_t=ZS-9BwDgvDEbby" || "" },
  { key: "pinterest", label: "Pinterest", Icon: FaPinterestP, url: "https://www.pinterest.com/welcomecraftcenter/?invite_code=27946d79b4ae4892a03fd67d92013720&sender=270216183801801737" || "" },
];
