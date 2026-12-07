import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Autoplay, Navigation, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import {
  ArrowRight,
  Atom,
  Award,
  BookOpen,
  Building2,
  Calendar,
  CheckCircle2,
  Compass,
  Cpu,
  FileText,
  FlaskConical,
  Globe2,
  GraduationCap,
  Layers,
  MapPin,
  Newspaper,
  SearchCheck,
  ShieldAlert,
  Sparkles,
  Users,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { estimateReadTime, fetchAuthorMap, formatDate } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { PageWrapper } from '../components/layout/PageWrapper';
import { EmptyState } from '../components/ui/EmptyState';
import type {
  ActivityItem,
  Article,
  MembershipVerificationResult,
  NewsItem,
  PublicAuthorProfile,
} from '../types/database';

const CLUB_PILLARS = [
  {
    icon: Cpu,
    title: 'Technical Workshops & Software Training',
    description:
      'Hands-on sessions covering computational and simulation tools used in nuclear engineering, reactor analysis, CAD modeling, and scientific computing.',
  },
  {
    icon: Building2,
    title: 'Seminars & Industry Talks',
    description:
      'Guest lectures featuring nuclear scientists, engineers, and faculty discussing power plant operations (including Rooppur NPP), nuclear safety, and research.',
  },
  {
    icon: Award,
    title: 'Competitions & Innovation Showcases',
    description:
      'Intra-university and national engineering challenges, case-study competitions, technical quizzes, and project exhibitions in energy and radiation applications.',
  },
  {
    icon: Compass,
    title: 'Industrial Visits & Field Tours',
    description:
      'Organized study tours to research reactors, atomic energy establishments (BAEC/AERE), and national scientific facilities for operational exposure.',
  },
  {
    icon: Globe2,
    title: 'Research & Global Collaboration',
    description:
      'Supporting student participation in national and international forums alongside youth networks such as the Bangladesh Youth Nuclear Congress (BYNC).',
  },
];

const MILESTONES = [
  {
    metric: '2014 / 2015',
    label: 'MIST NSE Raised & Launched',
    detail: 'Raised in 2014; maiden batch of 40 B.Sc. students began 5 Feb 2015, postgraduate Oct 2015.',
  },
  {
    metric: '2022 – 2023',
    label: 'MNEC Journey Established',
    detail: 'Early competitions & quizzes launched in 2022; formal club journey under Dept. of NSE in 2023.',
  },
  {
    metric: '4 Academic Tracks',
    label: 'Degree & Short Programs',
    detail: 'B.Sc. in NE, M.Sc. & M.Engg. in NSE, Ph.D. in NSE, plus 1–4 week specialized short courses.',
  },
  {
    metric: 'National Scope',
    label: 'Industry & Research Ecosystem',
    detail: 'Connected with Rooppur Nuclear Power Plant, BAEC, AERE, and medical/industrial facilities.',
  },
];

export const HomePage: React.FC = () => {
  const { user, profile } = useAuth();
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [latestNews, setLatestNews] = useState<NewsItem[]>([]);
  const [latestArticles, setLatestArticles] = useState<Article[]>([]);
  const [authors, setAuthors] = useState<Record<string, PublicAuthorProfile>>({});
  const [loadingData, setLoadingData] = useState(true);

  // Membership ID quick verifier state
  const [membershipInput, setMembershipInput] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<MembershipVerificationResult | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadHomeContent = async () => {
      setLoadingData(true);
      try {
        const [activitiesRes, newsRes, articlesRes] = await Promise.all([
          supabase
            .from('activities')
            .select('*')
            .order('is_featured', { ascending: false })
            .order('event_date', { ascending: false, nullsFirst: false })
            .limit(6),
          supabase
            .from('news')
            .select('*')
            .order('published_at', { ascending: false })
            .limit(3),
          supabase
            .from('articles')
            .select('*')
            .eq('status', 'approved')
            .order('published_at', { ascending: false, nullsFirst: false })
            .limit(3),
        ]);

        if (!active) return;

        const fetchedActivities = (activitiesRes.data as ActivityItem[]) || [];
        const fetchedNews = (newsRes.data as NewsItem[]) || [];
        const fetchedArticles = (articlesRes.data as Article[]) || [];

        setActivities(fetchedActivities);
        setLatestNews(fetchedNews);
        setLatestArticles(fetchedArticles);

        if (fetchedArticles.length > 0) {
          const authorMap = await fetchAuthorMap(fetchedArticles.map((a) => a.author_id));
          if (active) setAuthors(authorMap);
        }
      } finally {
        if (active) setLoadingData(false);
      }
    };

    loadHomeContent();
    return () => {
      active = false;
    };
  }, []);

  const handleVerifyMembership = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyError(null);
    setVerifyResult(null);

    const cleaned = membershipInput.trim().toUpperCase();
    if (!cleaned) {
      setVerifyError('Please enter your official MNEC Membership Number (e.g., MNEC-2026-001).');
      return;
    }

    setVerifying(true);
    try {
      const { data, error } = await supabase.rpc('verify_membership_number', {
        p_membership_number: cleaned,
      });

      if (error) {
        setVerifyError(error.message);
      } else {
        setVerifyResult(data as MembershipVerificationResult);
      }
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'Unable to verify membership ID.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <PageWrapper>
      {/* 1. HERO BANNER */}
      <section className="relative overflow-hidden bg-reactor-950 text-white">
        <div className="bg-atomic-grid absolute inset-0 opacity-60" />
        <div
          className="pointer-events-none absolute -top-24 right-0 h-96 w-96 rounded-full bg-cyan-500/10 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute bottom-0 left-12 h-72 w-72 rounded-full bg-amber-500/10 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-3.5 py-1.5">
                <Atom className="h-4 w-4 text-cyan-400" />
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-300">
                  Motto: “Nuclear for Peace”
                </span>
                <span className="text-slate-600">|</span>
                <span className="text-xs text-slate-300">Dept. of NSE, MIST</span>
              </div>

              <h1 className="mt-6 font-display text-3xl font-bold leading-tight tracking-tight text-white sm:text-5xl">
                Advancing Nuclear Science, Engineering, and Innovation at MIST.
              </h1>

              <p className="mt-4 font-display text-lg font-medium text-cyan-300 sm:text-xl">
                Bridging Classroom Theory with Next-Generation Nuclear Technology.
              </p>

              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300">
                The <strong className="font-semibold text-white">MIST Nuclear Engineering Club (MNEC)</strong> is
                the official student-led academic and professional society of the Department of
                Nuclear Science and Engineering (NSE) at the Military Institute of Science and
                Technology (MIST), Mirpur Cantonment, Dhaka. We demystify nuclear science and
                champion peaceful applications across clean energy, reactor physics, medical
                physics, and radiation protection.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/articles"
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan-500 px-5 py-3 text-sm font-semibold text-reactor-950 shadow-lg shadow-cyan-500/20 transition hover:bg-cyan-400"
                >
                  <BookOpen className="h-4 w-4" />
                  Read Technical Articles
                  <ArrowRight className="h-4 w-4" />
                </Link>

                {!user ? (
                  <a
                    href="#verify-membership"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-reactor-900/90 px-5 py-3 text-sm font-semibold text-white transition hover:border-cyan-400/50 hover:text-cyan-300"
                  >
                    <SearchCheck className="h-4 w-4 text-amber-400" />
                    Verify Membership ID
                  </a>
                ) : (
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-reactor-900/90 px-5 py-3 text-sm font-semibold text-white transition hover:border-cyan-400/50 hover:text-cyan-300"
                  >
                    <Sparkles className="h-4 w-4 text-cyan-400" />
                    Open Member Hub ({profile?.membership_number})
                  </Link>
                )}
              </div>
            </div>

            {/* Right Technical Summary Card */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-slate-800 bg-reactor-900/90 p-6 shadow-2xl backdrop-blur">
                <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                  <div>
                    <span className="font-mono text-xs uppercase tracking-wider text-cyan-400">
                      Institutional Profile
                    </span>
                    <h2 className="mt-0.5 text-lg font-bold text-white">
                      MIST Nuclear Engineering Club
                    </h2>
                  </div>
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/10 ring-1 ring-cyan-400/30">
                    <FlaskConical className="h-6 w-6 text-cyan-400" />
                  </div>
                </div>

                <dl className="mt-5 space-y-4 text-sm">
                  <div>
                    <dt className="font-mono text-xs uppercase tracking-wider text-slate-400">
                      Host Institution
                    </dt>
                    <dd className="mt-1 font-medium text-slate-100">
                      Military Institute of Science and Technology (MIST), Mirpur Cantonment, Dhaka
                    </dd>
                  </div>

                  <div>
                    <dt className="font-mono text-xs uppercase tracking-wider text-slate-400">
                      Parent Academic Department
                    </dt>
                    <dd className="mt-1 font-medium text-slate-100">
                      Department of Nuclear Science and Engineering (NSE)
                    </dd>
                  </div>

                  <div>
                    <dt className="font-mono text-xs uppercase tracking-wider text-slate-400">
                      Core Focus Domains
                    </dt>
                    <dd className="mt-1.5 flex flex-wrap gap-1.5">
                      {[
                        'Clean Nuclear Power',
                        'Reactor Physics',
                        'Medical Diagnostics & Therapy',
                        'Radiation Protection',
                        'Nuclear Security & Safeguards',
                      ].map((domain) => (
                        <span
                          key={domain}
                          className="rounded-md border border-slate-700/80 bg-slate-800/80 px-2.5 py-1 text-xs text-cyan-200"
                        >
                          {domain}
                        </span>
                      ))}
                    </dd>
                  </div>
                </dl>

                <div className="mt-6 border-t border-slate-800 pt-4">
                  <Link
                    to="/about"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-cyan-400 hover:text-cyan-300"
                  >
                    Explore Department &amp; Club Mission
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Key Department & Club Milestones Strip */}
          <div className="mt-14 grid gap-4 border-t border-slate-800/90 pt-10 sm:grid-cols-2 lg:grid-cols-4">
            {MILESTONES.map((item, idx) => (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: idx * 0.06 }}
                className="rounded-xl border border-slate-800 bg-reactor-900/70 p-4"
              >
                <span className="font-mono text-lg font-bold text-cyan-400">{item.metric}</span>
                <h3 className="mt-1 text-sm font-semibold text-white">{item.label}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-400">{item.detail}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. FIVE CORE PILLARS */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-3xl">
          <span className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-700">
            Academic &amp; Professional Mandate
          </span>
          <h2 className="mt-1.5 text-2xl font-bold text-slate-900 sm:text-3xl">
            Key Activities &amp; Engineering Pillars
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            Operating under the supervision of MIST’s Department of NSE, MNEC equips students with
            practical skills beyond the core curriculum and connects cohorts with Bangladesh’s
            nuclear energy and research institutions.
          </p>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {CLUB_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-cyan-500/40 hover:shadow-md"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-reactor-900 text-cyan-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{pillar.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{pillar.description}</p>
              </div>
            );
          })}

          {/* Why Join MNEC Summary Card */}
          <div className="rounded-2xl border border-cyan-500/30 bg-reactor-900 p-6 text-white shadow-sm">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400">
              <GraduationCap className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-white">Why Join MNEC?</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-300">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <span>Build practical simulation &amp; technical skills beyond the NSE curriculum.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <span>Network with alumni, faculty, and professionals in Bangladesh’s nuclear sector.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-cyan-400" />
                <span>Collaborate on team research, publications, and national competitions.</span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 3. FEATURED ACTIVITIES CAROUSEL (SWIPER.JS) */}
      <section className="border-y border-slate-200 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-cyan-700">
                Documented Initiatives &amp; Events
              </span>
              <h2 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
                Featured Club Activities
              </h2>
            </div>
            <Link
              to="/activities"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-700 hover:text-cyan-800"
            >
              View Full Activities Archive
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-8">
            {loadingData ? (
              <div className="grid gap-6 md:grid-cols-3">
                {[1, 2, 3].map((n) => (
                  <div
                    key={n}
                    className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-slate-100"
                  />
                ))}
              </div>
            ) : activities.length === 0 ? (
              <EmptyState
                icon={<Layers className="h-6 w-6 text-cyan-600" />}
                title="No Activities Published Yet"
                description="Documented workshops, competitions, and seminars will appear here once added by the MNEC Executive Committee."
              />
            ) : (
              <Swiper
                modules={[Navigation, Pagination, Autoplay]}
                spaceBetween={24}
                slidesPerView={1}
                navigation
                pagination={{ clickable: true }}
                autoplay={{ delay: 5500, disableOnInteraction: true }}
                breakpoints={{
                  768: { slidesPerView: 2 },
                  1024: { slidesPerView: 3 },
                }}
                className="pb-12"
              >
                {activities.map((activity) => (
                  <SwiperSlide key={activity.id} className="h-auto">
                    <article className="flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-slate-50/70 p-6 transition hover:border-cyan-500/40 hover:bg-white hover:shadow-md">
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="rounded-md bg-reactor-900 px-2.5 py-1 font-mono text-xs font-medium text-cyan-300">
                            {activity.category}
                          </span>
                          <span className="font-mono text-xs text-slate-500">
                            {activity.year_label}
                          </span>
                        </div>

                        <h3 className="mt-4 text-lg font-bold leading-snug text-slate-900">
                          {activity.title}
                        </h3>

                        <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                          {activity.summary}
                        </p>

                        {activity.highlights && activity.highlights.length > 0 && (
                          <ul className="mt-4 space-y-1.5 border-t border-slate-200/80 pt-3 text-xs text-slate-700">
                            {activity.highlights.slice(0, 2).map((point) => (
                              <li key={point} className="flex items-start gap-1.5">
                                <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-600" />
                                <span>{point}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="mt-5 flex items-center justify-between border-t border-slate-200 pt-3 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="h-3.5 w-3.5 text-slate-400" />
                          {activity.location || 'MIST Campus'}
                        </span>
                        <Link
                          to="/activities"
                          className="font-semibold text-cyan-700 hover:text-cyan-800"
                        >
                          Details →
                        </Link>
                      </div>
                    </article>
                  </SwiperSlide>
                ))}
              </Swiper>
            )}
          </div>
        </div>
      </section>

      {/* 4. LATEST NEWS & APPROVED TECHNICAL ARTICLES PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2">
          {/* Left: Official News */}
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2.5">
                <Newspaper className="h-5 w-5 text-cyan-700" />
                <h2 className="text-xl font-bold text-slate-900">Official Club News</h2>
              </div>
              <Link
                to="/news"
                className="text-sm font-semibold text-cyan-700 hover:text-cyan-800"
              >
                All News →
              </Link>
            </div>

            <div className="mt-5 space-y-4">
              {loadingData ? (
                <div className="h-48 animate-pulse rounded-2xl bg-slate-200/70" />
              ) : latestNews.length === 0 ? (
                <EmptyState
                  icon={<Newspaper className="h-6 w-6 text-cyan-600" />}
                  title="No News Announcements Yet"
                  description="Official notices from MNEC and the Department of NSE will be posted here."
                />
              ) : (
                latestNews.map((item) => (
                  <Link
                    key={item.id}
                    to={`/news/${item.slug}`}
                    className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-cyan-500/40 hover:shadow-md"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="rounded-md bg-cyan-50 px-2.5 py-0.5 font-mono font-medium text-cyan-800">
                        {item.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-slate-500">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(item.published_at)}
                      </span>
                    </div>
                    <h3 className="mt-2.5 text-base font-bold text-slate-900 hover:text-cyan-800">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{item.summary}</p>
                  </Link>
                ))
              )}
            </div>
          </div>

          {/* Right: Approved Member Articles */}
          <div>
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div className="flex items-center gap-2.5">
                <FileText className="h-5 w-5 text-amber-600" />
                <h2 className="text-xl font-bold text-slate-900">
                  Approved Technical Articles
                </h2>
              </div>
              <Link
                to="/articles"
                className="text-sm font-semibold text-cyan-700 hover:text-cyan-800"
              >
                All Articles →
              </Link>
            </div>

            <div className="mt-5 space-y-4">
              {loadingData ? (
                <div className="h-48 animate-pulse rounded-2xl bg-slate-200/70" />
              ) : latestArticles.length === 0 ? (
                <EmptyState
                  icon={<FileText className="h-6 w-6 text-amber-600" />}
                  title="Awaiting First Peer-Reviewed Member Articles"
                  description="Registered MNEC members can submit nuclear engineering explainers, reactor physics notes, and research summaries via the Member Hub."
                  action={
                    <Link
                      to={user ? '/dashboard' : '/auth'}
                      className="rounded-lg bg-reactor-900 px-4 py-2 text-xs font-semibold text-white hover:bg-reactor-800"
                    >
                      {user ? 'Write an Article' : 'Member Login to Contribute'}
                    </Link>
                  }
                />
              ) : (
                latestArticles.map((article) => {
                  const author = authors[article.author_id];
                  return (
                    <Link
                      key={article.id}
                      to={`/articles/${article.slug}`}
                      className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-cyan-500/40 hover:shadow-md"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="rounded-md bg-amber-50 px-2.5 py-0.5 font-mono font-medium text-amber-800">
                          {article.category}
                        </span>
                        <span className="font-mono text-slate-500">
                          {estimateReadTime(article.body)}
                        </span>
                      </div>
                      <h3 className="mt-2.5 text-base font-bold text-slate-900 hover:text-cyan-800">
                        {article.title}
                      </h3>
                      <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
                        {article.excerpt}
                      </p>
                      <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                        <span>
                          By{' '}
                          <strong className="font-medium text-slate-700">
                            {author?.full_name || 'MNEC Member'}
                          </strong>
                          {author?.batch ? ` (${author.batch})` : ''}
                        </span>
                        <span>{formatDate(article.published_at || article.created_at)}</span>
                      </div>
                    </Link>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      {/* 5. OFFLINE-TO-ONLINE MEMBERSHIP VERIFICATION CTA */}
      <section id="verify-membership" className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-reactor-900 text-white shadow-xl">
          <div className="grid gap-8 p-8 sm:p-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-300 ring-1 ring-inset ring-amber-400/30">
                <Users className="h-3.5 w-3.5" />
                Offline-to-Online Member Verification
              </div>
              <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
                Have an Official MNEC Membership Number?
              </h2>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base">
                Students who complete offline club registration receive an official{' '}
                <code className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-xs text-cyan-300">
                  MNEC-YYYY-XXX
                </code>{' '}
                membership ID from the Executive Committee. Verify your ID below to activate your
                digital Member Hub, publish articles, and unlock gated NSE course resources.
              </p>
            </div>

            <div className="lg:col-span-5">
              <form
                onSubmit={handleVerifyMembership}
                className="rounded-2xl border border-slate-700/80 bg-reactor-950/90 p-5"
              >
                <label
                  htmlFor="membership-check-input"
                  className="block font-mono text-xs font-semibold uppercase tracking-wider text-slate-300"
                >
                  Check Membership Registry
                </label>
                <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
                  <input
                    id="membership-check-input"
                    type="text"
                    value={membershipInput}
                    onChange={(e) => setMembershipInput(e.target.value)}
                    placeholder="e.g., MNEC-2026-001"
                    className="w-full rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2.5 font-mono text-sm uppercase text-white placeholder:normal-case placeholder:text-slate-500 focus:border-cyan-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={verifying}
                    className="shrink-0 rounded-xl bg-cyan-500 px-4 py-2.5 text-sm font-semibold text-reactor-950 transition hover:bg-cyan-400 disabled:opacity-60"
                  >
                    {verifying ? 'Checking...' : 'Verify ID'}
                  </button>
                </div>

                {verifyError && (
                  <p className="mt-3 flex items-start gap-2 rounded-lg bg-rose-500/10 p-2.5 text-xs text-rose-300">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{verifyError}</span>
                  </p>
                )}

                {verifyResult && (
                  <div
                    className={`mt-3 rounded-xl border p-3 text-xs ${
                      verifyResult.valid && !verifyResult.claimed
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                        : verifyResult.valid && verifyResult.claimed
                          ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-200'
                          : 'border-amber-500/40 bg-amber-500/10 text-amber-200'
                    }`}
                  >
                    <p className="font-medium">{verifyResult.message}</p>
                    {verifyResult.valid && !verifyResult.claimed && (
                      <Link
                        to={`/auth?mode=register&id=${encodeURIComponent(
                          membershipInput.trim().toUpperCase()
                        )}`}
                        className="mt-2 inline-flex items-center gap-1 font-semibold text-white underline decoration-cyan-400 underline-offset-2"
                      >
                        Proceed to Online Account Activation →
                      </Link>
                    )}
                    {verifyResult.valid && verifyResult.claimed && (
                      <Link
                        to="/auth?mode=login"
                        className="mt-2 inline-flex items-center gap-1 font-semibold text-white underline decoration-cyan-400 underline-offset-2"
                      >
                        Sign in to Member Hub →
                      </Link>
                    )}
                  </div>
                )}
              </form>
            </div>
          </div>
        </div>
      </section>
    </PageWrapper>
  );
};
