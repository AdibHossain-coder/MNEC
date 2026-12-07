import React, { useEffect, useMemo, useState } from 'react';
import { Award, GraduationCap, Linkedin, Mail, Shield, Users } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { PageWrapper } from '../components/layout/PageWrapper';
import { SectionHeader } from '../components/ui/SectionHeader';
import { EmptyState } from '../components/ui/EmptyState';
import type { PanelMember } from '../types/database';

export const PanelPage: React.FC = () => {
  const [members, setMembers] = useState<PanelMember[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadPanel = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('panel_members')
        .select('*')
        .order('is_current', { ascending: false })
        .order('display_order', { ascending: true });

      if (active) {
        if (!error && data) {
          setMembers(data as PanelMember[]);
        }
        setLoading(false);
      }
    };

    loadPanel();
    return () => {
      active = false;
    };
  }, []);

  const facultyAdvisors = useMemo(
    () => members.filter((m) => m.is_current && m.panel_group === 'Faculty Advisory'),
    [members]
  );

  const executiveCommittee = useMemo(
    () => members.filter((m) => m.is_current && m.panel_group === 'Executive Committee'),
    [members]
  );

  const pastLeadership = useMemo(
    () => members.filter((m) => !m.is_current || m.panel_group === 'Past Leadership'),
    [members]
  );

  const renderMemberCard = (member: PanelMember) => (
    <article
      key={member.id}
      className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-cyan-500/40 hover:shadow-md"
    >
      <div>
        <div className="flex items-start gap-4">
          {member.photo_url ? (
            <img
              src={member.photo_url}
              alt={member.full_name}
              className="h-16 w-16 shrink-0 rounded-2xl border border-slate-200 object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-reactor-900 font-display text-xl font-bold text-cyan-300">
              {member.full_name.charAt(0).toUpperCase()}
            </div>
          )}

          <div className="min-w-0">
            <span className="inline-block rounded-md bg-cyan-50 px-2.5 py-0.5 font-mono text-xs font-semibold text-cyan-800">
              {member.designation}
            </span>
            <h3 className="mt-1.5 text-lg font-bold text-slate-900">{member.full_name}</h3>
            <p className="font-mono text-xs text-slate-500">{member.tenure}</p>
          </div>
        </div>

        <div className="mt-4 space-y-1 text-xs text-slate-600">
          {member.department_info && <p>{member.department_info}</p>}
          {member.batch && (
            <p className="font-mono text-slate-500">
              Batch: {member.batch}
              {member.student_id ? ` • ID: ${member.student_id}` : ''}
            </p>
          )}
        </div>

        {member.bio && (
          <p className="mt-3 text-sm leading-relaxed text-slate-600">{member.bio}</p>
        )}
      </div>

      {(member.email || member.linkedin_url) && (
        <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-3.5 text-xs">
          {member.email && (
            <a
              href={`mailto:${member.email}`}
              className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-cyan-700"
            >
              <Mail className="h-3.5 w-3.5 text-cyan-600" />
              Email
            </a>
          )}
          {member.linkedin_url && (
            <a
              href={member.linkedin_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-cyan-700"
            >
              <Linkedin className="h-3.5 w-3.5 text-cyan-600" />
              LinkedIn
            </a>
          )}
        </div>
      )}
    </article>
  );

  return (
    <PageWrapper>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Governance & Leadership"
          title="MNEC Panel & Faculty Advisory"
          description="Faculty moderators and student executive leaders guiding the MIST Nuclear Engineering Club under the Department of Nuclear Science & Engineering (NSE)."
        />

        {loading ? (
          <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-56 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : (
          <div className="mt-10 space-y-14">
            {/* 1. FACULTY ADVISORY */}
            <section>
              <div className="mb-5 flex items-center gap-2.5">
                <Shield className="h-5 w-5 text-cyan-700" />
                <h2 className="text-xl font-bold text-slate-900">
                  Faculty Advisory &amp; Club Moderator
                </h2>
              </div>

              {facultyAdvisors.length === 0 ? (
                <EmptyState
                  icon={<GraduationCap className="h-6 w-6 text-cyan-600" />}
                  title="Current Faculty Moderator Record Pending Update"
                  description="The current Faculty Advisor / Club Moderator from the Department of Nuclear Science & Engineering (NSE), MIST will be published here by the Club Admin."
                />
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {facultyAdvisors.map(renderMemberCard)}
                </div>
              )}
            </section>

            {/* 2. CURRENT EXECUTIVE COMMITTEE */}
            <section>
              <div className="mb-5 flex items-center gap-2.5">
                <Users className="h-5 w-5 text-cyan-700" />
                <h2 className="text-xl font-bold text-slate-900">
                  Current Executive Committee
                </h2>
              </div>

              {executiveCommittee.length === 0 ? (
                <EmptyState
                  icon={<Users className="h-6 w-6 text-cyan-600" />}
                  title="Current Executive Committee Roster Updating"
                  description="Active executive committee positions (President, Vice President, General Secretary, Treasurer, and Wing Leads) will appear here once entered via the Admin Panel."
                />
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {executiveCommittee.map(renderMemberCard)}
                </div>
              )}
            </section>

            {/* 3. PAST LEADERSHIP ARCHIVE */}
            <section>
              <div className="mb-5 flex items-center gap-2.5">
                <Award className="h-5 w-5 text-amber-600" />
                <h2 className="text-xl font-bold text-slate-900">
                  Documented Past Leadership
                </h2>
              </div>

              {pastLeadership.length === 0 ? (
                <EmptyState
                  icon={<Award className="h-6 w-6 text-amber-600" />}
                  title="No Past Leadership Records Found"
                  description="Historical committee leadership records will be archived here."
                />
              ) : (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {pastLeadership.map(renderMemberCard)}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </PageWrapper>
  );
};
