import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  Clock,
  Tag,
  UserCheck,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { estimateReadTime, fetchAuthorMap, formatDate } from '../lib/utils';
import { PageWrapper } from '../components/layout/PageWrapper';
import { EmptyState } from '../components/ui/EmptyState';
import { ArticleStatusBadge } from '../components/ui/StatusBadge';
import { ArticleInteractions } from '../components/articles/ArticleInteractions';
import type { Article, PublicAuthorProfile } from '../types/database';

/**
 * Lightweight, safe Markdown-style renderer supporting headings, code blocks,
 * blockquotes, lists, bold text, and inline code without external dependencies.
 */
const RenderedArticleBody: React.FC<{ content: string }> = ({ content }) => {
  const blocks = content.split(/\n{2,}/);

  const renderInline = (text: string) => {
    const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return tokens.map((token, idx) => {
      if (token.startsWith('**') && token.endsWith('**')) {
        return (
          <strong key={idx} className="font-semibold text-slate-900">
            {token.slice(2, -2)}
          </strong>
        );
      }
      if (token.startsWith('`') && token.endsWith('`')) {
        return (
          <code
            key={idx}
            className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-cyan-900"
          >
            {token.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={idx}>{token}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-5 text-base leading-relaxed text-slate-700">
      {blocks.map((block, index) => {
        const trimmed = block.trim();
        if (!trimmed) return null;

        if (trimmed.startsWith('```') && trimmed.endsWith('```')) {
          const codeBody = trimmed.replace(/^```[^\n]*\n?/, '').replace(/```$/, '');
          return (
            <pre
              key={index}
              className="overflow-x-auto rounded-2xl bg-reactor-950 p-4 font-mono text-xs leading-relaxed text-cyan-200"
            >
              <code>{codeBody}</code>
            </pre>
          );
        }

        if (trimmed.startsWith('### ')) {
          return (
            <h3 key={index} className="pt-2 text-xl font-bold text-slate-900">
              {trimmed.slice(4)}
            </h3>
          );
        }

        if (trimmed.startsWith('## ')) {
          return (
            <h2 key={index} className="pt-4 text-2xl font-bold text-slate-900">
              {trimmed.slice(3)}
            </h2>
          );
        }

        if (trimmed.startsWith('> ')) {
          return (
            <blockquote
              key={index}
              className="rounded-r-xl border-l-4 border-cyan-500 bg-slate-50 py-3 pl-4 pr-3 italic text-slate-700"
            >
              {renderInline(trimmed.replace(/^>\s?/gm, ''))}
            </blockquote>
          );
        }

        const lines = trimmed.split('\n');
        if (lines.every((l) => /^[-*]\s+/.test(l.trim()))) {
          return (
            <ul key={index} className="list-disc space-y-2 pl-6">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInline(line.trim().replace(/^[-*]\s+/, ''))}</li>
              ))}
            </ul>
          );
        }

        if (lines.every((l) => /^\d+\.\s+/.test(l.trim()))) {
          return (
            <ol key={index} className="list-decimal space-y-2 pl-6">
              {lines.map((line, lIdx) => (
                <li key={lIdx}>{renderInline(line.trim().replace(/^\d+\.\s+/, ''))}</li>
              ))}
            </ol>
          );
        }

        return <p key={index}>{renderInline(trimmed)}</p>;
      })}
    </div>
  );
};

export const ArticleDetailPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const [article, setArticle] = useState<Article | null>(null);
  const [author, setAuthor] = useState<PublicAuthorProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadArticle = async () => {
      if (!slug) {
        setLoading(false);
        return;
      }
      setLoading(true);
      const { data, error } = await supabase
        .from('articles')
        .select('*')
        .eq('slug', slug)
        .maybeSingle();

      if (active) {
        if (!error && data) {
          const item = data as Article;
          setArticle(item);
          const authorMap = await fetchAuthorMap([item.author_id]);
          if (active) setAuthor(authorMap[item.author_id] ?? null);
        } else {
          setArticle(null);
        }
        setLoading(false);
      }
    };

    loadArticle();
    return () => {
      active = false;
    };
  }, [slug]);

  return (
    <PageWrapper>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
        <Link
          to="/articles"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-cyan-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to All Articles
        </Link>

        {loading ? (
          <div className="mt-8 space-y-4">
            <div className="h-10 w-3/4 animate-pulse rounded-lg bg-slate-200" />
            <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
          </div>
        ) : !article ? (
          <div className="mt-8">
            <EmptyState
              icon={<BookOpen className="h-6 w-6 text-cyan-600" />}
              title="Article Not Available"
              description="This article may still be awaiting Editorial Admin approval or does not exist."
              action={
                <Link
                  to="/articles"
                  className="rounded-lg bg-reactor-900 px-4 py-2 text-xs font-semibold text-white"
                >
                  Browse Approved Articles
                </Link>
              }
            />
          </div>
        ) : (
          <>
            {article.status !== 'approved' && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900">
                <div>
                  <strong>Author / Admin Preview Mode:</strong> This article is not yet publicly
                  visible on the Articles directory.
                </div>
                <ArticleStatusBadge status={article.status} />
              </div>
            )}

            <article className="mt-6 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              {article.cover_image_url && (
                <img
                  src={article.cover_image_url}
                  alt={article.title}
                  className="max-h-96 w-full object-cover"
                />
              )}

              <div className="p-6 sm:p-10">
                <div className="flex flex-wrap items-center gap-3 text-xs">
                  <span className="rounded-md bg-amber-50 px-3 py-1 font-mono font-semibold text-amber-800">
                    {article.category}
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    {estimateReadTime(article.body)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(article.published_at || article.created_at)}
                  </span>
                </div>

                <h1 className="mt-4 text-2xl font-bold leading-tight text-slate-900 sm:text-4xl">
                  {article.title}
                </h1>

                {/* Author Metadata */}
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-y border-slate-100 py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-reactor-900 font-display text-sm font-bold text-cyan-300">
                      {(author?.full_name || 'M').charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                        <span>{author?.full_name || 'Verified MNEC Member'}</span>
                        <UserCheck className="h-4 w-4 text-cyan-600" />
                      </p>
                      <p className="font-mono text-xs text-slate-500">
                        {author?.batch ? `Batch ${author.batch} • ` : ''}Dept. of NSE, MIST
                      </p>
                    </div>
                  </div>

                  {article.tags && article.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {article.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 font-mono text-xs text-slate-700"
                        >
                          <Tag className="h-3 w-3 text-slate-400" />
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Abstract */}
                <div className="mt-6 rounded-2xl border border-slate-200 bg-slate-50 p-5">
                  <span className="font-mono text-xs font-semibold uppercase tracking-wider text-cyan-800">
                    Abstract
                  </span>
                  <p className="mt-1.5 text-sm font-medium leading-relaxed text-slate-700">
                    {article.excerpt}
                  </p>
                </div>

                {/* Full Article Content */}
                <div className="mt-8">
                  <RenderedArticleBody content={article.body} />
                </div>
              </div>
            </article>

            {/* Reactions & Nested Technical Q&A (Enabled once approved) */}
            {article.status === 'approved' && (
              <ArticleInteractions
                articleId={article.id}
                articleAuthorId={article.author_id}
              />
            )}
          </>
        )}
      </div>
    </PageWrapper>
  );
};
