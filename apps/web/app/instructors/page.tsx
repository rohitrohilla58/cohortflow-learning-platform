import { SiteHeader } from '../../components/site-header';
import { SiteFooter } from '../../components/site-footer';

const instructors = [
  { name: 'Jordan Lee', role: 'Full-Stack Engineering', bio: 'Helps learners turn frontend and backend fundamentals into complete products.', initials: 'JL', tone: 'bg-indigo-100 text-indigo-700' },
  { name: 'Avery Shah', role: 'Data Analytics', bio: 'Makes analytical thinking practical through real datasets and clear storytelling.', initials: 'AS', tone: 'bg-emerald-100 text-emerald-700' },
  { name: 'Morgan Patel', role: 'Product Strategy', bio: 'Guides teams through customer discovery, prioritisation and product execution.', initials: 'MP', tone: 'bg-amber-100 text-amber-700' },
];

export default function InstructorsPage() {
  return <div className="min-h-screen"><SiteHeader /><main className="mx-auto max-w-7xl px-6 py-16 lg:px-10"><p className="text-xs font-bold tracking-[.2em] text-indigo-600">LEARN FROM PRACTITIONERS</p><h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">Meet your guides.</h1><p className="mt-4 max-w-2xl text-slate-600">Instructors and mentors who make complex ideas practical, approachable and worth building.</p><div className="mt-10 grid gap-5 md:grid-cols-3">{instructors.map((person) => <article key={person.name} className="rounded-3xl border border-slate-200 bg-white p-7"><span className={`grid size-16 place-items-center rounded-2xl text-xl font-bold ${person.tone}`}>{person.initials}</span><h2 className="mt-6 text-xl font-semibold text-slate-950">{person.name}</h2><p className="mt-1 text-sm font-semibold text-indigo-700">{person.role}</p><p className="mt-4 text-sm leading-7 text-slate-600">{person.bio}</p></article>)}</div></main><SiteFooter /></div>;
}
