import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  FilePlus2,
  FileText,
  Search,
  Tag,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { estimateReadTime, fetchAuthorMap, formatDate } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { PageWrapper } from '../components/layout/PageWrapper';
import { SectionHeader } from '../components/ui/SectionHeader';
import { EmptyState } from '../components/ui/EmptyState';
import type { Article, ArticleCategory, PublicAuthorProfile } from '../types/database';

const CATEGORIES: Array<'All' | ArticleCategory> = [
  'All',
  'Nuclear Technology',
  'Reactor Physics',
  'Research Summary',
  'Radiation Protection',
  'Opinion & Policy',
  'Simulation & Computing',
];

export const ArticlesPage: React.FC = () => {
  const { isMember } = useAuth();
  const [articles, setArticles] = useState<Article[]>([]);
  const [authors, setAuthors] = useState<Record<string, PublicAuthorProfile>>({});
  const [selectedCategory, setSelectedCategory] = useState<'All' | ArticleCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadArticles = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('status', 'approved')
        .order('published_at', { ascending: false, nullsFirst: false });

      if (active) {
        if (!error && data) {
          const list = data as Article[];
          setArticles(list);
          if (list.length > 0) {
            const authorMap = await fetchAuthorMap(list.map((a) => a.author_id));
            if (active) setAuthors(authorMap);
          }
        }
        setLoading(false);
      }
    };

    loadArticles();
    return () => {
      active = false;
    };
  }, []);

  const filteredArticles = useMemo(() => {
    return articles.filter((article) => {
      const matchesCat =
        selectedCategory === 'All' || article.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        article.title.toLowerCase().includes(q) ||
        article.excerpt.toLowerCase().includes(q) ||
        article.tags.some((t) => t.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [articles, selectedCategory, searchQuery]);

  return (
    <PageWrapper>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Peer-Reviewed Student & Member Publications"
          title="MNEC Technical Articles & Blog"
          description="Nuclear technology explainers, reactor physics notes, simulation walkthroughs, and research summaries authored by verified MNEC members."
          action={
            <Link
              to={isMember ? '/dashboard' : '/auth'}
              className="inline-flex items-center gap-2 rounded-xl bg-reactor-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-reactor-800"
            >
              <FilePlus2 className="h-4 w-4 text-cyan-400" />
              {isMember ? 'Submit New Article' : 'Member Login to Publish'}
            </Link>
          }
        />

        {/* Category Filter & Search */}
        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === category
                    ? 'bg-reactor-900 text-cyan-300 shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, topic, or tag..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Articles Grid */}
        <div className="mt-8">
          {loading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-80 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : filteredArticles.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-6 w-6 text-cyan-600" />}
              title={
                articles.length === 0
                  ? 'No Approved Articles Published Yet'
                  : 'No Articles Match Your Filter'
              }
              description={
                articles.length === 0
                  ? 'Verified MNEC members can submit nuclear engineering articles via their Member Hub. Submissions appear here after Editorial Admin approval.'
                  : 'Try clearing your category filter or keyword search to view all approved technical articles.'
              }
              action={
                articles.length === 0 ? (
                  <Link
                    to={isMember ? '/dashboard' : '/auth'}
                    className="rounded-lg bg-reactor-900 px-4 py-2 text-xs font-semibold text-white"
                  >
                    {isMember ? 'Write the First Article' : 'Log In to Contribute'}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('All');
                      setSearchQuery('');
                    }}
                    className="rounded-lg bg-reactor-900 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Reset Filters
                  </button>
                )
              }
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredArticles.map((article) => {
                const author = authors[article.author_id];
                return (
                  <article
                    key={article.id}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-cyan-500/40 hover:shadow-md"
                  >
                    <div>
                      {article.cover_image_url ? (
                        <img
                          src={article.cover_image_url}
                          alt={article.title}
                          className="h-44 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-36 items-center justify-between bg-reactor-900 px-6 text-white">
                          <div>
                            <span className="font-mono text-[11px] uppercase tracking-widest text-cyan-400">
                              MNEC Technical Paper
                            </span>
                            <p className="mt-1 font-mono text-xs text-slate-300">
                              {article.category}
                            </p>
                          </div>
                          <FileText className="h-8 w-8 text-cyan-400/50" />
                        </div>
                      )}

                      <div className="p-6">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="rounded-md bg-amber-50 px-2.5 py-0.5 font-mono font-medium text-amber-800">
                            {article.category}
                          </span>
                          <span className="inline-flex items-center gap-1 font-mono text-slate-500">
                            <Clock className="h-3.5 w-3.5" />
                            {estimateReadTime(article.body)}
                          </span>
                        </div>

                        <h2 className="mt-3 text-lg font-bold leading-snug text-slate-900">
                          <Link to={`/articles/${article.slug}`} className="hover:text-cyan-700">
                            {article.title}
                          </Link>
                        </h2>

                        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                          {article.excerpt}
                        </p>

                        {article.tags && article.tags.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-1.5">
                            {article.tags.slice(0, 4).map((tag) => (
                              <span
                                key={tag}
                                className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600"
                              >
                                <Tag className="h-2.5 w-2.5" />
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-slate-100 px-6 py-4">
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <div>
                          <span className="font-semibold text-slate-800">
                            {author?.full_name || 'MNEC Member'}
                          </span>
                          {author?.batch && (
                            <span className="ml-1.5 font-mono text-slate-400">
                              ({author.batch})
                            </span>
                          )}
                        </div>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDate(article.published_at || article.created_at)}
                        </span>
                      </div>

                      <Link
                        to={`/articles/${article.slug}`}
                        className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
                      >
                        Read Article &amp; Q&amp;A
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
};
