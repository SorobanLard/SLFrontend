import { CourseDetailSkeleton } from '@/components/skeletons';

export default function CourseLoading() {
  return (
    <div className="min-h-screen bg-ink-50 px-5 py-16">
      <CourseDetailSkeleton />
    </div>
  );
}
