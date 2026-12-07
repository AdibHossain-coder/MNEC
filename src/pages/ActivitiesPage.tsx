import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  Layers,
  MapPin,
  Search,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatDate } from '../lib/utils';
import { PageWrapper } from '../components/layout/PageWrapper';
import { SectionHeader } from '../components/ui/SectionHeader';
import { EmptyState } from '../components/ui/EmptyState';
import type { ActivityCategory, ActivityItem } from '../types/database';

const ACTIVITY_CATEGORIES: Array<'All' | ActivityCategory> = [
  'All',
  'Competition',
  'Campus Event',
  'Workshop',
  'Seminar',
  'Industrial Visit',
  'Webinar',
  'Publication',
];

export const ActivitiesPage: React.FC = () => {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<'All' | ActivityCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadActivities = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('activities')
        .select('*')
        .order('event_date', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false });

      if (active) {
        if (!error && data) {
          setActivities(data as ActivityItem[]);
        }
        setLoading(false);
      }
    };

    loadActivities();
    return () => {
      active = false;
    };
  }, []);

  const filteredActivities = useMemo(() => {
    return activities.filter((item) => {
      const matchesCat =
        selectedCategory === 'All' || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.year_label.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [activities, selectedCategory, searchQuery]);

  return (
    <PageWrapper>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Archive & Programs"
          title="MNEC Activities, Competitions & Publications"
          description="Chronicle of technical workshops, nuclear accident case-study competitions, the Nuclear Marathon, expert webinars, industrial visits, and club publications."
        />

        {/* Category Tabs & Search */}
        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {ACTIVITY_CATEGORIES.map((category) => (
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
              placeholder="Search events or year..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Activities List */}
        <div className="mt-8">
          {loading ? (
            <div className="space-y-6">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : filteredActivities.length === 0 ? (
            <EmptyState
              icon={<Layers className="h-6 w-6 text-cyan-600" />}
              title="No Activities Match This Category"
              description="Try selecting another activity category or clearing your search query."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setSearchQuery('');
                  }}
                  className="rounded-lg bg-reactor-900 px-4 py-2 text-xs font-semibold text-white"
                >
                  Show All Activities
                </button>
              }
            />
          ) : (
            <div className="space-y-6">
              {filteredActivities.map((activity) => (
                <article
                  key={activity.id}
                  className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm transition hover:border-cyan-500/40"
                >
                  <div className="grid lg:grid-cols-12">
                    {activity.cover_image_url ? (
                      <div className="lg:col-span-4">
                        <img
                          src={activity.cover_image_url}
                          alt={activity.title}
                          className="h-full max-h-72 w-full object-cover lg:max-h-none"
                        />
                      </div>
                    ) : (
                      <div className="flex flex-col justify-between bg-reactor-900 p-6 text-white lg:col-span-3">
                        <div>
                          <span className="inline-block rounded-md bg-cyan-500/15 px-2.5 py-1 font-mono text-xs font-semibold text-cyan-300 ring-1 ring-inset ring-cyan-400/30">
                            {activity.category}
                          </span>
                          <p className="mt-4 font-display text-2xl font-bold text-white">
                            {activity.year_label}
                          </p>
                        </div>
                        <div className="mt-6 space-y-1.5 text-xs text-slate-300">
                          {activity.event_date && (
                            <p className="flex items-center gap-1.5">
                              <Calendar className="h-3.5 w-3.5 text-cyan-400" />
                              {formatDate(activity.event_date)}
                            </p>
                          )}
                          {activity.location && (
                            <p className="flex items-start gap-1.5">
                              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-400" />
                              <span>{activity.location}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    <div
                      className={`p-6 sm:p-8 ${
                        activity.cover_image_url ? 'lg:col-span-8' : 'lg:col-span-9'
                      }`}
                    >
                      {activity.cover_image_url && (
                        <div className="mb-3 flex flex-wrap items-center gap-3 text-xs">
                          <span className="rounded-md bg-reactor-900 px-2.5 py-1 font-mono font-semibold text-cyan-300">
                            {activity.category}
                          </span>
                          <span className="font-mono text-slate-500">{activity.year_label}</span>
                          {activity.location && (
                            <span className="inline-flex items-center gap-1 text-slate-500">
                              <MapPin className="h-3.5 w-3.5" />
                              {activity.location}
                            </span>
                          )}
                        </div>
                      )}

                      <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                        {activity.title}
                      </h2>

                      <p className="mt-2.5 text-sm font-medium text-slate-700">
                        {activity.summary}
                      </p>

                      <p className="mt-3 text-sm leading-relaxed text-slate-600">
                        {activity.description}
                      </p>

                      {activity.highlights && activity.highlights.length > 0 && (
                        <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                          <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-600">
                            Key Highlights &amp; Outcomes
                          </h3>
                          <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
                            {activity.highlights.map((highlight) => (
                              <li
                                key={highlight}
                                className="flex items-start gap-2 text-xs text-slate-700"
                              >
                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-600" />
                                <span>{highlight}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {activity.external_link && (
                        <div className="mt-4">
                          <a
                            href={activity.external_link}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-700 hover:text-cyan-800"
                          >
                            View Event Reference / Publication
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      )}
                    </div>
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
