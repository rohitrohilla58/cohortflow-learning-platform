const highlights = [
  { title: 'Learn with a cohort', detail: 'Follow a structured programme alongside a focused group of peers.', icon: '◎' },
  { title: 'Build real projects', detail: 'Turn lessons into practical assignments and portfolio-ready work.', icon: '↗' },
  { title: 'Get guided feedback', detail: 'Learn with instructors, mentors and a supportive community.', icon: '✳' },
];

const programmes = [
  { category: 'ENGINEERING', title: 'Full-Stack Web Development', detail: 'Build and ship modern web applications.', length: '8 weeks', level: 'Beginner friendly', color: 'from-indigo-100 to-violet-100' },
  { category: 'DATA & AI', title: 'Applied Data Analytics', detail: 'Turn real datasets into useful decisions.', length: '6 weeks', level: 'Intermediate', color: 'from-emerald-100 to-teal-100' },
  { category: 'PRODUCT', title: 'Product Thinking & Strategy', detail: 'Discover problems and design better products.', length: '5 weeks', level: 'All levels', color: 'from-amber-100 to-orange-100' },
];

export default function HomePage() {
  return (
    <main className="min-h-screen overflow-hidden">
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-6 lg:px-10">
        <a href="/" className="flex items-center gap-3" aria-label="CohortFlow home">
          <span className="grid size-10 place-items-center rounded-xl bg-indigo-600 text-lg font-bold text-white">C</span>
          <span className="text-xl font-bold tracking-tight">cohort<span className="text-indigo-600">flow</span></span>
        </a>
        <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex" aria-label="Main navigation">
          <a href="#programmes" className="hover:text-indigo-700">Explore programmes</a>
          <a href="#how-it-works" className="hover:text-indigo-700">How it works</a>
          <a href="#community" className="hover:text-indigo-700">Community</a>
        </nav>
        <div className="flex items-center gap-3">
          <a href="/login" className="hidden rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-white sm:inline-flex">Log in</a>
          <a href="/register" className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700">Get started <span aria-hidden="true">↗</span></a>
        </div>
      </header>
      <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 pb-24 pt-14 lg:grid-cols-[1.05fr_.95fr] lg:px-10 lg:pb-32 lg:pt-20">
        <div className="relative z-10">
          <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white px-4 py-2 text-xs font-semibold tracking-wide text-indigo-700 shadow-sm"><span className="size-2 rounded-full bg-emerald-500" /> LEARNING THAT MOVES YOU FORWARD</div>
          <h1 className="max-w-3xl text-5xl font-semibold leading-[1.08] tracking-[-0.055em] text-slate-950 sm:text-6xl lg:text-7xl">Grow faster, <span className="text-indigo-600">together.</span></h1>
          <p className="mt-7 max-w-xl text-lg leading-8 text-slate-600">Join a focused learning cohort, build practical skills with expert guidance, and turn what you learn into work you can show.</p>
          <div className="mt-9 flex flex-wrap gap-3"><a href="#programmes" className="rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-indigo-200 hover:bg-indigo-700">Explore programmes <span aria-hidden="true">→</span></a><a href="#how-it-works" className="rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 hover:border-slate-300">See how it works</a></div>
          <div className="mt-12 flex items-center gap-4 border-t border-slate-200 pt-7"><div className="flex -space-x-2" aria-hidden="true">{['bg-indigo-300','bg-emerald-300','bg-amber-300','bg-violet-300'].map((color) => <span key={color} className={`size-9 rounded-full border-2 border-[#f7f8fc] ${color}`} />)}</div><p className="text-sm text-slate-600"><strong className="text-slate-900">Learn alongside others.</strong><br />Small cohorts. Shared momentum.</p></div>
        </div>
        <div className="relative mx-auto w-full max-w-xl">
          <div className="absolute -right-10 -top-12 size-64 rounded-full bg-violet-200/50 blur-3xl" /><div className="absolute -bottom-10 -left-10 size-64 rounded-full bg-indigo-200/60 blur-3xl" />
          <div className="relative rounded-[2rem] border border-white bg-white p-4 shadow-2xl shadow-indigo-950/10">
            <div className="rounded-[1.5rem] bg-slate-950 p-6 text-white">
              <div className="flex items-center justify-between"><span className="text-xs font-semibold tracking-[.18em] text-indigo-200">YOUR LEARNING SPACE</span><span className="rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-medium text-emerald-300">In progress</span></div>
              <div className="mt-8"><p className="text-sm text-slate-400">Good morning, Alex</p><h2 className="mt-1 text-2xl font-semibold">Keep your momentum.</h2></div>
              <div className="mt-7 rounded-2xl bg-white/10 p-5 ring-1 ring-white/10"><div className="flex items-start justify-between gap-4"><div><p className="text-xs text-indigo-200">CURRENT COHORT</p><h3 className="mt-2 text-lg font-semibold">Full-Stack Foundations</h3><p className="mt-1 text-sm text-slate-400">Week 04 · Building APIs</p></div><span className="rounded-xl bg-indigo-400/20 p-3 text-xl">⌘</span></div><div className="mt-6 flex justify-between text-xs text-slate-300"><span>Course progress</span><strong>68%</strong></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full w-[68%] rounded-full bg-indigo-400" /></div></div>
              <div className="mt-4 grid grid-cols-2 gap-3"><div className="rounded-2xl bg-white/10 p-4"><p className="text-xs text-slate-400">NEXT LIVE CLASS</p><p className="mt-2 font-semibold">API design clinic</p><p className="mt-1 text-xs text-indigo-200">Today · 5:30 PM</p></div><div className="rounded-2xl bg-white/10 p-4"><p className="text-xs text-slate-400">UP NEXT</p><p className="mt-2 font-semibold">Project milestone</p><p className="mt-1 text-xs text-amber-200">Due in 2 days</p></div></div>
            </div>
            <div className="flex items-center justify-between px-3 pb-1 pt-5 text-sm"><span className="font-semibold text-slate-800">Your next step is always clear.</span><span className="text-indigo-600">✦</span></div>
          </div>
        </div>
      </section>
      <section id="how-it-works" className="border-y border-slate-200/80 bg-white py-20"><div className="mx-auto max-w-7xl px-6 lg:px-10"><div className="max-w-2xl"><p className="text-xs font-bold tracking-[.2em] text-indigo-600">A BETTER WAY TO LEARN</p><h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Not another course library.</h2><p className="mt-4 text-slate-600">A shared journey built around practice, people and progress.</p></div><div className="mt-12 grid gap-5 md:grid-cols-3">{highlights.map((item, index) => <article key={item.title} className="rounded-3xl border border-slate-200 bg-[#fbfcff] p-7"><span className="grid size-12 place-items-center rounded-2xl bg-indigo-50 text-2xl text-indigo-700">{item.icon}</span><p className="mt-7 text-xs font-bold text-slate-400">0{index + 1}</p><h3 className="mt-2 text-xl font-semibold text-slate-900">{item.title}</h3><p className="mt-3 leading-7 text-slate-600">{item.detail}</p></article>)}</div></div></section>
      <section id="programmes" className="mx-auto max-w-7xl px-6 py-20 lg:px-10"><div className="flex flex-wrap items-end justify-between gap-5"><div><p className="text-xs font-bold tracking-[.2em] text-indigo-600">FIND YOUR NEXT CHALLENGE</p><h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Programmes built for progress.</h2></div><a href="/courses" className="text-sm font-semibold text-indigo-700 hover:text-indigo-900">Browse all programmes →</a></div><div className="mt-10 grid gap-5 md:grid-cols-3">{programmes.map((course) => <article key={course.title} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"><div className={`flex h-44 items-end bg-gradient-to-br ${course.color} p-6`}><span className="rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-bold tracking-[.18em] text-slate-700">{course.category}</span></div><div className="p-6"><h3 className="text-xl font-semibold text-slate-900">{course.title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{course.detail}</p><div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-500"><span>{course.length}</span><span>{course.level}</span></div></div></article>)}</div></section>
      <section id="community" className="bg-indigo-950 py-16 text-white"><div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-6 md:flex-row md:items-center lg:px-10"><div><p className="text-xs font-bold tracking-[.2em] text-indigo-300">YOUR PEOPLE ARE HERE</p><h2 className="mt-3 text-3xl font-semibold tracking-tight">Learn together. Build together. Grow together.</h2><p className="mt-3 max-w-xl text-indigo-200">A little structure, a lot of support, and real progress you can be proud of.</p></div><a href="/register" className="shrink-0 rounded-xl bg-white px-6 py-3.5 text-sm font-semibold text-indigo-950 hover:bg-indigo-50">Join a cohort <span aria-hidden="true">→</span></a></div></section>
      <footer className="bg-white px-6 py-8 text-center text-sm text-slate-500">© {new Date().getFullYear()} CohortFlow. Built for learning in motion.</footer>
    </main>
  );
}
