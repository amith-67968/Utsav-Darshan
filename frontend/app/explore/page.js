"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, RotateCcw } from "lucide-react";
import EventCard from "../../components/EventCard";
import EventSkeleton from "../../components/EventSkeleton";
import { api } from "../../lib/api";

export default function Explore() {
  const [events, setEvents] = useState([]);
  const [cities, setCities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [filtersReady, setFiltersReady] = useState(false);
  const [q, setQ] = useState("");
  const [city, setCity] = useState("");
  const [category, setCategory] = useState("");
  const [sort, setSort] = useState("date_asc");
  const [retry, setRetry] = useState(0);
  const [total, setTotal] = useState(null);

  useEffect(() => {
    let active = true;
    Promise.all([api("/cities"), api("/categories?active=true")]).then(([cityData, categoryData]) => {
      if (!active) return;
      setCities(cityData.data || []);
      setCategories(categoryData.data || []);
    }).catch(() => {});

    if (retry) return () => { active = false; };
    const params = new URLSearchParams(window.location.search);
    setQ(params.get("q") || "");
    setCity(params.get("city") || "");
    setCategory(params.get("category") || "");
    const requestedSort = params.get("sort");
    if (["date_asc", "date_desc", "name_asc", "recently_added"].includes(requestedSort)) setSort(requestedSort);
    setFiltersReady(true);
    return () => { active = false; };
  }, [retry]);

  useEffect(() => {
    if (!filtersReady) return;
    const controller = new AbortController();
    const query = new URLSearchParams();
    if (q.trim()) query.set("q", q.trim());
    if (city) query.set("city", city);
    if (category) query.set("category", category);
    query.set("sort", sort);
    query.set("limit", "48");
    const timer = window.setTimeout(() => {
      setLoading(true);
      setError("");
      api(`/events?${query}`, { signal: controller.signal })
        .then((data) => { setEvents(data.data || []); setTotal(typeof data.count === "number" ? data.count : null); })
        .catch((err) => { if (err.name !== "AbortError") setError(err.message); })
        .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    }, 220);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [filtersReady, q, city, category, sort, retry]);

  return <>
    <div className="page-head"><div className="shell"><span className="eyebrow">Discover local culture</span><h1>Explore events</h1><p>Find a festival, fair or gathering worth stepping out for.</p></div></div>
    <main className="content shell">
      <div className="filterbar explore-filters"><label className="explore-query"><Search size={19}/><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events or places" aria-label="Search events"/></label><select value={city} onChange={(e) => setCity(e.target.value)} aria-label="Filter by city"><option value="">All cities</option>{cities.map((name) => <option key={name}>{name}</option>)}</select><select value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Filter by category"><option value="">All categories</option>{categories.map((item) => <option key={item.id} value={item.name}>{item.name}</option>)}</select><select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort events"><option value="date_asc">Soonest first</option><option value="date_desc">Latest first</option><option value="name_asc">Name A–Z</option><option value="recently_added">Recently added</option></select></div>
      <div className="results-bar">
        <span role="status">{loading ? "Finding events…" : !error && total !== null ? `${total} ${total === 1 ? "event" : "events"} found` : ""}</span>
        {(q || city || category || sort !== "date_asc") && <button className="text-link" onClick={() => {
          setQ(""); setCity(""); setCategory(""); setSort("date_asc");
          window.history.replaceState(null, "", "/explore");
        }}><RotateCcw size={14} /> Reset filters</button>}
      </div>
      {error ? <div className="empty"><h3>We couldn’t load events</h3><p>Please try again in a moment.</p><button className="button button-outline" onClick={() => setRetry(n => n + 1)}>Try again</button></div> : loading && events.length === 0 ? <div className="grid-events" aria-label="Loading events" aria-busy="true">{Array.from({ length: 6 }, (_, index) => <EventSkeleton key={index}/>)}</div> : events.length ? <div className="grid-events" aria-busy={loading}>{events.map((event) => <EventCard key={event.id} event={event}/>)}</div> : <div className="empty"><h3>No approved events found</h3><p>Try another search, or <Link className="text-link" href="/contributor/submit">share an event</Link> with the community.</p></div>}
    </main>
  </>;
}
