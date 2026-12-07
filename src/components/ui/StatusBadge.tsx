import React from 'react';
import { CheckCircle2, Clock, Lock, XCircle } from 'lucide-react';
import type { ArticleStatus } from '../../types/database';

export const ArticleStatusBadge: React.FC<{ status: ArticleStatus }> = ({ status }) => {
  if (status === 'approved') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
        <CheckCircle2 className="h-3.5 w-3.5" />
        Approved
      </span>
    );
  }

  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-medium text-rose-700 ring-1 ring-inset ring-rose-600/20">
        <XCircle className="h-3.5 w-3.5" />
        Revision Needed
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-600/25">
      <Clock className="h-3.5 w-3.5" />
      Pending Review
    </span>
  );
};

export const MemberLockBadge: React.FC = () => (
  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-800 ring-1 ring-inset ring-amber-500/30">
    <Lock className="h-3.5 w-3.5 text-amber-600" />
    Registered MNEC Members Only
  </span>
);
