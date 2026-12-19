import Link from "next/link";
import { ArrowRight, CalendarDays, MapPin, Search, Users, Sparkles } from "lucide-react";
import EventCard from "../components/EventCard";
import Reveal from "../components/Reveal";
import Tilt from "../components/Tilt";
import { API } from "../lib/api";

async function getData(path) {
  try {
    const response = await fetch(`${API}${path}`, { next: { revalidate: 60 } });
    if (response.ok) return await response.json();
  } catch {}
  return { data: [] };
}

export const revalidate = 60;

const cityImages = {
  Jaipur: "https://images.unsplash.com/photo-1599661046827-dacff0c0f09a?auto=format&fit=crop&w=700&q=80",
  Varanasi: "https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=700&q=80",
  Kolkata: "https://images.unsplash.com/photo-1558431382-27e303142255?auto=format&fit=crop&w=700&q=80",
  Kochi: "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?auto=format&fit=crop&w=700&q=80",
};
const defaultCityImage =
  "https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?auto=format&fit=crop&w=700&q=80";

export default async function Home() {
  const [upcomingResult, eventResult, cityResult, categoryResult, statsResult] = await Promise.all([
    getData("/events/upcoming?days=7&limit=3"),
    getData("/events?limit=3"),
    getData("/cities"),
    getData("/categories?active=true"),
    getData("/stats/public"),
  ]);
  // Prefer this week's celebrations; fall back to the next approved events
  // (also covers older API deployments without the upcoming endpoint).
  const upcoming = upcomingResult.data || [];
  const events = upcoming.length ? upcoming : eventResult.data || [];
  const cities = cityResult.data || [];
  const categories = categoryResult.data || [];
  const publicStats = statsResult.data || {};
  // Only surface counts we actually fetched; never render a misleading "0".
  const stats = [
    publicStats.upcomingThisWeek
      ? { value: publicStats.upcomingThisWeek, label: "happening this week" }
      : null,
    cities.length ? { value: cities.length, label: cities.length === 1 ? "city" : "cities" } : null,
    categories.length
      ? { value: categories.length, label: categories.length === 1 ? "kind of celebration" : "kinds of celebration" }
      : null,
  ].filter(Boolean);

  return (
    <main>
      <section className="hero">
        <span className="hero-orb hero-orb-one" aria-hidden="true" />
        <span className="hero-orb hero-orb-two" aria-hidden="true" />
        <span className="hero-orb hero-orb-three" aria-hidden="true" />
        <div className="shell hero-layout">
          <div className="hero-content">
            <span className="eyebrow">
              <Sparkles size={14} /> India&apos;s local culture, closer
            </span>
            <h1>
              Find the <em>festivals</em>
              <br />
              that make a place.
            </h1>
            <p className="hero-copy">
              From neighbourhood melas to centuries-old celebrations, discover the stories and
              gatherings happening in cities across India.
            </p>
            <form action="/explore" className="search-panel">
              <label className="search-field">
                <Search size={18} />
                <input name="q" placeholder="Search festivals, fairs and more" aria-label="Search events" />
              </label>
              <span className="search-divider" />
              <label className="search-field">
                <MapPin size={18} />
                <select name="city" defaultValue="">
                  <option value="">Everywhere</option>
                  {cities.map((city) => (
                    <option key={city}>{city}</option>
                  ))}
                </select>
              </label>
              <button className="button button-primary" type="submit">
                Find events <ArrowRight size={16} />
              </button>
            </form>
            <div className="hero-meta">
              <span>
                <CalendarDays size={14} /> Updated city calendars
              </span>
              <span>
                <Users size={14} /> Community shared
              </span>
            </div>
            {stats.length ? (
              <dl className="hero-stats">
                {stats.map((stat) => (
                  <div className="hero-stat" key={stat.label}>
                    <dt>{stat.label}</dt>
                    <dd>{stat.value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
          </div>

          <div className="hero-art-wrap">
            <Tilt className="hero-tilt" max={6}>
              <div className="hero-art">
                <div className="hero-art-visual" aria-hidden="true">
                  <svg className="hero-art-arches" viewBox="0 0 420 345" fill="none">
                    <path d="M42 345V180C42 88 117 16 210 16s168 72 168 164v165" />
                    <path d="M88 345V198c0-67 55-122 122-122s122 55 122 122v147" />
                    <path d="M137 345V218c0-40 33-73 73-73s73 33 73 73v127" />
                    <path d="M190 345V238c0-11 9-20 20-20s20 9 20 20v107" />
                  </svg>
                  <span className="hero-ring" />
                  <span className="hero-light hero-light-one" />
                  <span className="hero-light hero-light-two" />
                  <span className="hero-light hero-light-three" />
                  <span className="hero-light hero-light-four" />
                  <span className="hero-diya hero-diya-one" />
                  <span className="hero-diya hero-diya-two" />
                  <span className="hero-diya hero-diya-three" />
                </div>
                <div className="hero-art-label">
                  <strong>Every city has a story.</strong>
                  Find the celebration that tells it.
                </div>
              </div>
              <span className="hero-chip hero-chip-one" aria-hidden="true">
                <span className="hero-chip-dot" /> Melas, yatras &amp; fairs
              </span>
              <span className="hero-chip hero-chip-two" aria-hidden="true">
                <span className="hero-chip-dot hero-chip-dot-teal" /> Shared by neighbours
              </span>
            </Tilt>
          </div>
        </div>
      </section>

      <section className="section">
        <Reveal>
          <div className="shell">
            <div className="section-head">
              <div>
                <span className="eyebrow">Happening soon</span>
                <h2>Gather around</h2>
                <p>Experiences worth making a little journey for.</p>
              </div>
              <Link className="text-link" href="/explore">
                Explore all events <ArrowRight size={15} />
              </Link>
            </div>
            {events.length ? (
              <div className="grid-events">
                {events.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            ) : (
              <div className="empty">
                <h3>New celebrations are being added</h3>
                <p>Come back soon, or help your city get started by sharing an event.</p>
                <Link className="text-link" href="/contributor/submit">
                  Share a local event <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </div>
        </Reveal>
      </section>

      <section className="section section-soft">
        <Reveal>
          <div className="shell">
            <div className="section-head">
              <div>
                <span className="eyebrow">A place to begin</span>
                <h2>Explore by city</h2>
                <p>See what is bringing communities together.</p>
              </div>
            </div>
            {cities.length ? (
              <div className="city-grid">
                {cities.slice(0, 8).map((city) => (
                  <Link
                    key={city}
                    href={`/explore?city=${encodeURIComponent(city)}`}
                    className="city-card"
                    style={{ "--city-image": `url('${cityImages[city] || defaultCityImage}')` }}
                  >
                    <strong>{city}</strong>
                    <span>Explore local events</span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="empty">
                <h3>City calendars are getting started</h3>
                <p>Approved events will appear here as communities add them.</p>
              </div>
            )}
          </div>
        </Reveal>
      </section>

      <section className="section">
        <Reveal>
          <div className="shell">
            <div className="section-head">
              <div>
                <span className="eyebrow">Follow your curiosity</span>
                <h2>Find your kind of celebration</h2>
              </div>
            </div>
            {categories.length ? (
              <div className="category-list">
                {categories.map((category) => (
                  <Link
                    key={category.id}
                    className="category-chip"
                    href={`/explore?category=${encodeURIComponent(category.name)}`}
                  >
                    {category.name}
                  </Link>
                ))}
              </div>
            ) : (
              <div className="empty">
                <h3>Celebration kinds are being added</h3>
                <p>Categories will appear here as communities share their events.</p>
              </div>
            )}
          </div>
        </Reveal>
      </section>

      <section className="section section-soft">
        <Reveal>
          <div className="shell">
            <div className="contribute-band">
              <div>
                <h2>Know a celebration we should know?</h2>
                <p>Help your community share local traditions with visitors and neighbours.</p>
              </div>
              <Link className="button button-primary" href="/contributor/submit">
                Share an event <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </Reveal>
      </section>
    </main>
  );
}
