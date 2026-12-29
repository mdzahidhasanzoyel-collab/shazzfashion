export default function Loading() {
  return (
    <main className="flex min-h-[65vh] w-full items-center justify-center px-4">
      <div className="shazz-mobile-loading-logo min-h-[55vh] w-full">
        <img src="/shazz-logo.jpg" alt="SHAZZ Fashion loading" />
      </div>
      <div className="shazz-desktop-loading-content h-10 w-10 animate-spin rounded-full border-2 border-[#873B5A]/20 border-t-[#873B5A]" aria-label="Loading" />
    </main>
  )
}
