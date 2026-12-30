'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { API_BASE_URL, apiRequest } from '../lib/api';

type DashboardUser = {
  id: string;
  email: string;
  role: 'STUDENT' | 'INSTRUCTOR' | 'MENTOR' | 'ADMINISTRATOR' | 'SUPER_ADMIN';
  profile?: { fullName: string; avatarUrl?: string | null; headline?: string | null } | null;
};

const menus: Record<DashboardUser['role'], string[]> = {
  STUDENT: ['Overview', 'My courses', 'Live classes', 'Assignments', 'Quizzes', 'Community', 'Notifications', 'Certificates', 'Payments', 'Support', 'Profile'],
  INSTRUCTOR: ['Overview', 'Course builder', 'Cohorts', 'Students', 'Sessions', 'Assignments', 'Submissions', 'Discussions', 'Announcements', 'Analytics'],
  MENTOR: ['Overview', 'Assigned cohorts', 'Project reviews', 'Discussions'],
  ADMINISTRATOR: ['Dashboard', 'Users', 'Instructors', 'Courses', 'Categories', 'Cohorts', 'Enrolments', 'Payments', 'Reports', 'Support', 'Settings', 'Audit logs'],
  SUPER_ADMIN: ['Dashboard', 'Users', 'Instructors', 'Courses', 'Categories', 'Cohorts', 'Enrolments', 'Payments', 'Reports', 'Support', 'Settings', 'Permissions', 'Audit logs'],
};

export function RoleDashboard({ allowedRoles, heading, description }: { allowedRoles: DashboardUser['role'][]; heading: string; description: string }) {
  const router = useRouter();
  const [user, setUser] = useState<DashboardUser | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiRequest<{ user: DashboardUser }>('/api/v1/auth/me')
      .then((result) => {
        const current = result.data?.user;
        if (!current) throw new Error('Your session could not be verified.');
        if (!allowedRoles.includes(current.role)) {
          router.replace(current.role === 'STUDENT' ? '/dashboard' : current.role === 'INSTRUCTOR' ? '/instructor' : current.role === 'MENTOR' ? '/mentor' : '/admin');
          return;
        }
        if (active) setUser(current);
      })
      .catch(() => router.replace('/login'));
    return () => { active = false; };
  }, [allowedRoles, router]);

  async function logout() {
    const csrf = document.cookie.split('; ').find((part) => part.startsWith('cf_csrf='))?.split('=').slice(1).join('=');
    try {
      await apiRequest('/api/v1/auth/logout', { method: 'POST', headers: { 'x-csrf-token': decodeURIComponent(csrf ?? '') } });
      router.replace('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign out.');
    }
  }

  if (!user) return <div className="grid min-h-screen place-items-center text-sm text-slate-500">Loading your learning space…</div>;

  const navigation = menus[user.role];
  const navigationLinks: Record<string, string> = user.role === 'STUDENT'
    ? {
        'My courses': '/dashboard/courses',
        'Live classes': '/dashboard/live-classes',
        Assignments: '/dashboard/assignments',
        Quizzes: '/dashboard/quizzes',
        Community: '/dashboard/community',
        Notifications: '/dashboard/notifications',
        Certificates: '/dashboard/certificates',
        Support: '/dashboard/support',
      }
    : user.role === 'INSTRUCTOR'
      ? {
          'Course builder': '/instructor/courses/new',
          Cohorts: '/instructor/cohorts/new',
          Sessions: '/instructor/sessions/new',
          Assignments: '/instructor/assignments/new',
          Quizzes: '/instructor/quizzes/new',
        }
      : user.role === 'ADMINISTRATOR' || user.role === 'SUPER_ADMIN'
        ? {
            Dashboard: '/admin',
            Analytics: '/admin/analytics',
            Users: '/admin/users',
            Courses: '/admin/courses',
            Reports: '/admin/reports',
            Support: '/admin/support',
            'Audit logs': '/admin/audit-logs',
          }
        : { 'Assigned cohorts': '/mentor', 'Project reviews': '/mentor' };
  return (
    <div className="min-h-screen bg-[#f7f8fc] lg:flex">
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white p-5 lg:flex lg:flex-col">
        <a href="/" className="flex items-center gap-2.5 px-2 py-2"><span className="grid size-9 place-items-center rounded-xl bg-indigo-600 font-bold text-white">C</span><span className="text-lg font-bold text-slate-950">cohort<span className="text-indigo-600">flow</span></span></a>
        <p className="mt-8 px-3 text-[10px] font-bold tracking-[.18em] text-slate-400">WORKSPACE</p>
        <nav className="mt-3 grid gap-1">{navigation.map((item, index) => <a key={item} href={navigationLinks[item] ?? (index === 0 ? '#' : '#')} className={index === 0 ? 'rounded-xl bg-indigo-50 px-3 py-2.5 text-sm font-semibold text-indigo-700' : 'rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900'}>{item}</a>)}</nav>
        <div className="mt-auto rounded-2xl bg-slate-50 p-4"><p className="text-xs font-semibold text-slate-800">Need a hand?</p><p className="mt-1 text-xs leading-5 text-slate-500">Visit the help centre for support.</p><a href="/faq" className="mt-3 inline-flex text-xs font-semibold text-indigo-700">Help centre →</a></div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4 lg:px-8"><div><p className="text-xs font-semibold text-slate-400">{user.role.replaceAll('_', ' ')}</p><p className="mt-1 text-sm font-semibold text-slate-900">{user.profile?.fullName ?? user.email}</p></div><div className="flex items-center gap-3"><span className="hidden text-sm text-slate-500 sm:inline">{user.email}</span><button type="button" onClick={logout} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Sign out</button></div></header>
        <main className="mx-auto max-w-7xl px-5 py-9 lg:px-8">
          <p className="text-xs font-bold tracking-[.18em] text-indigo-600">YOUR COHORTFLOW</p><h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-950">{heading}</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p>
          {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[{label:'Active programmes',value:'—',hint:'Your current learning'},{label:'Upcoming sessions',value:'—',hint:'Scheduled live classes'},{label:'Pending actions',value:'—',hint:'Assignments and reviews'},{label:'Learning progress',value:'—',hint:'Updated as you learn'}].map((item) => <section key={item.label} className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-sm font-medium text-slate-500">{item.label}</p><p className="mt-3 text-3xl font-semibold text-slate-950">{item.value}</p><p className="mt-1 text-xs text-slate-400">{item.hint}</p></section>)}</div>
          <section className="mt-6 rounded-3xl border border-slate-200 bg-white p-8"><div className="flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-xl font-semibold text-slate-950">Your workspace is ready.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">The account is authenticated. Learning modules will appear here as courses, cohorts and assignments are connected to your account.</p></div><a href="/courses" className="rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700">Explore programmes</a></div></section>
        </main>
      </div>
    </div>
  );
}
