import React, { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  Building2,
  GraduationCap,
  Linkedin,
  MapPin,
  Quote,
  Search,
  Users,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { PageWrapper } from '../components/layout/PageWrapper';
import { SectionHeader } from '../components/ui/SectionHeader';
import { EmptyState } from '../components/ui/EmptyState';
import type { AlumniMember } from '../types/database';

export const AlumniPage: React.FC = () => {
  const [alumniList, setAlumniList] = useState<AlumniMember[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadAlumni = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('alumni')
        .select('*')
        .order('graduation_year', { ascending: false, nullsFirst: false })
        .order('full_name', { ascending: true });

      if (active) {
        if (!error && data) {
          setAlumniList(data as AlumniMember[]);
        }
        setLoading(false);
      }
    };

    loadAlumni();
    return () => {
      active = false;
    };
  }, []);

  const batches = useMemo(() => {
    const unique = Array.from(new Set(alumniList.map((a) => a.batch).filter(Boolean)));
    return ['All', ...unique];
  }, [alumniList]);

  const filteredAlumni = useMemo(() => {
    return alumniList.filter((person) => {
      const matchesBatch = selectedBatch === 'All' || person.batch === selectedBatch;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        person.full_name.toLowerCase().includes(q) ||
        person.current_organization.toLowerCase().includes(q) ||
        person.current_position.toLowerCase().includes(q) ||
        person.past_club_role.toLowerCase().includes(q) ||
        (person.research_or_industry_domain &&
          person.research_or_industry_domain.toLowerCase().includes(q));
      return matchesBatch && matchesQuery;
    });
  }, [alumniList, selectedBatch, searchQuery]);

  return (
    <PageWrapper>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Graduates & Sector Network"
          title="MNEC Alumni Showcase"
          description="Graduates of MIST’s Department of Nuclear Science & Engineering (NSE) and former MNEC leaders contributing across nuclear power plants, regulatory agencies, research laboratories, and global graduate programs."
        />

        {/* Search & Batch Filters */}
        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {batches.map((batch) => (
              <button
                key={batch}
                type="button"
                onClick={() => setSelectedBatch(batch)}
                className={`rounded-lg px-3 py-1.5 font-mono text-xs font-semibold transition ${
                  selectedBatch === batch
                    ? 'bg-reactor-900 text-cyan-300 shadow-sm'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:text-slate-900'
                }`}
              >
                {batch === 'All' ? 'All Batches' : batch}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, organization, or role..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Alumni Grid */}
        <div className="mt-8">
          {loading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : filteredAlumni.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6 text-cyan-600" />}
              title={
                alumniList.length === 0
                  ? 'MNEC Alumni Directory Ready for Entries'
                  : 'No Alumni Match Your Search'
              }
              description={
                alumniList.length === 0
                  ? 'Verified profiles of MIST NSE graduates and past MNEC executives will be showcased here as administrators add verified alumni records.'
                  : 'Clear your active batch or search filter to view all showcased alumni.'
              }
              action={
                alumniList.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedBatch('All');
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
              {filteredAlumni.map((alum) => (
                <article
                  key={alum.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-cyan-500/40 hover:shadow-md"
                >
                  <div>
                    <div className="flex items-start gap-4">
                      {alum.photo_url ? (
                        <img
                          src={alum.photo_url}
                          alt={alum.full_name}
                          className="h-16 w-16 shrink-0 rounded-2xl border border-slate-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-reactor-900 font-display text-xl font-bold text-cyan-300">
                          {alum.full_name.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded bg-cyan-50 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-800">
                            {alum.batch}
                          </span>
                          {alum.graduation_year && (
                            <span className="font-mono text-xs text-slate-400">
                              • Class of {alum.graduation_year}
                            </span>
                          )}
                        </div>
                        <h2 className="mt-1.5 text-lg font-bold text-slate-900">
                          {alum.full_name}
                        </h2>
                        <p className="text-xs font-medium text-amber-800">
                          Former {alum.past_club_role}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4 space-y-2 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-700">
                      <p className="flex items-start gap-2">
                        <Briefcase className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-700" />
                        <span className="font-semibold text-slate-900">
                          {alum.current_position}
                        </span>
                      </p>
                      <p className="flex items-start gap-2">
                        <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-700" />
                        <span>{alum.current_organization}</span>
                      </p>
                      {alum.location && (
                        <p className="flex items-start gap-2 text-slate-500">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{alum.location}</span>
                        </p>
                      )}
                      {alum.research_or_industry_domain && (
                        <p className="flex items-start gap-2 text-slate-600">
                          <GraduationCap className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span>{alum.research_or_industry_domain}</span>
                        </p>
                      )}
                    </div>

                    {alum.quote && (
                      <blockquote className="mt-4 flex items-start gap-2 text-xs italic leading-relaxed text-slate-600">
                        <Quote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-600" />
                        <span>“{alum.quote}”</span>
                      </blockquote>
                    )}
                  </div>

                  {alum.linkedin_url && (
                    <div className="mt-5 border-t border-slate-100 pt-3">
                      <a
                        href={alum.linkedin_url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
                      >
                        <Linkedin className="h-3.5 w-3.5" />
                        Connect on LinkedIn
                      </a>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
};
