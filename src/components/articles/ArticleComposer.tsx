import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FileEdit,
  ImagePlus,
  Loader2,
  Send,
  X,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { slugify, uploadPublicMedia } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import type { Article, ArticleCategory } from '../../types/database';

const ARTICLE_CATEGORIES: ArticleCategory[] = [
  'Nuclear Technology',
  'Reactor Physics',
  'Research Summary',
  'Radiation Protection',
  'Opinion & Policy',
  'Simulation & Computing',
];

interface ArticleComposerProps {
  existingArticle?: Article | null;
  onSuccess: () => void;
  onCancelEdit?: () => void;
}

export const ArticleComposer: React.FC<ArticleComposerProps> = ({
  existingArticle = null,
  onSuccess,
  onCancelEdit,
}) => {
  const { user } = useAuth();
  const [title, setTitle] = useState(existingArticle?.title ?? '');
  const [category, setCategory] = useState<ArticleCategory>(
    existingArticle?.category ?? 'Nuclear Technology'
  );
  const [tagsInput, setTagsInput] = useState(
    existingArticle?.tags ? existingArticle.tags.join(', ') : ''
  );
  const [excerpt, setExcerpt] = useState(existingArticle?.excerpt ?? '');
  const [body, setBody] = useState(existingArticle?.body ?? '');
  const [coverUrl, setCoverUrl] = useState<string>(existingArticle?.cover_image_url ?? '');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleCoverUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPEG, PNG, or WebP).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('Cover image must be under 10 MB.');
      return;
    }

    setError(null);
    setUploadingCover(true);
    try {
      // Matches storage RLS rule: articles/<auth.uid()>/<filename>
      const publicUrl = await uploadPublicMedia(file, `articles/${user.id}`);
      setCoverUrl(publicUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload cover image.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setError(null);
    setSuccessMsg(null);

    const cleanTitle = title.trim();
    const cleanExcerpt = excerpt.trim();
    const cleanBody = body.trim();

    if (cleanTitle.length < 8) {
      setError('Article title must be at least 8 characters long.');
      return;
    }
    if (cleanExcerpt.length < 20) {
      setError('Please provide a clear abstract/excerpt (at least 20 characters).');
      return;
    }
    if (cleanBody.length < 80) {
      setError('Article body is too short. Please write at least 80 characters.');
      return;
    }

    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 8);

    setSubmitting(true);
    try {
      if (existingArticle) {
        const { error: updateError } = await supabase
          .from('articles')
          .update({
            title: cleanTitle,
            category,
            tags: parsedTags,
            excerpt: cleanExcerpt,
            body: cleanBody,
            cover_image_url: coverUrl || null,
            status: 'pending',
          })
          .eq('id', existingArticle.id);

        if (updateError) throw new Error(updateError.message);
        setSuccessMsg('Article updated and resubmitted for MNEC Editorial Admin review.');
      } else {
        const { error: insertError } = await supabase.from('articles').insert({
          author_id: user.id,
          title: cleanTitle,
          slug: slugify(cleanTitle),
          category,
          tags: parsedTags,
          excerpt: cleanExcerpt,
          body: cleanBody,
          cover_image_url: coverUrl || null,
          status: 'pending',
        });

        if (insertError) throw new Error(insertError.message);

        setTitle('');
        setTagsInput('');
        setExcerpt('');
        setBody('');
        setCoverUrl('');
        setPreviewMode(false);
        setSuccessMsg(
          'Submitted! Your article is now in the review queue and will appear publicly once approved by an MNEC Admin.'
        );
      }

      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit article.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-cyan-700">
            {existingArticle ? 'Revise Submission' : 'New Technical Contribution'}
          </span>
          <h2 className="mt-0.5 text-xl font-bold text-slate-900">
            {existingArticle ? 'Edit & Resubmit Article' : 'Submit Article for Peer Review'}
          </h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewMode((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            {previewMode ? (
              <>
                <FileEdit className="h-3.5 w-3.5 text-cyan-700" />
                Edit Markdown
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5 text-cyan-700" />
                Preview Draft
              </>
            )}
          </button>

          {existingArticle && onCancelEdit && (
            <button
              type="button"
              onClick={onCancelEdit}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" />
              Cancel
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {successMsg && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Article Title *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Neutronic Moderation & Thermal-Hydraulic Coupling in VVER-1200 Reactors"
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Technical Category *
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as ArticleCategory)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
          >
            {ARTICLE_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Tags (Comma-separated)
          </label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="e.g., VVER-1200, Reactor Physics, OpenMC, Safety"
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
          />
        </div>

        {/* Cover Image Upload */}
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Cover Figure / Banner Image (Optional — Stored in MNEC Media Vault)
          </label>
          <div className="mt-1.5 flex flex-wrap items-center gap-4">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100">
              {uploadingCover ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-cyan-600" />
                  Uploading Image...
                </>
              ) : (
                <>
                  <ImagePlus className="h-4 w-4 text-cyan-700" />
                  Upload Cover Image
                </>
              )}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                onChange={handleCoverUpload}
                disabled={uploadingCover}
                className="hidden"
              />
            </label>

            {coverUrl && (
              <div className="flex items-center gap-2 text-xs text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                <span>Cover image attached</span>
                <button
                  type="button"
                  onClick={() => setCoverUrl('')}
                  className="text-rose-600 underline hover:text-rose-700"
                >
                  Remove
                </button>
              </div>
            )}
          </div>

          {coverUrl && (
            <img
              src={coverUrl}
              alt="Article cover preview"
              className="mt-3 max-h-48 rounded-xl border border-slate-200 object-cover"
            />
          )}
        </div>

        {/* Excerpt */}
        <div className="sm:col-span-2">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
            Abstract / Executive Summary *
          </label>
          <textarea
            rows={2}
            required
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="Concise 2–3 sentence summary displayed on the public Articles directory card..."
            className="mt-1.5 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
          />
        </div>

        {/* Body (Markdown Editor / Preview) */}
        <div className="sm:col-span-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
              Full Article Body (Supports Markdown: ## Headings, **Bold**, `Code`, Lists, &gt; Quotes) *
            </label>
            <span className="font-mono text-[11px] text-slate-400">
              {body.trim().split(/\s+/).filter(Boolean).length} words
            </span>
          </div>

          {!previewMode ? (
            <textarea
              rows={12}
              required
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder={`## Introduction\nWrite your technical analysis, reactor physics notes, or research summary here...\n\n## Key Findings\n- Point 1\n- Point 2`}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-4 py-3 font-mono text-sm leading-relaxed text-slate-900 focus:border-cyan-600 focus:outline-none"
            />
          ) : (
            <div className="mt-1.5 min-h-[16rem] rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm leading-relaxed text-slate-800">
              {body.trim() ? (
                <div className="space-y-3 whitespace-pre-wrap">{body}</div>
              ) : (
                <p className="italic text-slate-400">Nothing written yet to preview.</p>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
        <p className="text-xs text-slate-500">
          All member submissions default to <strong>Pending Review</strong> until verified by an MNEC
          Admin.
        </p>

        <button
          type="submit"
          disabled={submitting || uploadingCover}
          className="inline-flex items-center gap-2 rounded-xl bg-reactor-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-reactor-800 disabled:opacity-60"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
              Submitting...
            </>
          ) : (
            <>
              <Send className="h-4 w-4 text-cyan-400" />
              {existingArticle ? 'Resubmit for Approval' : 'Submit Article'}
            </>
          )}
        </button>
      </div>
    </form>
  );
};
