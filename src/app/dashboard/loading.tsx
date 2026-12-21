import { ContinueLearningSkeletonList, CourseGridSkeleton, QuickStatsSkeleton } from '@/components/skeletons';

// The dashboard layout already provides the sidebar and top bar.
export default function DashboardLoading() {
  return (
    <div className="grid grid-cols-12 gap-6" aria-busy="true" aria-label="Loading dashboard" role="region">
      <div className="col-span-12 min-w-0 space-y-6 lg:col-span-8">
        <div className="h-14 max-w-xs animate-pulse rounded-xl bg-ink-100" />
        <div className="h-6 w-44 rounded bg-ink-100" />
        <ContinueLearningSkeletonList />
        <div className="h-6 w-48 rounded bg-ink-100" />
        <CourseGridSkeleton count={3} />
      </div>
      <div className="col-span-12 min-w-0 lg:col-span-4">
        <QuickStatsSkeleton />
      </div>
    </div>
  );
}
