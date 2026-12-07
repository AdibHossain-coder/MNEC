import React, { useEffect, useMemo, useState } from 'react';
import { Swiper, SwiperSlide } from 'swiper/react';
import { Navigation, Pagination } from 'swiper/modules';
import 'swiper/css';
import 'swiper/css/navigation';
import 'swiper/css/pagination';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { PageWrapper } from '../components/layout/PageWrapper';
import { SectionHeader } from '../components/ui/SectionHeader';
import { EmptyState } from '../components/ui/EmptyState';
import type { GalleryPhoto } from '../types/database';

export const GalleryPage: React.FC = () => {
  const [photos, setPhotos] = useState<GalleryPhoto[]>([]);
  const [selectedYear, setSelectedYear] = useState<string>('All');
  const [selectedEvent, setSelectedEvent] = useState<string>('All');
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const loadGallery = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from('gallery')
        .select('*')
        .order('event_year', { ascending: false })
        .order('display_order', { ascending: true });

      if (active) {
        if (!error && data) {
          setPhotos(data as GalleryPhoto[]);
        }
        setLoading(false);
      }
    };

    loadGallery();
    return () => {
      active = false;
    };
  }, []);

  const years = useMemo(() => {
    const unique = Array.from(new Set(photos.map((p) => String(p.event_year)))).sort(
      (a, b) => Number(b) - Number(a)
    );
    return ['All', ...unique];
  }, [photos]);

  const events = useMemo(() => {
    const scoped =
      selectedYear === 'All'
        ? photos
        : photos.filter((p) => String(p.event_year) === selectedYear);
    const unique = Array.from(new Set(scoped.map((p) => p.event_name)));
    return ['All', ...unique];
  }, [photos, selectedYear]);

  const filteredPhotos = useMemo(() => {
    return photos.filter((p) => {
      const matchesYear = selectedYear === 'All' || String(p.event_year) === selectedYear;
      const matchesEvent = selectedEvent === 'All' || p.event_name === selectedEvent;
      return matchesYear && matchesEvent;
    });
  }, [photos, selectedYear, selectedEvent]);

  // Keyboard navigation for fullscreen lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight') {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % filteredPhotos.length
        );
      } else if (e.key === 'ArrowLeft') {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + filteredPhotos.length) % filteredPhotos.length
        );
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lightboxIndex, filteredPhotos.length]);

  const activePhoto =
    lightboxIndex !== null && filteredPhotos[lightboxIndex]
      ? filteredPhotos[lightboxIndex]
      : null;

  return (
    <PageWrapper>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Visual Chronicle"
          title="MNEC Event & Campus Photo Gallery"
          description="Photographs from workshops, seminars, industrial visits, the Nuclear Marathon, and MIST NSE campus programs."
        />

        {loading ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white"
              />
            ))}
          </div>
        ) : photos.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={<Camera className="h-6 w-6 text-cyan-600" />}
              title="Event Photo Gallery Ready for Media Uploads"
              description="Photographs from MNEC seminars, workshops, industrial visits, and competitions will appear here once uploaded by the Club Admin."
            />
          </div>
        ) : (
          <div className="mt-8 space-y-10">
            {/* Year & Event Filter Controls */}
            <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-semibold uppercase text-slate-500">
                  Year:
                </span>
                {years.map((year) => (
                  <button
                    key={year}
                    type="button"
                    onClick={() => {
                      setSelectedYear(year);
                      setSelectedEvent('All');
                    }}
                    className={`rounded-lg px-3 py-1 font-mono text-xs font-semibold transition ${
                      selectedYear === year
                        ? 'bg-reactor-900 text-cyan-300'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {year}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2">
                <label
                  htmlFor="gallery-event-select"
                  className="font-mono text-xs font-semibold uppercase text-slate-500"
                >
                  Event:
                </label>
                <select
                  id="gallery-event-select"
                  value={selectedEvent}
                  onChange={(e) => setSelectedEvent(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-cyan-500 focus:outline-none"
                >
                  {events.map((ev) => (
                    <option key={ev} value={ev}>
                      {ev === 'All' ? 'All Events' : ev}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Swiper Showcase Carousel */}
            {filteredPhotos.length > 0 && (
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-reactor-950 p-4 sm:p-6">
                <Swiper
                  modules={[Navigation, Pagination]}
                  spaceBetween={20}
                  slidesPerView={1}
                  navigation
                  pagination={{ clickable: true }}
                  breakpoints={{
                    768: { slidesPerView: 2 },
                  }}
                  className="pb-10"
                >
                  {filteredPhotos.map((photo, idx) => (
                    <SwiperSlide key={photo.id}>
                      <div
                        onClick={() => setLightboxIndex(idx)}
                        className="group relative cursor-pointer overflow-hidden rounded-2xl border border-slate-800 bg-reactor-900"
                      >
                        <img
                          src={photo.image_url}
                          alt={photo.title}
                          className="h-72 w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-reactor-950/90 via-reactor-950/20 to-transparent" />
                        <button
                          type="button"
                          aria-label="Open Fullscreen Lightbox"
                          className="absolute right-3 top-3 rounded-lg bg-reactor-950/75 p-2 text-white opacity-0 transition group-hover:opacity-100"
                        >
                          <Maximize2 className="h-4 w-4 text-cyan-400" />
                        </button>
                        <div className="absolute bottom-0 left-0 right-0 p-4 text-white">
                          <span className="font-mono text-[11px] uppercase tracking-wider text-cyan-300">
                            {photo.event_name} • {photo.event_year}
                          </span>
                          <h3 className="mt-0.5 text-base font-bold">{photo.title}</h3>
                        </div>
                      </div>
                    </SwiperSlide>
                  ))}
                </Swiper>
              </div>
            )}

            {/* Thumbnail Grid */}
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPhotos.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={() => setLightboxIndex(idx)}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-sm transition hover:border-cyan-500/40 hover:shadow-md"
                >
                  <div className="relative h-52 overflow-hidden bg-slate-100">
                    <img
                      src={photo.image_url}
                      alt={photo.title}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="p-4">
                    <span className="font-mono text-[11px] font-semibold text-cyan-700">
                      {photo.event_name} ({photo.event_year})
                    </span>
                    <h3 className="mt-1 text-sm font-bold text-slate-900">{photo.title}</h3>
                    {photo.caption && (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">{photo.caption}</p>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Fullscreen Lightbox Modal */}
      {activePhoto && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-reactor-950/95 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setLightboxIndex(null)}
            className="absolute right-5 top-5 rounded-full bg-slate-800 p-2.5 text-white hover:bg-slate-700"
            aria-label="Close Lightbox"
          >
            <X className="h-5 w-5" />
          </button>

          {filteredPhotos.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + filteredPhotos.length) % filteredPhotos.length
                  )
                }
                className="absolute left-4 rounded-full bg-slate-800/90 p-3 text-white hover:bg-slate-700"
                aria-label="Previous Photo"
              >
                <ChevronLeft className="h-6 w-6" />
              </button>
              <button
                type="button"
                onClick={() => setLightboxIndex((lightboxIndex + 1) % filteredPhotos.length)}
                className="absolute right-4 rounded-full bg-slate-800/90 p-3 text-white hover:bg-slate-700"
                aria-label="Next Photo"
              >
                <ChevronRight className="h-6 w-6" />
              </button>
            </>
          )}

          <div className="max-h-[90vh] max-w-5xl overflow-hidden rounded-2xl border border-slate-800 bg-reactor-900">
            <img
              src={activePhoto.image_url}
              alt={activePhoto.title}
              className="max-h-[72vh] w-auto object-contain mx-auto"
            />
            <div className="border-t border-slate-800 p-4 text-white">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs text-cyan-400">
                  {activePhoto.event_name} • {activePhoto.event_year}
                </span>
                <span className="font-mono text-xs text-slate-400">
                  {lightboxIndex + 1} / {filteredPhotos.length}
                </span>
              </div>
              <h3 className="mt-1 text-lg font-bold">{activePhoto.title}</h3>
              {activePhoto.caption && (
                <p className="mt-1 text-sm text-slate-300">{activePhoto.caption}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </PageWrapper>
  );
};
