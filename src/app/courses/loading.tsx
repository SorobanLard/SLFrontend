import { CourseGridSkeleton } from '@/components/skeletons';

export default function CoursesLoading() {
  return (
    <div className="min-h-screen bg-ink-50">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div aria-hidden="true" className="mb-6 space-y-3 animate-pulse">
          <div className="h-8 w-48 rounded bg-ink-100" />
          <div className="h-5 max-w-md rounded bg-ink-100" />
          <div className="h-12 max-w-lg rounded-xl bg-ink-100" />
        </div>
        <div className="flex items-start gap-6">
          <div aria-hidden="true" className="hidden h-80 w-56 shrink-0 rounded-xl bg-ink-100 lg:block" />
          <div className="min-w-0 flex-1">
            <div aria-hidden="true" className="mb-4 h-10 w-40 rounded bg-ink-100" />
            <CourseGridSkeleton count={8} columns="grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" />
          </div>
        </div>
      </div>
    </div>
  );
}
