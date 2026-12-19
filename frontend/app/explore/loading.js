import EventSkeleton from "../../components/EventSkeleton";

/**
 * Shown while the explore segment loads during navigation. The explore page
 * itself is a client component with its own skeleton state for filter
 * changes; this only covers the route transition, mirroring its layout so
 * there is no layout shift when the page arrives.
 */
export default function ExploreLoading() {
  return (
    <>
      <div className="page-head">
        <div className="shell">
          <span className="eyebrow">Discover local culture</span>
          <h1>Explore events</h1>
          <p>Find a festival, fair or gathering worth stepping out for.</p>
        </div>
      </div>
      <main className="content shell">
        <p className="sr-only" role="status">
          Loading events…
        </p>
        <div className="grid-events" aria-busy="true">
          {Array.from({ length: 6 }, (_, index) => (
            <EventSkeleton key={index} />
          ))}
        </div>
      </main>
    </>
  );
}
