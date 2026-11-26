export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-lg bg-ink-900/8 ${className}`} />;
}

export function CourseCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-2xl border border-ink-900/8 bg-white shadow-card">
      <Skeleton className="h-40 w-full rounded-none" />
      <div className="space-y-3 p-4">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
        <Skeleton className="h-5 w-1/4" />
      </div>
    </div>
  );
}
