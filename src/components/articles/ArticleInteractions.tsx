import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  CheckCircle2,
  CornerDownRight,
  HelpCircle,
  Lightbulb,
  Lock,
  MessageSquare,
  Send,
  ThumbsUp,
  Trash2,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { fetchAuthorMap, formatDate } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import type {
  ArticleComment,
  ArticleReaction,
  CommentEntryType,
  PublicAuthorProfile,
  ReactionType,
} from '../../types/database';

interface ArticleInteractionsProps {
  articleId: string;
  articleAuthorId: string;
}

const REACTION_CONFIG: Array<{
  type: ReactionType;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { type: 'like', label: 'Like', icon: ThumbsUp },
  { type: 'insightful', label: 'Insightful', icon: Lightbulb },
  { type: 'applause', label: 'Applause', icon: Award },
];

export const ArticleInteractions: React.FC<ArticleInteractionsProps> = ({
  articleId,
  articleAuthorId,
}) => {
  const { user, isMember, isAdmin } = useAuth();
  const [reactions, setReactions] = useState<ArticleReaction[]>([]);
  const [comments, setComments] = useState<ArticleComment[]>([]);
  const [authors, setAuthors] = useState<Record<string, PublicAuthorProfile>>({});
  const [loading, setLoading] = useState(true);
  const [togglingReaction, setTogglingReaction] = useState<ReactionType | null>(null);

  // New top-level comment or technical Q&A state
  const [entryType, setEntryType] = useState<CommentEntryType>('comment');
  const [newBody, setNewBody] = useState('');
  const [posting, setPosting] = useState(false);

  // Nested reply state
  const [replyingToId, setReplyingToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [postingReply, setPostingReply] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadDiscussions = useCallback(async () => {
    setLoading(true);
    try {
      const [reactionsRes, commentsRes] = await Promise.all([
        supabase.from('article_reactions').select('*').eq('article_id', articleId),
        supabase
          .from('article_comments')
          .select('*')
          .eq('article_id', articleId)
          .order('created_at', { ascending: true }),
      ]);

      const fetchedReactions = (reactionsRes.data as ArticleReaction[]) || [];
      const fetchedComments = (commentsRes.data as ArticleComment[]) || [];

      setReactions(fetchedReactions);
      setComments(fetchedComments);

      const authorIds = fetchedComments.map((c) => c.author_id);
      if (authorIds.length > 0) {
        const map = await fetchAuthorMap(authorIds);
        setAuthors(map);
      }
    } finally {
      setLoading(false);
    }
  }, [articleId]);

  useEffect(() => {
    loadDiscussions();
  }, [loadDiscussions]);

  const handleToggleReaction = async (type: ReactionType) => {
    if (!user || !isMember || togglingReaction) return;
    setActionError(null);
    setTogglingReaction(type);

    try {
      const existing = reactions.find(
        (r) => r.user_id === user.id && r.reaction_type === type
      );

      if (existing) {
        const { error } = await supabase
          .from('article_reactions')
          .delete()
          .eq('id', existing.id);
        if (error) throw new Error(error.message);
        setReactions((prev) => prev.filter((r) => r.id !== existing.id));
      } else {
        const { data, error } = await supabase
          .from('article_reactions')
          .insert({
            article_id: articleId,
            user_id: user.id,
            reaction_type: type,
          })
          .select()
          .single();
        if (error) throw new Error(error.message);
        if (data) {
          setReactions((prev) => [...prev, data as ArticleReaction]);
        }
      }
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update reaction.');
    } finally {
      setTogglingReaction(null);
    }
  };

  const handlePostTopLevel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isMember || !newBody.trim()) return;

    setActionError(null);
    setPosting(true);
    try {
      const { error } = await supabase.from('article_comments').insert({
        article_id: articleId,
        author_id: user.id,
        parent_id: null,
        entry_type: entryType,
        body: newBody.trim(),
      });

      if (error) throw new Error(error.message);
      setNewBody('');
      await loadDiscussions();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to post entry.');
    } finally {
      setPosting(false);
    }
  };

  const handlePostReply = async (e: React.FormEvent, parentId: string) => {
    e.preventDefault();
    if (!user || !isMember || !replyBody.trim()) return;

    setActionError(null);
    setPostingReply(true);
    try {
      const { error } = await supabase.from('article_comments').insert({
        article_id: articleId,
        author_id: user.id,
        parent_id: parentId,
        entry_type: 'answer',
        body: replyBody.trim(),
      });

      if (error) throw new Error(error.message);
      setReplyBody('');
      setReplyingToId(null);
      await loadDiscussions();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to post reply.');
    } finally {
      setPostingReply(false);
    }
  };

  const handleToggleResolved = async (comment: ArticleComment) => {
    if (!user) return;
    const { error } = await supabase
      .from('article_comments')
      .update({ is_resolved: !comment.is_resolved })
      .eq('id', comment.id);

    if (!error) {
      setComments((prev) =>
        prev.map((c) => (c.id === comment.id ? { ...c, is_resolved: !c.is_resolved } : c))
      );
    }
  };

  const handleDeleteComment = async (commentId: string) => {
    const { error } = await supabase.from('article_comments').delete().eq('id', commentId);
    if (!error) {
      setComments((prev) => prev.filter((c) => c.id !== commentId && c.parent_id !== commentId));
    }
  };

  const topLevelEntries = useMemo(
    () => comments.filter((c) => c.parent_id === null),
    [comments]
  );

  const repliesByParent = useMemo(() => {
    return comments.reduce<Record<string, ArticleComment[]>>((acc, item) => {
      if (item.parent_id) {
        if (!acc[item.parent_id]) acc[item.parent_id] = [];
        acc[item.parent_id].push(item);
      }
      return acc;
    }, {});
  }, [comments]);

  return (
    <section className="mt-10 space-y-8 border-t border-slate-200 pt-8">
      {/* 1. REACTIONS BAR */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">Peer Endorsements</h2>
            <p className="text-xs text-slate-500">
              {isMember
                ? 'Select a reaction to endorse this technical contribution.'
                : 'Live reactions from verified MNEC members.'}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {REACTION_CONFIG.map(({ type, label, icon: Icon }) => {
              const count = reactions.filter((r) => r.reaction_type === type).length;
              const userReacted = Boolean(
                user && reactions.some((r) => r.user_id === user.id && r.reaction_type === type)
              );

              return (
                <button
                  key={type}
                  type="button"
                  disabled={!isMember || togglingReaction === type}
                  onClick={() => handleToggleReaction(type)}
                  title={
                    isMember
                      ? `${userReacted ? 'Remove' : 'Add'} ${label}`
                      : 'Log in with your MNEC Membership ID to react'
                  }
                  className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                    userReacted
                      ? 'border-cyan-500 bg-cyan-50 text-cyan-900 shadow-sm'
                      : isMember
                        ? 'border-slate-200 bg-slate-50 text-slate-700 hover:border-cyan-400 hover:bg-white'
                        : 'cursor-default border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${userReacted ? 'text-cyan-600' : 'text-slate-500'}`}
                  />
                  <span>{label}</span>
                  <span className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[11px] text-slate-800 ring-1 ring-slate-200">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 2. TECHNICAL Q&A & DISCUSSION FORUM */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <MessageSquare className="h-5 w-5 text-cyan-700" />
            <h2 className="text-lg font-bold text-slate-900">
              Technical Q&amp;A &amp; Peer Discussion ({comments.length})
            </h2>
          </div>
        </div>

        {actionError && (
          <p className="mt-4 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">
            {actionError}
          </p>
        )}

        {/* Composer for Members vs Login CTA for Guests */}
        {isMember ? (
          <form onSubmit={handlePostTopLevel} className="mt-5 rounded-2xl bg-slate-50 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold text-slate-600">Entry Type:</span>
              <button
                type="button"
                onClick={() => setEntryType('comment')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  entryType === 'comment'
                    ? 'bg-reactor-900 text-cyan-300'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200'
                }`}
              >
                <MessageSquare className="h-3.5 w-3.5" />
                Discussion Comment
              </button>
              <button
                type="button"
                onClick={() => setEntryType('question')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  entryType === 'question'
                    ? 'bg-amber-600 text-white'
                    : 'bg-white text-slate-600 ring-1 ring-slate-200'
                }`}
              >
                <HelpCircle className="h-3.5 w-3.5" />
                Technical Q&amp;A Query
              </button>
            </div>

            <textarea
              rows={3}
              required
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              placeholder={
                entryType === 'question'
                  ? 'Ask a technical question about equations, simulation assumptions, or reactor parameters...'
                  : 'Share feedback, references, or engineering insights with the author...'
              }
              className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
            />

            <div className="mt-3 flex justify-end">
              <button
                type="submit"
                disabled={posting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-reactor-900 px-4 py-2 text-xs font-semibold text-white hover:bg-reactor-800 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5 text-cyan-400" />
                {posting
                  ? 'Posting...'
                  : entryType === 'question'
                    ? 'Post Technical Query'
                    : 'Post Comment'}
              </button>
            </div>
          </form>
        ) : (
          <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-500/30 bg-amber-50/70 p-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" />
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Member Verification Required to React or Discuss
                </h3>
                <p className="mt-0.5 text-xs text-slate-600">
                  Anyone can read peer discussions below. Log in with your official MNEC Membership
                  ID to endorse articles, ask technical queries, or reply.
                </p>
              </div>
            </div>
            <Link
              to="/auth"
              className="shrink-0 rounded-xl bg-reactor-900 px-4 py-2 text-xs font-semibold text-white hover:bg-reactor-800"
            >
              Member Login / Activate ID
            </Link>
          </div>
        )}

        {/* Thread List */}
        <div className="mt-6 space-y-5">
          {loading ? (
            <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
          ) : topLevelEntries.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">
              No comments or technical questions yet. Start the discussion above!
            </p>
          ) : (
            topLevelEntries.map((item) => {
              const author = authors[item.author_id];
              const isQuestion = item.entry_type === 'question';
              const replies = repliesByParent[item.id] || [];
              const canResolve =
                isQuestion && user && (user.id === item.author_id || user.id === articleAuthorId || isAdmin);
              const canDelete = user && (user.id === item.author_id || isAdmin);

              return (
                <div
                  key={item.id}
                  className={`rounded-2xl border p-4 sm:p-5 ${
                    isQuestion
                      ? 'border-amber-300/80 bg-amber-50/30'
                      : 'border-slate-200 bg-slate-50/50'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900">
                        {author?.full_name || 'MNEC Member'}
                      </span>
                      {author?.batch && (
                        <span className="rounded bg-slate-200/80 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                          {author.batch}
                        </span>
                      )}
                      {item.author_id === articleAuthorId && (
                        <span className="rounded bg-cyan-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-cyan-900">
                          Author
                        </span>
                      )}
                      {isQuestion && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                          <HelpCircle className="h-3 w-3" />
                          Technical Query
                        </span>
                      )}
                      {isQuestion && item.is_resolved && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                          <CheckCircle2 className="h-3 w-3" />
                          Answered
                        </span>
                      )}
                    </div>

                    <span className="text-xs text-slate-400">{formatDate(item.created_at)}</span>
                  </div>

                  <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                    {item.body}
                  </p>

                  {/* Action Controls */}
                  <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
                    {isMember && (
                      <button
                        type="button"
                        onClick={() => {
                          setReplyingToId(replyingToId === item.id ? null : item.id);
                          setReplyBody('');
                        }}
                        className="inline-flex items-center gap-1 font-semibold text-cyan-700 hover:text-cyan-800"
                      >
                        <CornerDownRight className="h-3.5 w-3.5" />
                        {isQuestion ? 'Post Technical Answer' : 'Reply'}
                      </button>
                    )}

                    {canResolve && (
                      <button
                        type="button"
                        onClick={() => handleToggleResolved(item)}
                        className="font-medium text-emerald-700 hover:text-emerald-800"
                      >
                        {item.is_resolved ? 'Reopen Query' : 'Mark Query Answered'}
                      </button>
                    )}

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(item.id)}
                        className="inline-flex items-center gap-1 text-rose-600 hover:text-rose-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    )}
                  </div>

                  {/* Nested Reply Input */}
                  {replyingToId === item.id && isMember && (
                    <form
                      onSubmit={(e) => handlePostReply(e, item.id)}
                      className="mt-3 border-l-2 border-cyan-500 pl-4"
                    >
                      <textarea
                        rows={2}
                        required
                        value={replyBody}
                        onChange={(e) => setReplyBody(e.target.value)}
                        placeholder="Write your technical answer or follow-up reply..."
                        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-cyan-600 focus:outline-none"
                      />
                      <div className="mt-2 flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={postingReply}
                          className="rounded-lg bg-cyan-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-700 disabled:opacity-60"
                        >
                          {postingReply ? 'Sending...' : 'Submit Reply'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setReplyingToId(null)}
                          className="rounded-lg px-2.5 py-1.5 text-xs text-slate-500 hover:text-slate-700"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Nested Replies */}
                  {replies.length > 0 && (
                    <div className="mt-4 space-y-3 border-l-2 border-slate-300 pl-4">
                      {replies.map((reply) => {
                        const replyAuthor = authors[reply.author_id];
                        const canDeleteReply = user && (user.id === reply.author_id || isAdmin);
                        return (
                          <div
                            key={reply.id}
                            className="rounded-xl border border-slate-200 bg-white p-3.5"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900">
                                  {replyAuthor?.full_name || 'MNEC Member'}
                                </span>
                                {reply.author_id === articleAuthorId && (
                                  <span className="rounded bg-cyan-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-cyan-900">
                                    Author
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-slate-400">
                                  {formatDate(reply.created_at)}
                                </span>
                                {canDeleteReply && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteComment(reply.id)}
                                    className="text-rose-500 hover:text-rose-700"
                                    title="Delete reply"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>
                            <p className="mt-1.5 whitespace-pre-wrap text-sm text-slate-700">
                              {reply.body}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
};
