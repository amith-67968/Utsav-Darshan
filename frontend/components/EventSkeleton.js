export default function EventSkeleton() {
  return (
    <div className="skeleton-card" aria-hidden="true">
      <div className="skeleton skeleton-image">
        <span className="skeleton-badge" />
      </div>
      <div className="skeleton-body">
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-meta" />
        <div className="skeleton skeleton-foot" />
      </div>
    </div>
  );
}
