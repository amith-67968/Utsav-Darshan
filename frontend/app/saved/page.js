"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import EventCard from "../../components/EventCard";
import { useSavedIds } from "../../components/SaveEvent";
import { api } from "../../lib/api";

export default function Saved() {
  const ids = useSavedIds();
  const key = ids.join(",");
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    let active = true;
    setLoading(true);
    const saved = key.split(",").filter(id => /^[a-f0-9-]{36}$/i.test(id)).reverse();
    Promise.allSettled(saved.map(id => api(`/events/${id}`))).then(results => {
      if (!active) return;
      setRecords(results.map(result => result.value?.data).filter(Boolean));
      setUnavailable(results.some(result => result.status === "rejected"));
      setLoading(false);
    });
    return () => { active = false; };
  }, [key]);
  return <>
    <div className="page-head"><div className="shell"><h1>Saved events</h1>
      <p>Your favourites on this device.</p></div></div>
    <main className="shell content">
      {unavailable && <p role="status">Some saved events are currently unavailable.</p>}
      {records.length ? <div className="grid-events">{records.filter(e => ids.includes(e.id)).map(event =>
        <EventCard key={event.id} event={event} />)}</div> : loading ? <p>Loading saved events…</p> :
        <div className="empty"><h3>{ids.length ? "No listings available" : "Save a celebration for later"}</h3>
          {!ids.length && <p>Tap the heart on any event to find it here.</p>}
          <Link href="/explore" className="button button-primary">Explore events</Link>
        </div>}
    </main>
  </>;
}
