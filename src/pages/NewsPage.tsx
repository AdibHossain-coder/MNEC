import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, Newspaper, Search } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDate } from '../lib/utils';
import { PageWrapper } from '../components/layout/PageWrapper';
import { SectionHeader } from '../components/ui/SectionHeader';
import { EmptyState } from '../components/ui/EmptyState';
import type { NewsCategory, NewsItem } from '../types/database';

const CATEGORIES: Array<'All' | NewsCategory> = [
  'All',
  'Announcement',
  'Event Notice',
  'Achievement',
  'Department Update',
  'Recruitment',
];

export const NewsPage: React.FC = () => {
  const [newsList, setNewsList] = useState<NewsItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<'All' | NewsCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadNews = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('news')
        .select('*')
        .order('published_at', { ascending: false });

      if (active) {
        if (!error && data) {
          setNewsList(data as NewsItem[]);
        }
        setLoading(false);
      }
    };

    loadNews();
    return () => {
      active = false;
    };
  }, []);

  const filteredNews = useMemo(() => {
    return newsList.filter((item) => {
      const matchesCategory =
        selectedCategory === 'All' || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [newsList, selectedCategory, searchQuery]);

  return (
    <PageWrapper>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Official Bulletin"
          title="News & Club Announcements"
          description="Official updates, event notices, recruitment drives, and departmental milestones from the MIST Nuclear Engineering Club (MNEC)."
        />

        {/* Filter & Search Bar */}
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
              placeholder="Search announcements..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>

        {/* News Grid */}
        <div className="mt-8">
          {loading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : filteredNews.length === 0 ? (
            <EmptyState
              icon={<Newspaper className="h-6 w-6 text-cyan-600" />}
              title="No Matching Announcements"
              description="No club announcements match your selected category or search query. Clear your filters or check back for upcoming notices."
              action={
                (selectedCategory !== 'All' || searchQuery) && (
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
              {filteredNews.map((item) => (
                <article
                  key={item.id}
                  className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-cyan-500/40 hover:shadow-md"
                >
                  <div>
                    {item.cover_image_url ? (
                      <img
                        src={item.cover_image_url}
                        alt={item.title}
                        className="h-44 w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-36 items-center justify-between bg-reactor-900 px-6 text-white">
                        <span className="font-mono text-xs uppercase tracking-widest text-cyan-400">
                          MNEC Bulletin
                        </span>
                        <Newspaper className="h-8 w-8 text-cyan-400/50" />
                      </div>
                    )}

                    <div className="p-6">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="rounded-md bg-cyan-50 px-2.5 py-0.5 font-mono font-medium text-cyan-800">
                          {item.category}
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-500">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatDate(item.published_at)}
                        </span>
                      </div>

                      <h2 className="mt-3 text-lg font-bold leading-snug text-slate-900">
                        <Link to={`/news/${item.slug}`} className="hover:text-cyan-700">
                          {item.title}
                        </Link>
                      </h2>

                      <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-slate-600">
                        {item.summary}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 px-6 py-4">
                    <Link
                      to={`/news/${item.slug}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-700 hover:text-cyan-800"
                    >
                      Read Full Notice
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
};
