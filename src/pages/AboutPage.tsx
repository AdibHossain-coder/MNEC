import React, { useEffect, useState } from 'react';
import {
  Atom,
  BookOpen,
  Building2,
  CheckCircle2,
  Compass,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
  ShieldCheck,
  Target,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { PageWrapper } from '../components/layout/PageWrapper';
import { SectionHeader } from '../components/ui/SectionHeader';
import type { AboutSection } from '../types/database';

interface PillarEntry {
  pillar: string;
  detail: string;
}

export const AboutPage: React.FC = () => {
  const [sections, setSections] = useState<Record<string, AboutSection>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadAbout = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('about_sections')
        .select('*')
        .order('display_order', { ascending: true });

      if (active) {
        if (!error && data) {
          const mapped = (data as AboutSection[]).reduce<Record<string, AboutSection>>(
            (acc, item) => {
              acc[item.section_key] = item;
              return acc;
            },
            {}
          );
          setSections(mapped);
        }
        setLoading(false);
      }
    };

    loadAbout();
    return () => {
      active = false;
    };
  }, []);

  const overview = sections.club_overview;
  const purposes = sections.core_purposes;
  const department = sections.department_nse;
  const contacts = sections.official_contacts;

  const overviewBullets = Array.isArray(overview?.bullet_items)
    ? (overview.bullet_items as string[])
    : [
        'Advancing Nuclear Science, Engineering, and Innovation at MIST.',
        'Bridging Classroom Theory with Next-Generation Nuclear Technology.',
        'Build practical skills beyond the core NSE curriculum.',
        "Network with alumni, faculty, and professionals in Bangladesh's energy and research sectors.",
        'Collaborate on team research projects, technical publications, and national competitions.',
      ];

  const pillarEntries: PillarEntry[] = Array.isArray(purposes?.bullet_items)
    ? (purposes.bullet_items as PillarEntry[])
    : [
        {
          pillar: 'Technical Workshops & Software Training',
          detail:
            'Hands-on sessions covering essential computational and simulation tools used in nuclear engineering, reactor analysis, CAD modeling, and scientific computing.',
        },
        {
          pillar: 'Seminars & Industry Talks',
          detail:
            'Guest lectures featuring nuclear scientists, engineers, and faculty discussing power plant operations (such as the Rooppur Nuclear Power Plant project), nuclear safety, and emerging research trends.',
        },
        {
          pillar: 'Competitions & Innovation Showcases',
          detail:
            'Intra-university and national engineering challenges, poster presentations, technical quizzes, and project exhibitions encouraging creative problem-solving in energy and radiation applications.',
        },
        {
          pillar: 'Industrial Visits & Field Tours',
          detail:
            'Organized study tours to research reactors, atomic energy establishments, and national scientific facilities to give students direct exposure to operational nuclear infrastructure.',
        },
        {
          pillar: 'Research & Global Collaboration',
          detail:
            'Supporting student participation in national and international forums, including youth initiatives alongside organizations like the Bangladesh Youth Nuclear Congress (BYNC).',
        },
      ];

  const departmentPrograms = Array.isArray(department?.bullet_items)
    ? (department.bullet_items as string[])
    : [
        'B.Sc. in Nuclear Engineering (NE)',
        'M.Sc. and M.Engg. in Nuclear Science and Engineering (NSE)',
        'Ph.D. in Nuclear Science and Engineering (NSE)',
        '1–4 Week Specialized Short Courses',
      ];

  const deptMeta = (department?.metadata || {}) as Record<string, string>;
  const contactMeta = (contacts?.metadata || {}) as Record<string, string>;

  return (
    <PageWrapper>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Nuclear for Peace"
          title="About MIST Nuclear Engineering Club (MNEC)"
          description="Official student-led academic and professional society operating under the supervision of the Department of Nuclear Science and Engineering (NSE) at the Military Institute of Science and Technology (MIST)."
        />

        {loading ? (
          <div className="mt-8 space-y-6">
            <div className="h-56 animate-pulse rounded-2xl bg-white" />
            <div className="h-56 animate-pulse rounded-2xl bg-white" />
          </div>
        ) : (
          <div className="mt-10 space-y-12">
            {/* 1. CLUB MISSION & OVERVIEW */}
            <section className="grid gap-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10 lg:grid-cols-12">
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded-full bg-cyan-50 px-3 py-1 font-mono text-xs font-semibold text-cyan-800">
                  <Atom className="h-3.5 w-3.5 text-cyan-600" />
                  Official Motto: “Nuclear for Peace”
                </div>
                <h2 className="mt-4 text-2xl font-bold text-slate-900">
                  {overview?.title || 'Club Identity & Mission'}
                </h2>
                <p className="mt-4 text-base leading-relaxed text-slate-700">
                  {overview?.body ||
                    'The MIST Nuclear Engineering Club (MNEC) is the official student-led academic and professional society of the Department of Nuclear Science and Engineering (NSE) at the Military Institute of Science and Technology (MIST). Established to foster curiosity, technical excellence, and collaboration, MNEC connects aspiring nuclear engineers with industry leaders, researchers, and global nuclear youth networks.'}
                </p>

                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <span className="font-mono text-xs uppercase tracking-wider text-slate-500">
                      Early Initiatives
                    </span>
                    <p className="mt-1 font-display text-lg font-bold text-slate-900">
                      Documented since 2022
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Competitions, quizzes, webinars, and leadership records across 2022–2023.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <span className="font-mono text-xs uppercase tracking-wider text-slate-500">
                      Departmental Supervision
                    </span>
                    <p className="mt-1 font-display text-lg font-bold text-slate-900">
                      Formal Journey (2023)
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Operating under MIST’s Department of Nuclear Science &amp; Engineering.
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl bg-reactor-900 p-6 text-white lg:col-span-5">
                <h3 className="font-display text-lg font-bold text-cyan-300">
                  Core Objectives &amp; Student Value
                </h3>
                <ul className="mt-4 space-y-3 text-sm text-slate-200">
                  {overviewBullets.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* 2. STATED PURPOSES & FIVE PILLARS */}
            <section>
              <div className="max-w-3xl">
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-700">
                  Peaceful Nuclear Applications
                </span>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">
                  {purposes?.title || 'Core Purposes & Activity Pillars'}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                  {purposes?.body ||
                    'MNEC encourages students to explore nuclear energy and nuclear science & engineering while spreading verified knowledge of peaceful applications—power generation, medical diagnostics/therapy, industrial and agricultural applications, radiation protection, and nuclear security/safeguards.'}
                </p>
              </div>

              <div className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {pillarEntries.map((entry, idx) => (
                  <div
                    key={entry.pillar || idx}
                    className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <span className="font-mono text-xs font-semibold text-cyan-700">
                      0{idx + 1}
                    </span>
                    <h3 className="mt-2 text-lg font-bold text-slate-900">{entry.pillar}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">{entry.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* 3. DEPARTMENT OF NUCLEAR SCIENCE & ENGINEERING (NSE), MIST */}
            <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
              <div className="bg-reactor-900 px-6 py-8 text-white sm:px-10">
                <div className="flex items-center gap-2.5 text-cyan-400">
                  <Building2 className="h-5 w-5" />
                  <span className="font-mono text-xs font-semibold uppercase tracking-widest">
                    Academic Foundation
                  </span>
                </div>
                <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                  {department?.title ||
                    'Department of Nuclear Science & Engineering (NSE), MIST'}
                </h2>
                <p className="mt-3 max-w-3xl text-sm leading-relaxed text-slate-300 sm:text-base">
                  {department?.body ||
                    'The NSE Department at MIST was raised in 2014, with its first academic session starting on 5 February 2015 (40 undergraduate students in the maiden batch), followed by postgraduate programs (M.Sc., M.Engg., Ph.D.) starting in the October 2015 session.'}
                </p>
              </div>

              <div className="grid gap-8 p-6 sm:p-10 lg:grid-cols-12">
                {/* Vision & Mission */}
                <div className="space-y-5 lg:col-span-7">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <div className="flex items-center gap-2 text-cyan-800">
                      <Compass className="h-5 w-5" />
                      <h3 className="font-bold">Departmental Vision</h3>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">
                      {deptMeta.vision ||
                        'To create skilled and competent professionals in the field of Nuclear Engineering with high morals to meet national and global needs through creative research and innovations.'}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
                    <div className="flex items-center gap-2 text-cyan-800">
                      <Target className="h-5 w-5" />
                      <h3 className="font-bold">Departmental Mission</h3>
                    </div>
                    <ol className="mt-2 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-slate-700">
                      <li>
                        {deptMeta.mission_1 ||
                          'Provide advanced Nuclear Engineering knowledge and learning through quality education and research.'}
                      </li>
                      <li>
                        {deptMeta.mission_2 ||
                          'Discover, demonstrate, and secure innovative nuclear technology-aided solutions and critical infrastructure.'}
                      </li>
                    </ol>
                  </div>

                  <div className="rounded-2xl border border-amber-500/30 bg-amber-50/60 p-5">
                    <div className="flex items-center gap-2 text-amber-900">
                      <ShieldCheck className="h-5 w-5 text-amber-700" />
                      <h3 className="font-bold">National Industry &amp; Institutional Ecosystem</h3>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">
                      Connects MIST students with Bangladesh’s flagship nuclear infrastructure and
                      scientific organizations, including the{' '}
                      <strong>Rooppur Nuclear Power Plant</strong>,{' '}
                      <strong>Bangladesh Atomic Energy Commission (BAEC)</strong>,{' '}
                      <strong>Atomic Energy Research Establishment (AERE)</strong>, and nuclear
                      medicine and industrial facilities.
                    </p>
                  </div>
                </div>

                {/* Programs Offered */}
                <div className="lg:col-span-5">
                  <div className="h-full rounded-2xl border border-slate-200 bg-slate-50 p-6">
                    <div className="flex items-center gap-2 text-slate-900">
                      <GraduationCap className="h-5 w-5 text-cyan-700" />
                      <h3 className="text-lg font-bold">Programs Offered by NSE</h3>
                    </div>
                    <ul className="mt-4 space-y-3">
                      {departmentPrograms.map((program) => (
                        <li
                          key={program}
                          className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800"
                        >
                          <BookOpen className="h-4 w-4 shrink-0 text-cyan-600" />
                          <span>{program}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="mt-6 border-t border-slate-200 pt-4 text-xs text-slate-600 space-y-1">
                      <p>
                        <strong>Maiden Undergraduate Session:</strong>{' '}
                        {deptMeta.maiden_session || '5 February 2015 (40 students)'}
                      </p>
                      <p>
                        <strong>Postgraduate Launch:</strong>{' '}
                        {deptMeta.postgraduate_launch || 'October 2015'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* 4. OFFICIAL CONTACTS & LINKS */}
            <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
              <h2 className="text-2xl font-bold text-slate-900">
                {contacts?.title || 'Official Contacts & Institutional Links'}
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                {contacts?.body ||
                  'Connect directly with the MIST Nuclear Engineering Club and the Department of Nuclear Science & Engineering.'}
              </p>

              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <Mail className="h-5 w-5 text-cyan-700" />
                  <h3 className="mt-3 text-xs font-mono uppercase tracking-wider text-slate-500">
                    Official Club Email
                  </h3>
                  <a
                    href={`mailto:${contactMeta.email || 'mnec@mist.ac.bd'}`}
                    className="mt-1 block text-sm font-semibold text-slate-900 hover:text-cyan-700"
                  >
                    {contactMeta.email || 'mnec@mist.ac.bd'}
                  </a>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <MapPin className="h-5 w-5 text-cyan-700" />
                  <h3 className="mt-3 text-xs font-mono uppercase tracking-wider text-slate-500">
                    Campus Location
                  </h3>
                  <p className="mt-1 text-sm font-medium text-slate-800">
                    {contactMeta.address ||
                      'Dept. of NSE, MIST, Mirpur Cantonment, Dhaka, Bangladesh'}
                  </p>
                </div>

                <a
                  href={
                    contactMeta.department_url ||
                    'https://mist.ac.bd/department/nuclear_science_and_engineering/home/11'
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="group rounded-2xl border border-slate-200 bg-slate-50 p-4 transition hover:border-cyan-500/50 hover:bg-white"
                >
                  <ExternalLink className="h-5 w-5 text-cyan-700" />
                  <h3 className="mt-3 text-xs font-mono uppercase tracking-wider text-slate-500">
                    Department Portal
                  </h3>
                  <p className="mt-1 text-sm font-semibold text-slate-900 group-hover:text-cyan-700">
                    MIST NSE Department Website →
                  </p>
                </a>

                <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <h3 className="text-xs font-mono uppercase tracking-wider text-slate-500">
                    Official Channels
                  </h3>
                  <a
                    href={
                      contactMeta.club_directory_url ||
                      'https://mist.ac.bd/page/nuclear-engineering-club'
                    }
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between text-sm font-semibold text-slate-900 hover:text-cyan-700"
                  >
                    <span>MIST Club Directory</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                  <a
                    href={contactMeta.facebook_url || 'https://www.facebook.com/mistnuclearclub/'}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center justify-between text-sm font-semibold text-slate-900 hover:text-cyan-700"
                  >
                    <span>MNEC Facebook Page</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            </section>
          </div>
        )}
      </div>
    </PageWrapper>
  );
};
