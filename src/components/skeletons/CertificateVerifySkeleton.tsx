export function CertificateVerifySkeleton() {
  return (
    <div
      className="card overflow-hidden"
      role="status"
      aria-live="polite"
      aria-busy="true"
      aria-label="Verifying certificate"
    >
      <span className="sr-only">Verifying certificate…</span>

      {/* Gold header placeholder */}
      <div className="bg-gradient-to-r from-saffron-500 to-saffron-600 p-6 text-center text-white">
        <div className="w-10 h-10 mx-auto mb-2 rounded-full bg-white/30 animate-pulse" />
        <div className="h-3 w-40 mx-auto rounded bg-white/30 animate-pulse" />
      </div>

      {/* Valid badge placeholder */}
      <div className="flex justify-center -mt-3 mb-4">
        <div className="h-6 w-56 rounded-full bg-sorobanlard-lilac animate-pulse" />
      </div>

      <div className="px-8 pb-8">
        {/* Student */}
        <div className="text-center mb-6">
          <div className="h-3 w-24 mx-auto rounded bg-sorobanlard-lilac animate-pulse mb-2" />
          <div className="h-6 w-48 mx-auto rounded bg-sorobanlard-lilac animate-pulse mb-2" />
          <div className="h-3 w-64 mx-auto rounded bg-sorobanlard-lilac animate-pulse" />
        </div>

        {/* Course */}
        <div className="text-center mb-6">
          <div className="h-3 w-32 mx-auto rounded bg-sorobanlard-lilac animate-pulse mb-2" />
          <div className="h-7 w-3/4 mx-auto rounded bg-sorobanlard-lilac animate-pulse mb-2" />
          <div className="h-4 w-1/2 mx-auto rounded bg-sorobanlard-lilac animate-pulse" />
        </div>

        {/* Metadata rows */}
        <div className="bg-ink-50 rounded-xl p-4 space-y-2 mb-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="flex justify-between">
              <div className="h-3 w-24 rounded bg-sorobanlard-lilac animate-pulse" />
              <div className="h-3 w-32 rounded bg-sorobanlard-lilac animate-pulse" />
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="text-center">
          <div className="h-3 w-full rounded bg-sorobanlard-lilac animate-pulse mb-2" />
          <div className="h-3 w-28 mx-auto rounded bg-sorobanlard-lilac animate-pulse" />
        </div>
      </div>
    </div>
  );
}
