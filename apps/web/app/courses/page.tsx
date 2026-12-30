'use client';

import { useMemo, useState } from 'react';
import { SiteHeader } from '../../components/site-header';
import { SiteFooter } from '../../components/site-footer';

const courses = [
  { slug: 'full-stack-foundations', category: 'Engineering', title: 'Full-Stack Foundations', detail: 'Build and ship modern web applications from interface to database.', weeks: 8, level: 'Beginner', next: '15 Jan 2027', tone: 'from-indigo-100 to-violet-100' },
  { slug: 'applied-data-analytics', category: 'Data & AI', title: 'Applied Data Analytics', detail: 'Explore data, build clear dashboards and communicate useful insights.', weeks: 6, level: 'Intermediate', next: '22 Jan 2027', tone: 'from-emerald-100 to-teal-100' },
  { slug: 'product-thinking', category: 'Product', title: 'Product Thinking & Strategy', detail: 'Find meaningful problems and turn ideas into focused product plans.', weeks: 5, level: 'All levels', next: '01 Feb 2027', tone: 'from-amber-100 to-orange-100' },
  { slug: 'python-for-automation', category: 'Engineering', title: 'Python for Automation', detail: 'Automate everyday workflows with clean, maintainable Python.', weeks: 4, level: 'Beginner', next: '08 Feb 2027', tone: 'from-sky-100 to-blue-100' },
];

export default function CoursesPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const filtered = useMemo(() => courses.filter((course) =>
    (category === 'All' || course.category === category)
    && (level === 'All' || course.level === level)
    && (course.title + ' ' + course.detail).toLowerCase().includes(query.toLowerCase())
  ), [query, category, level]);

  return (
    <div className="min-h-screen"><SiteHeader />
      <main className="mx-auto max-w-7xl px-6 py-14 lg:px-10">
        <p className="text-xs font-bold tracking-[.2em] text-indigo-600">EXPLORE COHORTS</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-5"><div><h1 className="text-4xl font-semibold tracking-tight text-slate-950">Find your next challenge.</h1><p className="mt-3 max-w-2xl text-slate-600">Practical programmes, small cohorts and guidance that helps you turn learning into progress.</p></div><span className="rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">{filtered.length} programmes</span></div>
        <div className="mt-9 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-[1fr_200px_180px]">
          <label className="grid gap-1 text-xs font-semibold text-slate-500">SEARCH PROGRAMMES<input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Try web development, analytics…" className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-800 outline-none focus:border-indigo-400" /></label>
          <label className="grid gap-1 text-xs font-semibold text-slate-500">CATEGORY<select value={category} onChange={(e) => setCategory(e.target.value)} className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800"><option>All</option><option>Engineering</option><option>Data & AI</option><option>Product</option></select></label>
          <label className="grid gap-1 text-xs font-semibold text-slate-500">LEVEL<select value={level} onChange={(e) => setLevel(e.target.value)} className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800"><option>All</option><option>Beginner</option><option>Intermediate</option><option>All levels</option></select></label>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((course) => <article key={course.slug} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
            <div className={`flex h-40 items-end bg-gradient-to-br ${course.tone} p-5`}><span className="rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-bold tracking-[.16em] text-slate-700">{course.category.toUpperCase()}</span></div>
            <div className="p-6"><h2 className="text-xl font-semibold text-slate-950">{course.title}</h2><p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">{course.detail}</p><div className="mt-5 flex flex-wrap gap-2 text-xs text-slate-500"><span className="rounded-full bg-slate-100 px-3 py-1.5">{course.weeks} weeks</span><span className="rounded-full bg-slate-100 px-3 py-1.5">{course.level}</span><span className="rounded-full bg-slate-100 px-3 py-1.5">Next cohort {course.next}</span></div><a href={'/courses/' + course.slug} className="mt-6 inline-flex font-semibold text-indigo-700 hover:text-indigo-900">View programme <span className="ml-2">→</span></a></div>
          </article>)}
        </div>
        {filtered.length === 0 && <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center"><h2 className="font-semibold text-slate-900">No programmes found</h2><p className="mt-2 text-sm text-slate-500">Try another search or clear the filters.</p></div>}
      </main><SiteFooter />
    </div>
  );
}
