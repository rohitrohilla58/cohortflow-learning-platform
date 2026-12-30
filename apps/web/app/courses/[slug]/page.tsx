import { notFound } from 'next/navigation';
import { SiteHeader } from '../../../components/site-header';
import { SiteFooter } from '../../../components/site-footer';

const catalogue = {
  'full-stack-foundations': {
    category: 'Engineering', title: 'Full-Stack Foundations', description: 'Learn how to design, build and ship a modern web application, from responsive interfaces to secure APIs and relational databases.', weeks: 8, level: 'Beginner', next: '15 January 2027', instructor: 'Jordan Lee',
    outcomes: ['Build responsive React interfaces', 'Design and document REST APIs', 'Model relational data with PostgreSQL', 'Test and deploy a complete web application'],
    syllabus: ['Web foundations and JavaScript', 'React components and state', 'TypeScript and accessible UI', 'Node.js and REST API design', 'PostgreSQL and data modelling', 'Authentication and application security', 'Testing, debugging and deployment', 'Final full-stack project'],
  },
  'applied-data-analytics': {
    category: 'Data & AI', title: 'Applied Data Analytics', description: 'Use practical analytical workflows to explore data, answer business questions and communicate findings clearly.', weeks: 6, level: 'Intermediate', next: '22 January 2027', instructor: 'Avery Shah',
    outcomes: ['Prepare and clean datasets', 'Use SQL to answer analytical questions', 'Create useful visualisations', 'Present evidence-based recommendations'],
    syllabus: ['Analytical problem framing', 'Data cleaning and exploration', 'SQL for analysis', 'Visualisation principles', 'Business metrics and interpretation', 'Capstone analysis'],
  },
  'product-thinking': {
    category: 'Product', title: 'Product Thinking & Strategy', description: 'Learn to identify meaningful user problems, prioritise opportunities and turn ideas into focused product plans.', weeks: 5, level: 'All levels', next: '01 February 2027', instructor: 'Morgan Patel',
    outcomes: ['Conduct customer discovery', 'Map user journeys', 'Prioritise product opportunities', 'Communicate a product strategy'],
    syllabus: ['Problem discovery', 'Customer interviews', 'User journey mapping', 'Prioritisation frameworks', 'Product strategy presentation'],
  },
  'python-for-automation': {
    category: 'Engineering', title: 'Python for Automation', description: 'Automate repetitive work using practical Python scripts, APIs and reliable workflow design.', weeks: 4, level: 'Beginner', next: '08 February 2027', instructor: 'Jordan Lee',
    outcomes: ['Write reusable Python scripts', 'Work with files and APIs', 'Handle errors and logs', 'Automate a practical workflow'],
    syllabus: ['Python foundations', 'Files and data formats', 'APIs and HTTP', 'Automation capstone'],
  },
};

export default async function CourseDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const course = catalogue[slug as keyof typeof catalogue];
  if (!course) notFound();

  return <div className="min-h-screen"><SiteHeader /><main className="mx-auto max-w-7xl px-6 py-12 lg:px-10">
    <a href="/courses" className="text-sm font-semibold text-indigo-700">← All programmes</a>
    <div className="mt-7 grid gap-10 lg:grid-cols-[1fr_360px]">
      <div><span className="rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-bold tracking-wide text-indigo-700">{course.category.toUpperCase()}</span><h1 className="mt-5 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">{course.title}</h1><p className="mt-5 max-w-3xl text-lg leading-8 text-slate-600">{course.description}</p>
        <div className="mt-7 flex flex-wrap gap-3 text-sm text-slate-600"><span className="rounded-full bg-white px-4 py-2 ring-1 ring-slate-200">{course.weeks} weeks</span><span className="rounded-full bg-white px-4 py-2 ring-1 ring-slate-200">{course.level}</span><span className="rounded-full bg-white px-4 py-2 ring-1 ring-slate-200">Next cohort: {course.next}</span></div>
        <section className="mt-12"><h2 className="text-2xl font-semibold text-slate-950">What you’ll learn</h2><div className="mt-5 grid gap-3 sm:grid-cols-2">{course.outcomes.map((outcome) => <div key={outcome} className="flex gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700"><span className="text-emerald-600">✓</span>{outcome}</div>)}</div></section>
        <section className="mt-12"><h2 className="text-2xl font-semibold text-slate-950">Programme syllabus</h2><div className="mt-5 divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">{course.syllabus.map((topic, index) => <div key={topic} className="flex items-center gap-4 px-5 py-4"><span className="grid size-8 shrink-0 place-items-center rounded-lg bg-indigo-50 text-xs font-bold text-indigo-700">{String(index + 1).padStart(2, '0')}</span><span className="text-sm font-medium text-slate-700">{topic}</span></div>)}</div></section>
        <section className="mt-12 rounded-3xl bg-indigo-950 p-7 text-white"><h2 className="text-2xl font-semibold">Learn with a cohort, not alone.</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-indigo-200">Join a scheduled group, work through practical assignments and get guidance from instructors and mentors.</p></section>
      </div>
      <aside className="h-fit rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 lg:sticky lg:top-28"><p className="text-xs font-bold tracking-[.18em] text-indigo-600">NEXT AVAILABLE COHORT</p><h2 className="mt-3 text-xl font-semibold text-slate-950">{course.title}</h2><div className="mt-5 grid gap-4 text-sm"><div><p className="text-slate-400">Starts</p><p className="mt-1 font-semibold text-slate-800">{course.next}</p></div><div><p className="text-slate-400">Instructor</p><p className="mt-1 font-semibold text-slate-800">{course.instructor}</p></div><div><p className="text-slate-400">Duration</p><p className="mt-1 font-semibold text-slate-800">{course.weeks} weeks</p></div></div><a href="/register" className="mt-7 flex h-12 items-center justify-center rounded-xl bg-indigo-600 font-semibold text-white hover:bg-indigo-700">Create an account to enrol</a><p className="mt-3 text-center text-xs leading-5 text-slate-400">Cohort dates and availability shown here are demo catalogue data.</p></aside>
    </div>
  </main><SiteFooter /></div>;
}
