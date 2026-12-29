export default function Loading() {
  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 md:px-6">
      <div className="shazz-mobile-loading-logo min-h-[55vh] w-full">
        <img src="/shazz-logo.jpg" alt="SHAZZ Fashion loading" />
      </div>
      <div className="shazz-desktop-loading-content grid gap-8 md:grid-cols-2">
        <div className="aspect-[4/5] w-full animate-pulse bg-neutral-100" />
        <div className="space-y-5 pt-2">
          <div className="h-4 w-28 animate-pulse bg-neutral-100" />
          <div className="h-8 w-3/4 animate-pulse bg-neutral-100" />
          <div className="h-5 w-1/3 animate-pulse bg-neutral-100" />
          <div className="h-20 w-full animate-pulse bg-neutral-100" />
          <div className="h-10 w-2/3 animate-pulse bg-neutral-100" />
          <div className="h-12 w-full animate-pulse bg-neutral-100" />
        </div>
      </div>
    </main>
  )
}
