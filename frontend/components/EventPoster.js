"use client";

import Image from "next/image";
import { useState } from "react";

const artwork = {
  Festivals: "courtyard", "Religious Yatras": "river", "Cultural Events": "folk",
  "Traditional Celebrations": "lamps", Fairs: "fair", Melas: "fair",
};
export function categoryArt(name) {
  return `/art/${artwork[name] || "lamps"}.webp`;
}

export default function EventPoster({ event, large = false }) {
  const [failed, setFailed] = useState("");
  const url = event.poster_url;
  const demo = event.event_name.endsWith("[DEMO]") && event.description?.startsWith("DEMONSTRATION DATA ONLY.");
  const fallback = demo && event.city === "Visakhapatnam" ? "/art/coast.webp" : categoryArt(event.category?.name);
  const stock = demo && url?.startsWith("https://images.unsplash.com/");
  const src = !url || stock || failed === url ? fallback : url;
  const props = {
    src, alt: "", width: 720, height: 400, loading: large ? "eager" : "lazy",
    className: large ? "detail-poster" : "card-poster",
    onError: () => setFailed(url),
  };
  if (/^https:\/\/(images\.unsplash\.com\/|[\w-]+\.supabase\.co\/storage\/v1\/object\/public\/)/.test(src)) {
    return <Image {...props} sizes={large ? "(max-width: 900px) 100vw, 800px" : "(max-width: 620px) 100vw, (max-width: 950px) 50vw, 420px"} />;
  }
  return <img {...props} />;
}
