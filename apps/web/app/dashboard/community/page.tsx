'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { apiRequest } from '../../../lib/api';

type Cohort = { id: string; name: string; course: { title: string } };
type Comment = { id: string; body: string; isAccepted: boolean; author: { profile?: { fullName?: string } | null } };
type Post = { id: string; title: string; body: string; createdAt: string; author: { profile?: { fullName?: string } | null }; comments: Comment[]; reactions: { id: string }[]; follows: { id: string }[]; _count: { reactions: number; comments: number; follows: number } };

export default function CommunityPage() {
  const [cohorts, setCohorts] = useState<Cohort[]>([]);
  const [cohortId, setCohortId] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [replies, setReplies] = useState<Record<string, string>>({});
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  function csrf() {
    return decodeURIComponent(document.cookie.split('; ').find((part) => part.startsWith('cf_csrf='))?.split('=').slice(1).join('=') ?? '');
  }
  const loadPosts = useCallback(async (id: string) => {
    const result = await apiRequest<{ posts: Post[] }>('/api/v1/community/cohorts/' + id);
    setPosts(result.data?.posts ?? []);
  }, []);

  useEffect(() => {
    apiRequest<{ enrolments: { cohort: Cohort }[] }>('/api/v1/cohorts/mine/list')
      .then((result) => {
        const items = result.data?.enrolments.map((item) => item.cohort) ?? [];
        setCohorts(items);
        if (items[0]) setCohortId(items[0].id);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load cohorts.'));
  }, []);
  useEffect(() => {
    if (cohortId) loadPosts(cohortId).catch((err) => setError(err instanceof Error ? err.message : 'Unable to load discussions.'));
  }, [cohortId, loadPosts]);

  async function createPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await apiRequest('/api/v1/community/cohorts/' + cohortId, { method: 'POST', headers: { 'x-csrf-token': csrf() }, body: JSON.stringify({ title, body, category: 'GENERAL' }) });
      setTitle(''); setBody(''); setMessage('Discussion posted.');
      await loadPosts(cohortId);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to post discussion.'); }
  }
  async function comment(postId: string) {
    try {
      await apiRequest('/api/v1/community/' + postId + '/comments', { method: 'POST', headers: { 'x-csrf-token': csrf() }, body: JSON.stringify({ body: replies[postId] ?? '' }) });
      setReplies((current) => ({ ...current, [postId]: '' }));
      await loadPosts(cohortId);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to reply.'); }
  }
  async function toggle(postId: string, action: 'react' | 'follow') {
    try {
      await apiRequest('/api/v1/community/' + postId + '/' + action, { method: 'POST', headers: { 'x-csrf-token': csrf() }, body: '{}' });
      await loadPosts(cohortId);
    } catch (err) { setError(err instanceof Error ? err.message : 'Unable to update discussion.'); }
  }

  return <main className="min-h-screen bg-[#f7f8fc] px-5 py-10"><div className="mx-auto max-w-5xl"><a href="/dashboard" className="text-sm font-semibold text-indigo-700">← Overview</a><div className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-semibold text-slate-950">Cohort community</h1><p className="mt-2 text-sm text-slate-600">Ask questions, share progress and learn with peers.</p></div><select value={cohortId} onChange={(e) => setCohortId(e.target.value)} className="h-11 rounded-xl border border-slate-200 bg-white px-3 text-sm">{cohorts.map((cohort) => <option key={cohort.id} value={cohort.id}>{cohort.course.title} — {cohort.name}</option>)}</select></div>{error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}{message && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{message}</p>}
    {cohortId && <form onSubmit={createPost} className="mt-7 rounded-3xl border border-slate-200 bg-white p-6"><h2 className="font-semibold text-slate-900">Start a discussion</h2><input required minLength={3} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Discussion title" className="mt-4 h-11 w-full rounded-xl border border-slate-200 px-3 text-sm" /><textarea required minLength={5} rows={3} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What would you like to share?" className="mt-3 w-full rounded-xl border border-slate-200 p-3 text-sm" /><button type="submit" className="mt-3 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white">Post discussion</button></form>}
    <div className="mt-7 grid gap-4">{posts.map((post) => <article key={post.id} className="rounded-3xl border border-slate-200 bg-white p-6"><p className="text-xs font-semibold text-indigo-600">{post.author.profile?.fullName ?? 'Cohort member'} · {new Date(post.createdAt).toLocaleString()}</p><h2 className="mt-3 text-lg font-semibold text-slate-950">{post.title}</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-slate-600">{post.body}</p><div className="mt-4 flex flex-wrap gap-4 border-t border-slate-100 pt-4 text-xs"><button type="button" onClick={() => toggle(post.id, 'react')} className="font-semibold text-indigo-700">{post.reactions.length ? '♥ Liked' : '♡ Like'} · {post._count.reactions}</button><button type="button" onClick={() => toggle(post.id, 'follow')} className="font-semibold text-indigo-700">{post.follows.length ? 'Following' : 'Follow'} · {post._count.follows}</button><span className="text-slate-400">{post._count.comments} replies</span></div><div className="mt-4 grid gap-3">{post.comments.map((item) => <div key={item.id} className="rounded-xl bg-slate-50 p-3"><p className="text-xs font-semibold text-slate-800">{item.author.profile?.fullName ?? 'Member'} {item.isAccepted ? '· Accepted answer' : ''}</p><p className="mt-1 text-sm text-slate-600">{item.body}</p></div>)}</div><div className="mt-4 flex gap-2"><input value={replies[post.id] ?? ''} onChange={(e) => setReplies((current) => ({ ...current, [post.id]: e.target.value }))} placeholder="Write a reply…" className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 text-sm" /><button type="button" onClick={() => comment(post.id)} disabled={!(replies[post.id] ?? '').trim()} className="rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white disabled:opacity-40">Reply</button></div></article>)}</div>
    {!cohorts.length && <div className="mt-8 rounded-3xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">Join a cohort to access its private community.</div>}
  </div></main>;
}
