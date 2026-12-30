export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-[1.5fr_1fr_1fr_1fr] lg:px-10">
        <div><a href="/" className="text-xl font-bold tracking-tight">cohort<span className="text-indigo-600">flow</span></a><p className="mt-3 max-w-xs text-sm leading-6 text-slate-500">Learn together. Build together. Grow together. Practical learning with people who keep you moving.</p></div>
        <div><h3 className="text-sm font-semibold text-slate-900">Explore</h3><div className="mt-4 grid gap-3 text-sm text-slate-500"><a href="/courses">Courses</a><a href="/instructors">Instructors</a><a href="/about">About us</a></div></div>
        <div><h3 className="text-sm font-semibold text-slate-900">Help</h3><div className="mt-4 grid gap-3 text-sm text-slate-500"><a href="/contact">Contact</a><a href="/faq">FAQs</a></div></div>
        <div><h3 className="text-sm font-semibold text-slate-900">Legal</h3><div className="mt-4 grid gap-3 text-sm text-slate-500"><a href="/privacy">Privacy</a><a href="/terms">Terms</a></div></div>
      </div>
      <div className="border-t border-slate-100 py-5 text-center text-xs text-slate-400">© {new Date().getFullYear()} CohortFlow. All rights reserved.</div>
    </footer>
  );
}
