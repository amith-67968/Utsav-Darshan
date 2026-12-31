import Link from "next/link";
import { MapPin, CalendarDays } from "lucide-react";
import EventPoster from "./EventPoster";
import SaveEvent from "./SaveEvent";

export default function EventCard({ event }) {
  const demo = event.event_name.endsWith("[DEMO]");
  const start = new Date(event.start_date + "T00:00:00");
  const end = new Date((event.end_date || event.start_date) + "T00:00:00");
  const date = new Intl.DateTimeFormat("en-IN", { month: "short", day: "numeric", year: "numeric" });
  return (
    <article className="event-card">
      <Link href={`/events/${event.id}`}>
        <div className="event-image">
          <EventPoster event={event} />
          <span className="badge">{event.category?.name || event.category_name || "Festival"}</span>
        </div>
        <div className="event-card-body">
          <div className="event-date"><CalendarDays size={15} />{date.formatRange(start, end)}
            {demo && <span className="demo">Demo</span>}
          </div>
          <h3>{event.event_name.replace(/\s*\[DEMO\]$/, "")}</h3>
          <div className="event-location"><MapPin size={16} /><span>{event.city} · {event.location}</span></div>
        </div>
      </Link>
      <SaveEvent event={event} />
    </article>
  );
}
