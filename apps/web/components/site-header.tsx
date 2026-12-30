export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 lg:px-8">
        <a href="/" className="flex items-center gap-2.5" aria-label="CohortFlow home">
          <span className="grid size-9 place-items-center rounded-xl bg-indigo-600 text-lg font-bold text-white">C</span>
          <span className="text-lg font-bold tracking-tight text-slate-950">cohort<span className="text-indigo-600">flow</span></span>
        </a>
        <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex" aria-label="Main navigation">
          <a href="/courses" className="transition hover:text-indigo-700">Courses</a>
          <a href="/instructors" className="transition hover:text-indigo-700">Instructors</a>
          <a href="/about" className="transition hover:text-indigo-700">About</a>
          <a href="/faq" className="transition hover:text-indigo-700">FAQ</a>
        </nav>
        <div className="flex items-center gap-2">
          <a href="/login" className="rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50">Log in</a>
          <a href="/register" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-200 hover:bg-indigo-700">Get started</a>
        </div>
      </div>
    </header>
  );
}
