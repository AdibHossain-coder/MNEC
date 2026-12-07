import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookMarked,
  Download,
  ExternalLink,
  FileCode2,
  FolderLock,
  Loader2,
  Lock,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getSignedResourceUrl } from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { PageWrapper } from '../components/layout/PageWrapper';
import { SectionHeader } from '../components/ui/SectionHeader';
import { EmptyState } from '../components/ui/EmptyState';
import { MemberLockBadge } from '../components/ui/StatusBadge';
import type {
  ResourceAsset,
  ResourceCatalogItem,
  ResourceCategory,
} from '../types/database';

const RESOURCE_CATEGORIES: Array<'All' | ResourceCategory> = [
  'All',
  'Course Module',
  'Simulation Guide',
  'Lecture Notes',
  'Research Paper',
  'Safety & Radiation',
  'Software Toolkit',
];

export const ResourcesPage: React.FC = () => {
  const { isMember, profile } = useAuth();
  const [catalog, setCatalog] = useState<ResourceCatalogItem[]>([]);
  const [assetsMap, setAssetsMap] = useState<Record<string, ResourceAsset>>({});
  const [selectedCategory, setSelectedCategory] = useState<'All' | ResourceCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const loadResources = async () => {
      setLoading(true);
      const { data: catalogData, error: catalogError } = await supabase
        .from('resources')
        .select('*')
        .eq('is_published', true)
        .order('created_at', { ascending: false });

      if (!active) return;

      if (!catalogError && catalogData) {
        setCatalog(catalogData as ResourceCatalogItem[]);
      }

      // Only query protected resource_assets if authenticated as a verified MNEC member/admin
      if (isMember) {
        const { data: assetData, error: assetError } = await supabase
          .from('resource_assets')
          .select('*');

        if (active && !assetError && assetData) {
          const mapped = (assetData as ResourceAsset[]).reduce<Record<string, ResourceAsset>>(
            (acc, asset) => {
              acc[asset.resource_id] = asset;
              return acc;
            },
            {}
          );
          setAssetsMap(mapped);
        }
      } else {
        setAssetsMap({});
      }

      if (active) setLoading(false);
    };

    loadResources();
    return () => {
      active = false;
    };
  }, [isMember]);

  const filteredResources = useMemo(() => {
    return catalog.filter((item) => {
      const matchesCat =
        selectedCategory === 'All' || item.category === selectedCategory;
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        (item.instructor_or_author &&
          item.instructor_or_author.toLowerCase().includes(q));
      return matchesCat && matchesQuery;
    });
  }, [catalog, selectedCategory, searchQuery]);

  const handleOpenResource = async (resource: ResourceCatalogItem) => {
    if (!isMember) return;
    setDownloadError(null);

    const asset = assetsMap[resource.id];
    if (!asset) {
      setDownloadError(
        'Resource file location is not attached yet. Please notify an MNEC Admin.'
      );
      return;
    }

    setOpeningId(resource.id);
    try {
      if (asset.storage_path) {
        const signedUrl = await getSignedResourceUrl(asset.storage_path);
        window.open(signedUrl, '_blank', 'noopener,noreferrer');
      } else if (asset.external_url) {
        window.open(asset.external_url, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setDownloadError(
        err instanceof Error ? err.message : 'Unable to open member resource file.'
      );
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <PageWrapper>
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <SectionHeader
          eyebrow="Academic & Simulation Vault"
          title="MNEC Courses & Technical Resources"
          description="Curated nuclear engineering lecture notes, Monte Carlo & reactor simulation guides, safety handbooks, and workshop toolkits for MIST NSE students."
        />

        {/* Role-Gate Status Banner */}
        <div className="mt-6">
          {isMember ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-5 py-3.5 text-sm text-emerald-900">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 shrink-0 text-emerald-600" />
                <span>
                  <strong>Verified Member Access Unlocked</strong> ({profile?.membership_number}):
                  You can stream and download all course modules and simulation files below.
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-amber-500/30 bg-reactor-900 px-6 py-5 text-white sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <h2 className="text-sm font-bold text-white sm:text-base">
                    Registered MNEC Members Only — Log in to Access Files
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-sm">
                    Public visitors may browse the resource catalog below. Download links and
                    private storage paths are strictly gated behind MNEC Membership ID
                    authentication.
                  </p>
                </div>
              </div>
              <Link
                to="/auth"
                className="shrink-0 rounded-xl bg-cyan-500 px-4 py-2.5 text-xs font-semibold text-reactor-950 transition hover:bg-cyan-400"
              >
                Member Login / Register
              </Link>
            </div>
          )}
        </div>

        {downloadError && (
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs font-medium text-rose-800">
            {downloadError}
          </div>
        )}

        {/* Filter & Search */}
        <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-2">
            {RESOURCE_CATEGORIES.map((category) => (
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
              placeholder="Search resources & guides..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Resource Catalog Grid */}
        <div className="mt-8">
          {loading ? (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white"
                />
              ))}
            </div>
          ) : filteredResources.length === 0 ? (
            <EmptyState
              icon={<FolderLock className="h-6 w-6 text-cyan-600" />}
              title={
                catalog.length === 0
                  ? 'Resource Vault Ready for Uploads'
                  : 'No Resources Match Your Filter'
              }
              description={
                catalog.length === 0
                  ? 'MNEC course modules, simulation guides, and workshop PDFs will appear here once uploaded by the Academic & Technical Team.'
                  : 'Clear your active category or keyword filter to view all cataloged materials.'
              }
            />
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredResources.map((item) => {
                const asset = assetsMap[item.id];
                const isExternal = Boolean(asset?.external_url && !asset?.storage_path);

                return (
                  <article
                    key={item.id}
                    className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:border-cyan-500/40 hover:shadow-md"
                  >
                    <div>
                      {item.cover_image_url ? (
                        <img
                          src={item.cover_image_url}
                          alt={item.title}
                          className="h-40 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-32 items-center justify-between bg-reactor-900 px-6 text-white">
                          <div>
                            <span className="font-mono text-[11px] uppercase tracking-widest text-cyan-400">
                              {item.file_type}
                              {item.file_size_label ? ` • ${item.file_size_label}` : ''}
                            </span>
                            <p className="mt-1 font-mono text-xs text-slate-300">
                              {item.category}
                            </p>
                          </div>
                          <FileCode2 className="h-8 w-8 text-cyan-400/60" />
                        </div>
                      )}

                      <div className="p-6">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="rounded-md bg-cyan-50 px-2.5 py-0.5 font-mono text-xs font-medium text-cyan-800">
                            {item.category}
                          </span>
                          {!isMember && <MemberLockBadge />}
                        </div>

                        <h2 className="mt-3 text-lg font-bold leading-snug text-slate-900">
                          {item.title}
                        </h2>

                        <p className="mt-2 text-sm leading-relaxed text-slate-600">
                          {item.description}
                        </p>

                        {item.instructor_or_author && (
                          <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                            <BookMarked className="h-3.5 w-3.5 text-slate-400" />
                            <span>Prepared by: {item.instructor_or_author}</span>
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="border-t border-slate-100 bg-slate-50/70 px-6 py-4">
                      {isMember ? (
                        <button
                          type="button"
                          disabled={openingId === item.id}
                          onClick={() => handleOpenResource(item)}
                          className="flex w-full items-center justify-center gap-2 rounded-xl bg-reactor-900 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-reactor-800 disabled:opacity-60"
                        >
                          {openingId === item.id ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin text-cyan-400" />
                              Generating Secure Access Link...
                            </>
                          ) : isExternal ? (
                            <>
                              <ExternalLink className="h-4 w-4 text-cyan-400" />
                              Open Course Resource
                            </>
                          ) : (
                            <>
                              <Download className="h-4 w-4 text-cyan-400" />
                              Download / Stream ({item.file_type})
                            </>
                          )}
                        </button>
                      ) : (
                        <Link
                          to="/auth"
                          className="flex w-full items-center justify-center gap-2 rounded-xl border border-amber-500/40 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                        >
                          <Lock className="h-3.5 w-3.5 text-amber-700" />
                          Log in to Access Resource
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </PageWrapper>
  );
};
