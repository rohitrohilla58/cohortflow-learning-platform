import { SiteHeader } from '../../components/site-header';
import { SiteFooter } from '../../components/site-footer';

const questions = [
  ['What is a cohort?', 'A cohort is a scheduled group of learners taking the same course together, with its own dates, instructor, capacity and learning activities.'],
  ['How is CohortFlow different from a video course library?', 'CohortFlow is designed around guided learning: live sessions, practical assignments, peer discussions, instructor feedback and progress tracking.'],
  ['Can I join a course at any time?', 'You enrol in an available cohort. Each cohort has its own enrolment deadline, start date and seat capacity.'],
  ['How do live classes work?', 'Instructors schedule sessions and provide a meeting link. CohortFlow organises the schedule and access; the video meeting is hosted by an external provider.'],
  ['How do I receive a certificate?', 'A certificate is issued when the course’s configured completion requirements are met. Each certificate has a public verification page.'],
  ['Are payments processed on this demo?', 'No real money is collected in this portfolio build. Any payment flow is clearly marked as simulated.'],
];

export default function FAQPage() {
  return <div className="min-h-screen"><SiteHeader /><main className="mx-auto max-w-4xl px-6 py-16"><p className="text-xs font-bold tracking-[.2em] text-indigo-600">HELP CENTRE</p><h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-950">Frequently asked questions.</h1><div className="mt-10 divide-y divide-slate-200 rounded-3xl border border-slate-200 bg-white px-6">{questions.map(([question, answer]) => <details key={question} className="group py-5"><summary className="flex cursor-pointer list-none items-center justify-between gap-5 font-semibold text-slate-900">{question}<span className="text-xl text-indigo-600 transition group-open:rotate-45">+</span></summary><p className="mt-3 max-w-3xl text-sm leading-7 text-slate-600">{answer}</p></details>)}</div></main><SiteFooter /></div>;
}
