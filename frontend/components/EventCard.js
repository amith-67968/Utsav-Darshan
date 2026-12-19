import Link from "next/link";
import Image from "next/image";
import { CalendarDays, MapPin, ArrowUpRight } from "lucide-react";

const fallback =
  "https://images.unsplash.com/photo-1606293926075-69a00dbadf42?auto=format&fit=crop&w=900&q=80";

/**
 * Poster URLs come from the database and can point at any host a contributor
 * pasted in. next/image throws at runtime for hosts that are not listed in
 * next.config `images.remotePatterns`, so only route posters from hosts we
 * have explicitly allow-listed (Unsplash, Supabase public storage) through
 * the optimizer; everything else keeps a plain lazy <img> so an unusual
 * poster URL can never break a card.
 */
function isOptimizablePoster(url) {
  try {
    const { protocol, hostname, pathname } = new URL(url);
    if (protocol !== "https:") return false;
    if (hostname === "images.unsplash.com") return true;
    return hostname.endsWith(".supabase.co") && pathname.startsWith("/storage/v1/object/public/");
  } catch {
    return false;
  }
}

export default function EventCard({ event }) {
  const date = new Date(event.start_date).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
  const poster = event.poster_url || fallback;
  const description = event.description || "A celebration of local culture, community and tradition.";

  return (
    <Link href={`/events/${event.id}`} className="event-card">
      <div className="event-image">
        {isOptimizablePoster(poster) ? (
          <Image
            src={poster}
            alt={event.event_name}
            width={720}
            height={480}
            sizes="(max-width: 480px) 100vw, (max-width: 900px) 50vw, 380px"
          />
        ) : (
          // Arbitrary contributor-supplied host: see isOptimizablePoster above.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={poster} alt={event.event_name} loading="lazy" decoding="async" width="720" height="480" />
        )}
        <span className="badge">{event.category?.name || event.category_name || "Festival"}</span>
      </div>
      <div className="event-card-body">
        <h3>{event.event_name}</h3>
        <p>
          {description.slice(0, 100)}
          {description.length > 100 ? "…" : ""}
        </p>
        <div className="event-meta">
          <span>
            <CalendarDays size={14} />
            {date}
          </span>
          <span>
            <MapPin size={14} />
            {event.city}
          </span>
        </div>
        <div className="event-card-foot">
          <span>{event.location}</span>
          <ArrowUpRight size={15} />
        </div>
      </div>
    </Link>
  );
}
