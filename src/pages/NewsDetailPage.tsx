import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, Check, Link2, Newspaper } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDate } from '../lib/utils';
import { PageWrapper } from '../components/layout/PageWrapper';
import { EmptyState } from '../components/ui/EmptyState';
import type { NewsItem } from '../types/database';

export const NewsDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [newsItem, setNewsItem] = useState<NewsItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;

    const loadPost = async () => {
      if (!slug) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const { data, error } = await supabase
        .from('news')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();

      if (active) {
        setNewsItem(!error && data ? (data as NewsItem) : null);
        setLoading(false);
      }
    };

    loadPost();
    return () => {
      active = false;
    };
  }, [slug]);

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <PageWrapper>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          to="/news"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-cyan-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All News
        </Link>

        {loading ? (
          <div className="mt-8 space-y-4">
            <div className="h-8 w-2/3 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
          </div>
        ) : !newsItem ? (
          <div className="mt-8">
            <EmptyState
              icon={<Newspaper className="h-6 w-6 text-cyan-600" />}
              title="Announcement Not Found"
              description="This news bulletin may have been moved or removed by an administrator."
              action={
                <Link
                  to="/news"
                  className="rounded-lg bg-reactor-900 px-4 py-2 text-xs font-semibold text-white"
                >
                  Return to News Bulletin
                </Link>
              }
            />
          </div>
        ) : (
          <article className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
            {newsItem.cover_image_url && (
              <img
                src={newsItem.cover_image_url}
                alt={newsItem.title}
                className="max-h-96 w-full object-cover"
              />
            )}

            <div className="p-6 sm:p-10">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
                <div className="flex items-center gap-3 text-xs">
                  <span className="rounded-md bg-cyan-50 px-3 py-1 font-mono font-semibold text-cyan-800">
                    {newsItem.category}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-500">
                    <Calendar className="h-4 w-4" />
                    {formatDate(newsItem.published_at)}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Link Copied
                    </>
                  ) : (
                    <>
                      <Link2 className="h-3.5 w-3.5" />
                      Copy Link
                    </>
                  )}
                </button>
              </div>

              <h1 className="mt-6 text-2xl font-bold leading-tight text-slate-900 sm:text-4xl">
                {newsItem.title}
              </h1>

              <p className="mt-4 rounded-xl border-l-4 border-cyan-500 bg-slate-50 p-4 text-base font-medium leading-relaxed text-slate-700">
                {newsItem.summary}
              </p>

              <div className="mt-6 space-y-4 text-base leading-relaxed text-slate-700">
                {newsItem.content.split(/\n+/).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </div>
          </article>
        )}
      </div>
    </PageWrapper>
  );
};
