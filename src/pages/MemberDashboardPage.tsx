import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Edit3,
  ExternalLink,
  FilePlus2,
  FileText,
  FolderLock,
  Save,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDate } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { PageWrapper } from '../components/layout/PageWrapper';
import { ArticleStatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import { ArticleComposer } from '../components/articles/ArticleComposer';
import type { Article } from '../types/database';

export const MemberDashboardPage: React.FC = () => {
  const { user, profile, isAdmin, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<'submissions' | 'compose' | 'profile'>('submissions');
  const [myArticles, setMyArticles] = useState<Article[]>([]);
  const [editingArticle, setEditingArticle] = useState<Article | null>(null);
  const [loadingArticles, setLoadingArticles] = useState(true);

  // Profile editor state
  const [bioInput, setBioInput] = useState(profile?.bio ?? '');
  const [savingBio, setSavingBio] = useState(false);
  const [bioSaved, setBioSaved] = useState(false);

  useEffect(() => {
    setBioInput(profile?.bio ?? '');
  }, [profile?.bio]);

  const loadMyArticles = useCallback(async () => {
    if (!user) return;
    setLoadingArticles(true);
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .eq('author_id', user.id)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setMyArticles(data as Article[]);
    }
    setLoadingArticles(false);
  }, [user]);

  useEffect(() => {
    loadMyArticles();
  }, [loadMyArticles]);

  const handleDeleteDraft = async (articleId: string) => {
    const { error } = await supabase.from('articles').delete().eq('id', articleId);
    if (!error) {
      setMyArticles((prev) => prev.filter((a) => a.id !== articleId));
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingBio(true);
    setBioSaved(false);
    const { error } = await supabase
      .from('profiles')
      .update({ bio: bioInput.trim() || null })
      .eq('id', user.id);

    if (!error) {
      await refreshProfile();
      setBioSaved(true);
      setTimeout(() => setBioSaved(false), 2500);
    }
    setSavingBio(false);
  };

  return (
    <PageWrapper>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* Member Identity Banner */}
        <div className="rounded-3xl bg-reactor-900 p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-500/15 px-3 py-1 font-mono text-xs font-semibold text-cyan-300 ring-1 ring-inset ring-cyan-400/30">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {profile?.membership_number}
                </span>
                <span className="rounded-full bg-slate-800 px-3 py-1 font-mono text-xs text-slate-300">
                  Batch {profile?.batch} • ID {profile?.student_id}
                </span>
                {isAdmin && (
                  <span className="rounded-full bg-amber-500/20 px-3 py-1 font-mono text-xs font-semibold text-amber-300">
                    Club Administrator
                  </span>
                )}
              </div>

              <h1 className="mt-3 text-2xl font-bold sm:text-3xl">
                Welcome, {profile?.full_name}
              </h1>
              <p className="mt-1 text-sm text-slate-300">
                Manage your technical article submissions, track Editorial Admin review statuses,
                and access member-only NSE course materials.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Link
                to="/resources"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800/90 px-4 py-2.5 text-xs font-semibold text-white transition hover:border-cyan-400/50 hover:text-cyan-300"
              >
                <FolderLock className="h-4 w-4 text-cyan-400" />
                Open Resource Vault
              </Link>
              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-semibold text-reactor-950 transition hover:bg-amber-400"
                >
                  Open Admin Panel →
                </Link>
              )}
            </div>
          </div>

          {/* Hub Navigation Tabs */}
          <div className="mt-8 flex flex-wrap gap-2 border-t border-slate-800 pt-5">
            <button
              type="button"
              onClick={() => {
                setEditingArticle(null);
                setActiveTab('submissions');
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'submissions'
                  ? 'bg-cyan-500 text-reactor-950'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white'
              }`}
            >
              <FileText className="h-4 w-4" />
              My Articles ({myArticles.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingArticle(null);
                setActiveTab('compose');
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'compose'
                  ? 'bg-cyan-500 text-reactor-950'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white'
              }`}
            >
              <FilePlus2 className="h-4 w-4" />
              Write New Article
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                activeTab === 'profile'
                  ? 'bg-cyan-500 text-reactor-950'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white'
              }`}
            >
              <User className="h-4 w-4" />
              Member Profile
            </button>
          </div>
        </div>

        {/* Tab Content */}
        <div className="mt-8">
          {activeTab === 'compose' && (
            <ArticleComposer
              existingArticle={editingArticle}
              onSuccess={() => {
                loadMyArticles();
                setEditingArticle(null);
                setActiveTab('submissions');
              }}
              onCancelEdit={
                editingArticle
                  ? () => {
                      setEditingArticle(null);
                      setActiveTab('submissions');
                    }
                  : undefined
              }
            />
          )}

          {activeTab === 'submissions' && (
            <div>
              {loadingArticles ? (
                <div className="h-48 animate-pulse rounded-2xl bg-white" />
              ) : myArticles.length === 0 ? (
                <EmptyState
                  icon={<BookOpen className="h-6 w-6 text-cyan-600" />}
                  title="No Articles Submitted Yet"
                  description="Share reactor physics study notes, nuclear technology explainers, or research summaries with the MNEC community."
                  action={
                    <button
                      type="button"
                      onClick={() => setActiveTab('compose')}
                      className="inline-flex items-center gap-2 rounded-xl bg-reactor-900 px-4 py-2.5 text-xs font-semibold text-white"
                    >
                      <FilePlus2 className="h-4 w-4 text-cyan-400" />
                      Write Your First Article
                    </button>
                  }
                />
              ) : (
                <div className="space-y-4">
                  {myArticles.map((article) => (
                    <div
                      key={article.id}
                      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2.5">
                            <ArticleStatusBadge status={article.status} />
                            <span className="rounded bg-slate-100 px-2.5 py-0.5 font-mono text-xs text-slate-700">
                              {article.category}
                            </span>
                            <span className="text-xs text-slate-400">
                              Submitted {formatDate(article.created_at)}
                            </span>
                          </div>

                          <h2 className="mt-2.5 text-lg font-bold text-slate-900">
                            {article.title}
                          </h2>
                          <p className="mt-1 text-sm text-slate-600">{article.excerpt}</p>

                          {article.admin_review_note && (
                            <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                              <div>
                                <strong>Editorial Admin Note:</strong> {article.admin_review_note}
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <Link
                            to={`/articles/${article.slug}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            {article.status === 'approved' ? 'View Live' : 'Preview'}
                          </Link>

                          {article.status !== 'approved' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingArticle(article);
                                  setActiveTab('compose');
                                }}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                              >
                                <Edit3 className="h-3.5 w-3.5 text-cyan-400" />
                                Edit
                              </button>

                              <button
                                type="button"
                                onClick={() => handleDeleteDraft(article.id)}
                                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'profile' && (
            <form
              onSubmit={handleSaveProfile}
              className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
            >
              <h2 className="text-lg font-bold text-slate-900">Verified Member Credentials</h2>
              <p className="mt-1 text-xs text-slate-500">
                Your Membership Number, Student ID, and Batch are locked to the MNEC registry.
              </p>

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <span className="font-mono text-[11px] uppercase text-slate-400">
                    Full Name
                  </span>
                  <p className="mt-0.5 text-sm font-semibold text-slate-900">
                    {profile?.full_name}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <span className="font-mono text-[11px] uppercase text-slate-400">
                    Membership ID
                  </span>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-cyan-800">
                    {profile?.membership_number}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <span className="font-mono text-[11px] uppercase text-slate-400">
                    MIST Student ID
                  </span>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                    {profile?.student_id}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <span className="font-mono text-[11px] uppercase text-slate-400">Batch</span>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                    {profile?.batch}
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Research Interests / Short Bio
                </label>
                <textarea
                  rows={3}
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  placeholder="e.g., Undergraduate researcher interested in Monte Carlo neutron transport, SMR thermal-hydraulics, and radiation shielding."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                />
              </div>

              <div className="mt-5 flex items-center gap-3">
                <button
                  type="submit"
                  disabled={savingBio}
                  className="inline-flex items-center gap-2 rounded-xl bg-reactor-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-reactor-800 disabled:opacity-60"
                >
                  <Save className="h-4 w-4 text-cyan-400" />
                  {savingBio ? 'Saving...' : 'Update Bio'}
                </button>
                {bioSaved && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Profile saved
                  </span>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </PageWrapper>
  );
};
