import { CourseGridSkeleton } from '@/components/skeletons';

export default function EnrolledCoursesLoading() {
  return (
    <div className="space-y-5">
      <div className="h-8 w-44 animate-pulse rounded bg-ink-100" />
      <div className="h-10 max-w-xs animate-pulse rounded-xl bg-ink-100" />
      <CourseGridSkeleton />
    </div>
  );
}
