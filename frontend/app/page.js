import Link from "next/link";
import { ArrowRight, ArrowUpRight, MapPin, Search, ChevronDown, PartyPopper, Drama, FerrisWheel, Tent, Landmark, Flower2, Shapes } from "lucide-react";
import EventCard from "../components/EventCard";
import Reveal from "../components/Reveal";
import { Flower } from "../components/Brand";
import { API } from "../lib/api";

export const revalidate = 60;

async function getData(path) {
  try {
    const response = await fetch(`${API}${path}`, { next: { revalidate: 60 } });
    if (response.ok) return (await response.json()).data;
  } catch {}
  return null;
}

const kinds = {
  Festivals: [PartyPopper, "orange"], "Cultural Events": [Drama, "violet"],
  Fairs: [FerrisWheel, "teal"], Melas: [Tent, "rose"],
  "Religious Yatras": [Landmark, "gold"], "Traditional Celebrations": [Flower2, "blue"],
};

export default async function Home() {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
  const [upcoming, all, cities, categories, stats] = await Promise.all([
    getData(`/events?overlapFrom=${today}&limit=3`),
    getData("/events?limit=3"), getData("/cities"), getData("/categories?active=true"), getData("/stats/public"),
  ]);
  const events = upcoming?.length ? upcoming : all;
  const names = categories?.length ? categories.map(c => c.name) : Object.keys(kinds);
  const rank = name => Object.keys(kinds).indexOf(name) < 0 ? 99 : Object.keys(kinds).indexOf(name);
  return (
    <main>
      <section className="hero">
        <div className="shell hero-copy">
          <span className="eyebrow"><Flower size={19} /> India’s cultural calendar</span>
          <h1>Discover India’s<br /><em>festivals &amp; fairs</em></h1>
          <p>Explore local traditions, cultural events and celebrations across India.</p>
          <form action="/explore" className="search-panel">
            <label><Search size={20} /><input name="q" placeholder="Search events, festivals…" aria-label="Search events" /></label>
            <label><MapPin size={19} /><select name="city" aria-label="Choose a city" defaultValue="">
              <option value="">All cities</option>
              {cities?.map(city => <option key={city}>{city}</option>)}
            </select><ChevronDown size={16} /></label>
            <button className="button button-primary">Search</button>
          </form>
        </div>
      </section>

      <nav className="shell categories" aria-label="Browse by category">
        {names.sort((a,b) => rank(a) - rank(b)).map(name => {
          const [Icon, tone] = Object.hasOwn(kinds, name) ? kinds[name] : [Shapes, "orange"];
          return <Link className={tone} key={name} href={`/explore?category=${encodeURIComponent(name)}`}>
            <Icon size={21} />{name}
          </Link>;
        })}
      </nav>

      <section className="shell upcoming">
        <div className="section-head">
          <h2>{upcoming?.length || !events?.length ? "Upcoming events" : "Explore events"}</h2>
          <Link className="text-link" href="/explore">View all events <ArrowRight size={17} /></Link>
        </div>
        {events?.length ? (
          <div className="grid-events">{events.map(event => <EventCard key={event.id} event={event} />)}</div>
        ) : (
          <div className="empty">
            <h3>{events ? "No celebrations listed yet" : "We couldn’t load the calendar"}</h3>
            <p>{events ? "Help people discover a tradition from your city." : "Event listings are temporarily unavailable."}</p>
            <Link className="text-link" href={events ? "/contributor/submit" : "/explore"}>
              {events ? "Share an event" : "Try Explore"} <ArrowRight size={16} />
            </Link>
          </div>
        )}
      </section>

      {cities?.length > 0 && <Reveal><section className="shell city-section">
        <div className="section-head"><h2>Explore by city</h2>
          <Link className="text-link" href="/explore">All cities <ArrowRight size={17} /></Link>
        </div>
        <div className="city-grid">{cities.slice(0, 8).map(city =>
          <Link key={city} href={`/explore?city=${encodeURIComponent(city)}`}>
            <MapPin size={18} />{city}<ArrowUpRight size={16} />
          </Link>)}</div>
        <div className="stats">
          {stats?.totalEvents > 0 && <span>{stats.totalEvents} events</span>}
          <span>{cities.length} cities</span>
          {categories?.length > 0 && <span>{categories.length} categories</span>}
          {stats?.upcomingThisWeek > 0 && <span>{stats.upcomingThisWeek} this week</span>}
        </div>
      </section></Reveal>}

      <section className="shell contribute-band">
        <div><h2>Share a local celebration</h2><p>Help people find the festivals and gatherings in your neighbourhood.</p></div>
        <Link className="button button-primary" href="/contributor/submit">Submit an event <ArrowRight size={17} /></Link>
      </section>
    </main>
  );
}
