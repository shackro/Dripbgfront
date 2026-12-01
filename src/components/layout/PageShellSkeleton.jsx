import Skeleton from '@/components/ui/Skeleton';

export function NavbarSkeleton() {
  return (
    <header
      aria-hidden="true"
      className="fixed inset-x-0 top-0 z-50 h-16 border-b border-stone-300/70 bg-[#f6f2e8]/95 px-4 backdrop-blur-xl dark:border-gray-700/50 dark:bg-[#09090b]/95"
    >
      <div className="mx-auto flex h-full max-w-7xl items-center justify-between">
        <Skeleton className="h-10 w-16 rounded-full" />
        <div className="flex items-center gap-2 sm:gap-3">
          <Skeleton className="h-8 w-14 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
          <Skeleton className="h-9 w-9 rounded-full" />
        </div>
      </div>
    </header>
  );
}

export function FooterSkeleton() {
  return (
    <footer
      aria-hidden="true"
      className="relative overflow-hidden border-t border-gray-200 bg-gradient-to-b from-white to-gray-50 px-4 pb-8 pt-16 text-gray-700 dark:border-gray-800 dark:from-dark-card dark:to-dark"
    >
      <div className="mx-auto max-w-7xl">
        <div className="mb-12 grid grid-cols-1 gap-10 md:grid-cols-2 md:gap-12">
          <div className="space-y-4">
            <Skeleton className="h-9 w-48 max-w-full" />
            <Skeleton className="h-4 w-full max-w-md" />
            <Skeleton className="h-4 w-4/5 max-w-sm" />
            <div className="space-y-3 pt-2">
              <Skeleton className="h-4 w-44 max-w-full" />
              <Skeleton className="h-4 w-36 max-w-full" />
            </div>
          </div>
          <div className="space-y-4 md:ml-auto md:w-full md:max-w-md">
            <Skeleton className="h-6 w-40 max-w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>
        <Skeleton className="mb-8 h-px w-full" />
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <div className="flex gap-3">
            {[1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-11 w-11 rounded-full" />
            ))}
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <Skeleton className="h-10 w-32 rounded-full" />
            <Skeleton className="h-10 w-36 rounded-full" />
          </div>
          <Skeleton className="h-4 w-52 max-w-full" />
        </div>
      </div>
    </footer>
  );
}

export function HomePageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading homepage"
      aria-busy="true"
      className="min-h-screen overflow-hidden bg-neutral-950 px-4 pb-16 pt-20 text-neutral-50 sm:px-6"
    >
      <span className="sr-only">Loading homepage content</span>
      <section className="mx-auto flex min-h-[min(78vh,700px)] max-w-7xl flex-col items-center justify-center gap-8 py-12">
        <Skeleton className="h-5 w-36 rounded-full" />
        <div className="w-full max-w-3xl space-y-4">
          <Skeleton className="mx-auto h-12 w-4/5 max-w-2xl sm:h-16" />
          <Skeleton className="mx-auto h-12 w-3/5 max-w-xl sm:h-16" />
        </div>
        <Skeleton className="h-5 w-full max-w-xl" />
        <Skeleton className="h-12 w-40 rounded-full" />
        <div className="mt-auto grid w-full max-w-5xl grid-cols-1 gap-4 pt-8 md:grid-cols-2 md:gap-6">
          {[1, 2].map((item) => (
            <div key={item} className="space-y-4 rounded-2xl border border-neutral-800 p-5">
              <div className="flex justify-between gap-4">
                <Skeleton className="h-6 w-32 rounded-full" />
                <Skeleton className="h-5 w-20" />
              </div>
              <Skeleton className="h-6 w-4/5" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-10 w-36 rounded-xl" />
            </div>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-7xl space-y-6 py-10">
        <Skeleton className="h-8 w-56 max-w-full" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((item) => (
            <div key={item} className="space-y-3 rounded-2xl border border-neutral-800 p-4">
              <Skeleton className="aspect-[4/3] w-full rounded-xl" />
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-4 w-full" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
