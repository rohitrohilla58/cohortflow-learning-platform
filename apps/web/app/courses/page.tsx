'use client';

import { useEffect, useMemo, useState } from 'react';
import { SiteHeader } from '../../components/site-header';
import { SiteFooter } from '../../components/site-footer';
import { apiRequest } from '../../lib/api';

type Course = {
  id: string; slug: string; title: string; shortDescription: string; difficulty: string; estimatedWeeks: number;
  pricePaise: number; currency: string; category?: { name: string; slug: string } | null;
  cohorts: { id: string; startsAt: string; capacity: number; _count: { enrolments: number } }[];
  instructor?: { profile?: { fullName?: string | null } | null } | null;
};

export default function CoursesPage() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [level, setLevel] = useState('All');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState<Course[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const params = new URLSearchParams({ page: String(page), pageSize: '12' });
    if (query.trim()) params.set('q', query.trim());
    if (category !== 'All') params.set('category', category);
    if (level !== 'All') params.set('difficulty', level.toUpperCase());
    setLoading(true);
    apiRequest<{ items: Course[]; pagination: { totalPages: number } }>('/api/v1/courses?' + params.toString())
      .then((result) => {
        setItems(result.data?.items ?? []);
        setTotalPages(result.data?.pagination.totalPages ?? 1);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load programmes.'))
      .finally(() => setLoading(false));
  }, [query, category, level, page]);

  const categories = useMemo(() => ['All', ...Array.from(new Set(items.map((item) => item.category?.slug).filter((value): value is string => Boolean(value))))], [items]);
  const sorted = useMemo(() => [...items].sort((a, b) => sort === 'title' ? a.title.localeCompare(b.title) : 0), [items, sort]);

  return <div className="min-h-screen"><SiteHeader /><main className="mx-auto max-w-7xl px-6 py-14 lg:px-10"><p className="text-xs font-bold tracking-[.2em] text-indigo-600">EXPLORE COHORTS</p><div className="mt-3 flex flex-wrap items-end justify-between gap-5"><div><h1 className="text-4xl font-semibold tracking-tight text-slate-950">Find your next challenge.</h1><p className="mt-3 max-w-2xl text-slate-600">Practical programmes, small cohorts and guidance that helps you turn learning into progress.</p></div><span className="rounded-full bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700">{items.length} programmes</span></div>
  <div className="mt-9 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:grid-cols-[1fr_200px_180px_160px]"><label className="grid gap-1 text-xs font-semibold text-slate-500">SEARCH PROGRAMMES<input value={query} onChange={(e) => { setPage(1); setQuery(e.target.value); }} placeholder="Try web development, analytics…" className="h-11 rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-800" /></label><label className="grid gap-1 text-xs font-semibold text-slate-500">CATEGORY<select value={category} onChange={(e) => { setPage(1); setCategory(e.target.value); }} className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800">{categories.map((item) => <option key={item} value={item}>{item === 'All' ? 'All categories' : item}</option>)}</select></label><label className="grid gap-1 text-xs font-semibold text-slate-500">LEVEL<select value={level} onChange={(e) => { setPage(1); setLevel(e.target.value); }} className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800"><option>All</option><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label><label className="grid gap-1 text-xs font-semibold text-slate-500">SORT BY<select value={sort} onChange={(e) => setSort(e.target.value)} className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800"><option value="newest">Newest</option><option value="title">Title A–Z</option></select></label></div>
  {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}{loading && <p className="mt-8 text-sm text-slate-500">Loading programmes…</p>}
  {!loading && <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{sorted.map((course) => <article key={course.id} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"><div className="flex h-40 items-end bg-gradient-to-br from-indigo-100 to-violet-100 p-5"><span className="rounded-full bg-white/80 px-3 py-1.5 text-[10px] font-bold tracking-[.16em] text-slate-700">{course.category?.name ?? 'Learning programme'}</span></div><div className="p-6"><h2 className="text-xl font-semibold text-slate-950">{course.title}</h2><p className="mt-2 min-h-12 text-sm leading-6 text-slate-600">{course.shortDescription}</p><p className="mt-3 text-xs text-slate-500">Instructor: {course.instructor?.profile?.fullName ?? 'CohortFlow instructor'}</p><div className="mt-5 flex flex-wrap gap-2 text-xs text-slate-500"><span className="rounded-full bg-slate-100 px-3 py-1.5">{course.estimatedWeeks} weeks</span><span className="rounded-full bg-slate-100 px-3 py-1.5">{course.difficulty}</span><span className="rounded-full bg-slate-100 px-3 py-1.5">{course.cohorts.length} open cohorts</span></div><a href={'/courses/' + course.slug} className="mt-6 inline-flex font-semibold text-indigo-700 hover:text-indigo-900">View programme →</a></div></article>)}</div>}
  {!loading && items.length === 0 && !error && <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-12 text-center"><h2 className="font-semibold text-slate-900">No programmes found</h2><p className="mt-2 text-sm text-slate-500">Try another search or clear the filters.</p></div>}
  <div className="mt-8 flex items-center justify-center gap-3"><button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40">Previous</button><span className="text-xs text-slate-500">Page {page} of {totalPages}</span><button type="button" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)} className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-40">Next</button></div>
</main><SiteFooter /></div>;
}
