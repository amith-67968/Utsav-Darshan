import Link from "next/link";
import { CalendarDays, CalendarPlus, MapPin, ExternalLink } from "lucide-react";
import { API } from "../../../lib/api";
import LazyEventMap from "../../../components/LazyEventMap";

export const revalidate = 60;

async function getEvent(id) {
  try {
    const response = await fetch(`${API}/events/${id}`, { next: { revalidate: 60 } });
    if (response.ok) return (await response.json()).data;
  } catch {}
  return null;
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  const event = await getEvent(id);
  if (!event) return { title: "Event not found | Utsav Darshan" };
  const description = (event.description || "A celebration of local culture and community.").slice(0, 160);
  return {
    title: `${event.event_name} in ${event.city} | Utsav Darshan`,
    description,
    openGraph: {
      title: event.event_name,
      description,
      images: event.poster_url ? [{ url: event.poster_url }] : undefined,
    },
  };
}

export default async function EventDetail({ params }) {
  const { id } = await params;
  const event = await getEvent(id);
  if (!event) {
    return (
      <main className="content shell">
        <div className="empty">
          <h3>Event not found</h3>
          <p>This event may have moved or is not publicly listed.</p>
          <Link className="text-link" href="/explore">Back to Explore</Link>
        </div>
      </main>
    );
  }
  const start = new Date(event.start_date).toLocaleDateString("en-IN", {
    day: "numeric", month: "long", year: "numeric",
  });
  const end = event.end_date && event.end_date !== event.start_date
    ? ` to ${new Date(event.end_date).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`
    : "";
  return (
    <main className="content shell">
      <div className="detail-grid">
        <article className="detail-main">
          <img
            className="detail-poster"
            src={event.poster_url || "https://images.unsplash.com/photo-1606293926075-69a00dbadf42?auto=format&fit=crop&w=1200&q=85"}
            alt={event.event_name}
            width="1200"
            height="800"
            fetchPriority="high"
            decoding="async"
          />
          <span className="eyebrow" style={{ marginTop: 24 }}>{event.category?.name || "Cultural event"}</span>
          <h1>{event.event_name}</h1>
          <p>{event.description}</p>
          <h2 style={{ fontSize: 21, letterSpacing: "-.03em", marginTop: 30 }}>Why it matters</h2>
          <p>{event.cultural_significance || "A chance to experience the traditions, stories and community spirit that make this place unique."}</p>
        </article>
        <aside className="detail-sidebar">
          <h3>Event details</h3>
          <div className="detail-row">
            <CalendarDays size={17} />
            <div><strong>{start}</strong>{end}</div>
          </div>
          <div className="detail-row">
            <MapPin size={17} />
            <div><strong>{event.city}</strong>{event.location}</div>
          </div>
          <LazyEventMap latitude={event.latitude} longitude={event.longitude} name={event.event_name} />
          <div className="detail-actions">
            <a className="button button-primary" href={`${API}/events/${event.id}/ical`} download>
              Add to calendar <CalendarPlus size={15} />
            </a>
            <a
              className="button button-outline"
              target="_blank"
              rel="noreferrer"
              href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(`${event.location}, ${event.city}`)}`}
            >
              View on map <ExternalLink size={14} />
            </a>
          </div>
          <Link className="text-link" style={{ marginTop: 20 }} href={`/events/${event.id}/report`}>
            Report incorrect information
          </Link>
        </aside>
      </div>
    </main>
  );
}
