import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  Camera,
  CheckCircle2,
  Eye,
  FileCheck2,
  FolderLock,
  ImagePlus,
  KeyRound,
  Layers,
  Loader2,
  Newspaper,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import {
  estimateReadTime,
  fetchAuthorMap,
  formatDate,
  slugify,
  uploadPrivateResource,
  uploadPublicMedia,
} from '../lib/utils';
import { useAuth } from '../context/AuthContext';
import { PageWrapper } from '../components/layout/PageWrapper';
import { ArticleStatusBadge } from '../components/ui/StatusBadge';
import { EmptyState } from '../components/ui/EmptyState';
import type {
  ActivityCategory,
  ActivityItem,
  AlumniMember,
  Article,
  ArticleStatus,
  GalleryPhoto,
  NewsCategory,
  NewsItem,
  PanelGroup,
  PanelMember,
  PublicAuthorProfile,
  ResourceAsset,
  ResourceCatalogItem,
  ResourceCategory,
  ValidMembership,
} from '../types/database';

type AdminTab =
  | 'moderation'
  | 'memberships'
  | 'news'
  | 'activities'
  | 'panel'
  | 'alumni'
  | 'resources'
  | 'gallery';

const NEWS_CATEGORIES: NewsCategory[] = [
  'Announcement',
  'Event Notice',
  'Achievement',
  'Department Update',
  'Recruitment',
];

const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  'Workshop',
  'Seminar',
  'Competition',
  'Industrial Visit',
  'Webinar',
  'Publication',
  'Campus Event',
];

const PANEL_GROUPS: PanelGroup[] = [
  'Faculty Advisory',
  'Executive Committee',
  'Past Leadership',
];

const RESOURCE_CATEGORIES: ResourceCategory[] = [
  'Course Module',
  'Simulation Guide',
  'Lecture Notes',
  'Research Paper',
  'Safety & Radiation',
  'Software Toolkit',
];

export const AdminDashboardPage: React.FC = () => {
  const { user, profile } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('moderation');
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [bannerSuccess, setBannerSuccess] = useState<string | null>(null);

  const notify = (type: 'success' | 'error', msg: string) => {
    if (type === 'success') {
      setBannerError(null);
      setBannerSuccess(msg);
      setTimeout(() => setBannerSuccess(null), 4000);
    } else {
      setBannerSuccess(null);
      setBannerError(msg);
    }
  };

  // ============================================================================
  // 1. ARTICLE MODERATION STATE
  // ============================================================================
  const [articles, setArticles] = useState<Article[]>([]);
  const [articleAuthors, setArticleAuthors] = useState<Record<string, PublicAuthorProfile>>({});
  const [articleFilter, setArticleFilter] = useState<'all' | ArticleStatus>('pending');
  const [previewArticle, setPreviewArticle] = useState<Article | null>(null);
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [moderatingId, setModeratingId] = useState<string | null>(null);

  const loadArticles = useCallback(async () => {
    const { data, error } = await supabase
      .from('articles')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      const list = data as Article[];
      setArticles(list);
      const map = await fetchAuthorMap(list.map((a) => a.author_id));
      setArticleAuthors(map);
    }
  }, []);

  // ============================================================================
  // 2. MEMBERSHIP REGISTRY STATE
  // ============================================================================
  const [memberships, setMemberships] = useState<ValidMembership[]>([]);
  const [singleMemberId, setSingleMemberId] = useState('');
  const [singleAssignedName, setSingleAssignedName] = useState('');
  const [singleBatch, setSingleBatch] = useState('');
  const [singleStudentId, setSingleStudentId] = useState('');
  const [bulkPasteInput, setBulkPasteInput] = useState('');
  const [savingMemberships, setSavingMemberships] = useState(false);

  const loadMemberships = useCallback(async () => {
    const { data, error } = await supabase
      .from('valid_memberships')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setMemberships(data as ValidMembership[]);
    }
  }, []);

  // ============================================================================
  // 3. NEWS CRUD STATE
  // ============================================================================
  const [newsList, setNewsList] = useState<NewsItem[]>([]);
  const [editingNewsId, setEditingNewsId] = useState<string | null>(null);
  const [newsTitle, setNewsTitle] = useState('');
  const [newsCategory, setNewsCategory] = useState<NewsCategory>('Announcement');
  const [newsSummary, setNewsSummary] = useState('');
  const [newsContent, setNewsContent] = useState('');
  const [newsCoverUrl, setNewsCoverUrl] = useState('');
  const [newsFeatured, setNewsFeatured] = useState(false);
  const [savingNews, setSavingNews] = useState(false);

  const loadNews = useCallback(async () => {
    const { data, error } = await supabase
      .from('news')
      .select('*')
      .order('published_at', { ascending: false });
    if (!error && data) setNewsList(data as NewsItem[]);
  }, []);

  // ============================================================================
  // 4. ACTIVITIES CRUD STATE
  // ============================================================================
  const [activitiesList, setActivitiesList] = useState<ActivityItem[]>([]);
  const [editingActivityId, setEditingActivityId] = useState<string | null>(null);
  const [actTitle, setActTitle] = useState('');
  const [actCategory, setActCategory] = useState<ActivityCategory>('Workshop');
  const [actDate, setActDate] = useState('');
  const [actYearLabel, setActYearLabel] = useState('2026');
  const [actLocation, setActLocation] = useState('MIST Campus, Mirpur Cantonment, Dhaka');
  const [actSummary, setActSummary] = useState('');
  const [actDescription, setActDescription] = useState('');
  const [actHighlightsInput, setActHighlightsInput] = useState('');
  const [actCoverUrl, setActCoverUrl] = useState('');
  const [actExternalLink, setActExternalLink] = useState('');
  const [actFeatured, setActFeatured] = useState(false);
  const [savingActivity, setSavingActivity] = useState(false);

  const loadActivities = useCallback(async () => {
    const { data, error } = await supabase
      .from('activities')
      .select('*')
      .order('event_date', { ascending: false, nullsFirst: false });
    if (!error && data) setActivitiesList(data as ActivityItem[]);
  }, []);

  // ============================================================================
  // 5. PANEL MEMBERS CRUD STATE
  // ============================================================================
  const [panelList, setPanelList] = useState<PanelMember[]>([]);
  const [editingPanelId, setEditingPanelId] = useState<string | null>(null);
  const [panelName, setPanelName] = useState('');
  const [panelDesignation, setPanelDesignation] = useState('');
  const [panelGroup, setPanelGroup] = useState<PanelGroup>('Executive Committee');
  const [panelTenure, setPanelTenure] = useState('2026 – 2027');
  const [panelDeptInfo, setPanelDeptInfo] = useState(
    'Department of Nuclear Science & Engineering, MIST'
  );
  const [panelBatch, setPanelBatch] = useState('');
  const [panelStudentId, setPanelStudentId] = useState('');
  const [panelEmail, setPanelEmail] = useState('');
  const [panelLinkedin, setPanelLinkedin] = useState('');
  const [panelPhotoUrl, setPanelPhotoUrl] = useState('');
  const [panelBio, setPanelBio] = useState('');
  const [panelOrder, setPanelOrder] = useState<number>(10);
  const [panelIsCurrent, setPanelIsCurrent] = useState(true);
  const [savingPanel, setSavingPanel] = useState(false);

  const loadPanel = useCallback(async () => {
    const { data, error } = await supabase
      .from('panel_members')
      .select('*')
      .order('is_current', { ascending: false })
      .order('display_order', { ascending: true });
    if (!error && data) setPanelList(data as PanelMember[]);
  }, []);

  // ============================================================================
  // 6. ALUMNI CRUD STATE
  // ============================================================================
  const [alumniList, setAlumniList] = useState<AlumniMember[]>([]);
  const [editingAlumniId, setEditingAlumniId] = useState<string | null>(null);
  const [alumName, setAlumName] = useState('');
  const [alumBatch, setAlumBatch] = useState('');
  const [alumGradYear, setAlumGradYear] = useState('');
  const [alumPastRole, setAlumPastRole] = useState('');
  const [alumPosition, setAlumPosition] = useState('');
  const [alumOrg, setAlumOrg] = useState('');
  const [alumLocation, setAlumLocation] = useState('');
  const [alumDomain, setAlumDomain] = useState('');
  const [alumLinkedin, setAlumLinkedin] = useState('');
  const [alumPhotoUrl, setAlumPhotoUrl] = useState('');
  const [alumQuote, setAlumQuote] = useState('');
  const [savingAlumni, setSavingAlumni] = useState(false);

  const loadAlumni = useCallback(async () => {
    const { data, error } = await supabase
      .from('alumni')
      .select('*')
      .order('graduation_year', { ascending: false, nullsFirst: false });
    if (!error && data) setAlumniList(data as AlumniMember[]);
  }, []);

  // ============================================================================
  // 7. RESOURCES & COURSES CRUD STATE
  // ============================================================================
  const [resourcesList, setResourcesList] = useState<ResourceCatalogItem[]>([]);
  const [resourceAssetsMap, setResourceAssetsMap] = useState<Record<string, ResourceAsset>>({});
  const [editingResourceId, setEditingResourceId] = useState<string | null>(null);
  const [resTitle, setResTitle] = useState('');
  const [resCategory, setResCategory] = useState<ResourceCategory>('Course Module');
  const [resDescription, setResDescription] = useState('');
  const [resFileType, setResFileType] = useState('PDF');
  const [resFileSize, setResFileSize] = useState('');
  const [resInstructor, setResInstructor] = useState('');
  const [resCoverUrl, setResCoverUrl] = useState('');
  const [resStoragePath, setResStoragePath] = useState('');
  const [resExternalUrl, setResExternalUrl] = useState('');
  const [uploadingPrivateFile, setUploadingPrivateFile] = useState(false);
  const [savingResource, setSavingResource] = useState(false);

  const loadResources = useCallback(async () => {
    const [catRes, assetRes] = await Promise.all([
      supabase.from('resources').select('*').order('created_at', { ascending: false }),
      supabase.from('resource_assets').select('*'),
    ]);
    if (!catRes.error && catRes.data) {
      setResourcesList(catRes.data as ResourceCatalogItem[]);
    }
    if (!assetRes.error && assetRes.data) {
      const mapped = (assetRes.data as ResourceAsset[]).reduce<Record<string, ResourceAsset>>(
        (acc, a) => {
          acc[a.resource_id] = a;
          return acc;
        },
        {}
      );
      setResourceAssetsMap(mapped);
    }
  }, []);

  // ============================================================================
  // 8. GALLERY CRUD STATE
  // ============================================================================
  const [galleryList, setGalleryList] = useState<GalleryPhoto[]>([]);
  const [galTitle, setGalTitle] = useState('');
  const [galCaption, setGalCaption] = useState('');
  const [galEventName, setGalEventName] = useState('');
  const [galEventYear, setGalEventYear] = useState<number>(2026);
  const [galImageUrl, setGalImageUrl] = useState('');
  const [galPhotographer, setGalPhotographer] = useState('');
  const [galOrder, setGalOrder] = useState<number>(10);
  const [savingGallery, setSavingGallery] = useState(false);

  const loadGallery = useCallback(async () => {
    const { data, error } = await supabase
      .from('gallery')
      .select('*')
      .order('event_year', { ascending: false })
      .order('display_order', { ascending: true });
    if (!error && data) setGalleryList(data as GalleryPhoto[]);
  }, []);

  // Initial Load across all Admin Modules
  useEffect(() => {
    loadArticles();
    loadMemberships();
    loadNews();
    loadActivities();
    loadPanel();
    loadAlumni();
    loadResources();
    loadGallery();
  }, [
    loadArticles,
    loadMemberships,
    loadNews,
    loadActivities,
    loadPanel,
    loadAlumni,
    loadResources,
    loadGallery,
  ]);

  // Shared public-media upload helper for admin forms
  const [uploadingMediaField, setUploadingMediaField] = useState<string | null>(null);
  const handleAdminImageUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    folder: string,
    onUrlReady: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMediaField(folder);
    try {
      const url = await uploadPublicMedia(file, folder);
      onUrlReady(url);
      notify('success', 'Image uploaded to MNEC public media storage.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingMediaField(null);
    }
  };

  // ============================================================================
  // HANDLERS: ARTICLE MODERATION
  // ============================================================================
  const handleModerateArticle = async (articleId: string, decision: 'approved' | 'rejected') => {
    setModeratingId(articleId);
    try {
      const note = reviewNotes[articleId]?.trim() || null;
      const { error } = await supabase
        .from('articles')
        .update({
          status: decision,
          admin_review_note: note,
        })
        .eq('id', articleId);

      if (error) throw new Error(error.message);
      notify(
        'success',
        decision === 'approved'
          ? 'Article approved and published to the public Articles page.'
          : 'Article marked as Revision Needed with editorial feedback.'
      );
      setPreviewArticle(null);
      await loadArticles();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Moderation update failed.');
    } finally {
      setModeratingId(null);
    }
  };

  const handleDeleteArticle = async (articleId: string) => {
    const { error } = await supabase.from('articles').delete().eq('id', articleId);
    if (error) {
      notify('error', error.message);
    } else {
      notify('success', 'Article deleted.');
      if (previewArticle?.id === articleId) setPreviewArticle(null);
      await loadArticles();
    }
  };

  const filteredModerationArticles = useMemo(() => {
    if (articleFilter === 'all') return articles;
    return articles.filter((a) => a.status === articleFilter);
  }, [articles, articleFilter]);

  const pendingCount = useMemo(
    () => articles.filter((a) => a.status === 'pending').length,
    [articles]
  );

  // ============================================================================
  // HANDLERS: MEMBERSHIP REGISTRY
  // ============================================================================
  const handleAddSingleMembership = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = singleMemberId.trim().toUpperCase();
    if (!cleanId) return;

    setSavingMemberships(true);
    try {
      const { error } = await supabase.from('valid_memberships').insert({
        membership_number: cleanId,
        assigned_name: singleAssignedName.trim() || null,
        batch: singleBatch.trim() || null,
        assigned_student_id: singleStudentId.trim() || null,
        created_by: user?.id ?? null,
      });

      if (error) throw new Error(error.message);
      setSingleMemberId('');
      setSingleAssignedName('');
      setSingleBatch('');
      setSingleStudentId('');
      notify('success', `Membership ID ${cleanId} added to registry.`);
      await loadMemberships();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to add membership ID.');
    } finally {
      setSavingMemberships(false);
    }
  };

  const handleBulkAddMemberships = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = bulkPasteInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length === 0) return;

    const records = lines.map((line) => {
      const parts = line.split(',').map((p) => p.trim());
      return {
        membership_number: parts[0].toUpperCase(),
        assigned_name: parts[1] || null,
        batch: parts[2] || null,
        assigned_student_id: parts[3] || null,
        created_by: user?.id ?? null,
      };
    });

    setSavingMemberships(true);
    try {
      const { error } = await supabase
        .from('valid_memberships')
        .upsert(records, { onConflict: 'membership_number', ignoreDuplicates: true });

      if (error) throw new Error(error.message);
      setBulkPasteInput('');
      notify('success', `Processed ${records.length} membership registry entries.`);
      await loadMemberships();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Bulk import failed.');
    } finally {
      setSavingMemberships(false);
    }
  };

  const handleDeleteUnclaimedMembership = async (id: string) => {
    const { error } = await supabase.from('valid_memberships').delete().eq('id', id);
    if (error) {
      notify('error', error.message);
    } else {
      notify('success', 'Unclaimed membership ID removed.');
      await loadMemberships();
    }
  };

  // ============================================================================
  // HANDLERS: NEWS CRUD
  // ============================================================================
  const resetNewsForm = () => {
    setEditingNewsId(null);
    setNewsTitle('');
    setNewsCategory('Announcement');
    setNewsSummary('');
    setNewsContent('');
    setNewsCoverUrl('');
    setNewsFeatured(false);
  };

  const handleSaveNews = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingNews(true);
    try {
      if (editingNewsId) {
        const { error } = await supabase
          .from('news')
          .update({
            title: newsTitle.trim(),
            category: newsCategory,
            summary: newsSummary.trim(),
            content: newsContent.trim(),
            cover_image_url: newsCoverUrl.trim() || null,
            is_featured: newsFeatured,
          })
          .eq('id', editingNewsId);
        if (error) throw new Error(error.message);
        notify('success', 'News announcement updated.');
      } else {
        const { error } = await supabase.from('news').insert({
          title: newsTitle.trim(),
          slug: slugify(newsTitle),
          category: newsCategory,
          summary: newsSummary.trim(),
          content: newsContent.trim(),
          cover_image_url: newsCoverUrl.trim() || null,
          is_featured: newsFeatured,
          author_id: user?.id ?? null,
        });
        if (error) throw new Error(error.message);
        notify('success', 'News announcement published.');
      }
      resetNewsForm();
      await loadNews();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save news.');
    } finally {
      setSavingNews(false);
    }
  };

  const handleDeleteNews = async (id: string) => {
    const { error } = await supabase.from('news').delete().eq('id', id);
    if (!error) {
      notify('success', 'News item deleted.');
      await loadNews();
    }
  };

  // ============================================================================
  // HANDLERS: ACTIVITIES CRUD
  // ============================================================================
  const resetActivityForm = () => {
    setEditingActivityId(null);
    setActTitle('');
    setActCategory('Workshop');
    setActDate('');
    setActYearLabel('2026');
    setActLocation('MIST Campus, Mirpur Cantonment, Dhaka');
    setActSummary('');
    setActDescription('');
    setActHighlightsInput('');
    setActCoverUrl('');
    setActExternalLink('');
    setActFeatured(false);
  };

  const handleSaveActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingActivity(true);
    const highlights = actHighlightsInput
      .split(/\r?\n/)
      .map((h) => h.trim())
      .filter(Boolean);

    try {
      const payload = {
        title: actTitle.trim(),
        category: actCategory,
        event_date: actDate || null,
        year_label: actYearLabel.trim(),
        location: actLocation.trim() || null,
        summary: actSummary.trim(),
        description: actDescription.trim(),
        highlights,
        cover_image_url: actCoverUrl.trim() || null,
        external_link: actExternalLink.trim() || null,
        is_featured: actFeatured,
      };

      if (editingActivityId) {
        const { error } = await supabase
          .from('activities')
          .update(payload)
          .eq('id', editingActivityId);
        if (error) throw new Error(error.message);
        notify('success', 'Activity updated.');
      } else {
        const { error } = await supabase.from('activities').insert({
          ...payload,
          slug: slugify(actTitle),
        });
        if (error) throw new Error(error.message);
        notify('success', 'Activity added to archive.');
      }
      resetActivityForm();
      await loadActivities();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save activity.');
    } finally {
      setSavingActivity(false);
    }
  };

  const handleDeleteActivity = async (id: string) => {
    const { error } = await supabase.from('activities').delete().eq('id', id);
    if (!error) {
      notify('success', 'Activity deleted.');
      await loadActivities();
    }
  };

  // ============================================================================
  // HANDLERS: PANEL MEMBERS CRUD
  // ============================================================================
  const resetPanelForm = () => {
    setEditingPanelId(null);
    setPanelName('');
    setPanelDesignation('');
    setPanelGroup('Executive Committee');
    setPanelTenure('2026 – 2027');
    setPanelDeptInfo('Department of Nuclear Science & Engineering, MIST');
    setPanelBatch('');
    setPanelStudentId('');
    setPanelEmail('');
    setPanelLinkedin('');
    setPanelPhotoUrl('');
    setPanelBio('');
    setPanelOrder(10);
    setPanelIsCurrent(true);
  };

  const handleSavePanel = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPanel(true);
    try {
      const payload = {
        full_name: panelName.trim(),
        designation: panelDesignation.trim(),
        panel_group: panelGroup,
        tenure: panelTenure.trim(),
        department_info: panelDeptInfo.trim() || null,
        batch: panelBatch.trim() || null,
        student_id: panelStudentId.trim() || null,
        email: panelEmail.trim() || null,
        linkedin_url: panelLinkedin.trim() || null,
        photo_url: panelPhotoUrl.trim() || null,
        bio: panelBio.trim() || null,
        display_order: Number(panelOrder) || 100,
        is_current: panelGroup === 'Past Leadership' ? false : panelIsCurrent,
      };

      if (editingPanelId) {
        const { error } = await supabase
          .from('panel_members')
          .update(payload)
          .eq('id', editingPanelId);
        if (error) throw new Error(error.message);
        notify('success', 'Panel member record updated.');
      } else {
        const { error } = await supabase.from('panel_members').insert(payload);
        if (error) throw new Error(error.message);
        notify('success', 'Panel member added.');
      }
      resetPanelForm();
      await loadPanel();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save panel member.');
    } finally {
      setSavingPanel(false);
    }
  };

  const handleDeletePanel = async (id: string) => {
    const { error } = await supabase.from('panel_members').delete().eq('id', id);
    if (!error) {
      notify('success', 'Panel member removed.');
      await loadPanel();
    }
  };

  // ============================================================================
  // HANDLERS: ALUMNI CRUD
  // ============================================================================
  const resetAlumniForm = () => {
    setEditingAlumniId(null);
    setAlumName('');
    setAlumBatch('');
    setAlumGradYear('');
    setAlumPastRole('');
    setAlumPosition('');
    setAlumOrg('');
    setAlumLocation('');
    setAlumDomain('');
    setAlumLinkedin('');
    setAlumPhotoUrl('');
    setAlumQuote('');
  };

  const handleSaveAlumni = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAlumni(true);
    try {
      const payload = {
        full_name: alumName.trim(),
        batch: alumBatch.trim(),
        graduation_year: alumGradYear ? Number(alumGradYear) : null,
        past_club_role: alumPastRole.trim(),
        current_position: alumPosition.trim(),
        current_organization: alumOrg.trim(),
        location: alumLocation.trim() || null,
        research_or_industry_domain: alumDomain.trim() || null,
        linkedin_url: alumLinkedin.trim() || null,
        photo_url: alumPhotoUrl.trim() || null,
        quote: alumQuote.trim() || null,
      };

      if (editingAlumniId) {
        const { error } = await supabase
          .from('alumni')
          .update(payload)
          .eq('id', editingAlumniId);
        if (error) throw new Error(error.message);
        notify('success', 'Alumni profile updated.');
      } else {
        const { error } = await supabase.from('alumni').insert(payload);
        if (error) throw new Error(error.message);
        notify('success', 'Alumni profile added.');
      }
      resetAlumniForm();
      await loadAlumni();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save alumni profile.');
    } finally {
      setSavingAlumni(false);
    }
  };

  const handleDeleteAlumni = async (id: string) => {
    const { error } = await supabase.from('alumni').delete().eq('id', id);
    if (!error) {
      notify('success', 'Alumni record deleted.');
      await loadAlumni();
    }
  };

  // ============================================================================
  // HANDLERS: RESOURCES & PRIVATE STORAGE UPLOADS
  // ============================================================================
  const resetResourceForm = () => {
    setEditingResourceId(null);
    setResTitle('');
    setResCategory('Course Module');
    setResDescription('');
    setResFileType('PDF');
    setResFileSize('');
    setResInstructor('');
    setResCoverUrl('');
    setResStoragePath('');
    setResExternalUrl('');
  };

  const handlePrivateFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPrivateFile(true);
    try {
      const path = await uploadPrivateResource(file);
      setResStoragePath(path);
      const ext = file.name.split('.').pop()?.toUpperCase() || 'PDF';
      setResFileType(ext);
      const mb = (file.size / (1024 * 1024)).toFixed(2);
      setResFileSize(`${mb} MB`);
      notify('success', 'File uploaded to protected member-resources vault.');
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Private file upload failed.');
    } finally {
      setUploadingPrivateFile(false);
    }
  };

  const handleSaveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resStoragePath.trim() && !resExternalUrl.trim()) {
      notify(
        'error',
        'Please either upload a resource file to protected storage or provide an external course URL.'
      );
      return;
    }

    setSavingResource(true);
    try {
      let targetResourceId = editingResourceId;

      if (editingResourceId) {
        const { error } = await supabase
          .from('resources')
          .update({
            title: resTitle.trim(),
            category: resCategory,
            description: resDescription.trim(),
            file_type: resFileType.trim() || 'PDF',
            file_size_label: resFileSize.trim() || null,
            instructor_or_author: resInstructor.trim() || null,
            cover_image_url: resCoverUrl.trim() || null,
          })
          .eq('id', editingResourceId);
        if (error) throw new Error(error.message);
      } else {
        const { data, error } = await supabase
          .from('resources')
          .insert({
            title: resTitle.trim(),
            slug: slugify(resTitle),
            category: resCategory,
            description: resDescription.trim(),
            file_type: resFileType.trim() || 'PDF',
            file_size_label: resFileSize.trim() || null,
            instructor_or_author: resInstructor.trim() || null,
            cover_image_url: resCoverUrl.trim() || null,
            is_published: true,
          })
          .select('id')
          .single();

        if (error || !data) throw new Error(error?.message || 'Could not create resource.');
        targetResourceId = data.id;
      }

      if (targetResourceId) {
        const { error: assetError } = await supabase.from('resource_assets').upsert(
          {
            resource_id: targetResourceId,
            storage_path: resStoragePath.trim() || null,
            external_url: resExternalUrl.trim() || null,
          },
          { onConflict: 'resource_id' }
        );
        if (assetError) throw new Error(assetError.message);
      }

      notify('success', 'Protected member resource saved.');
      resetResourceForm();
      await loadResources();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save resource.');
    } finally {
      setSavingResource(false);
    }
  };

  const handleDeleteResource = async (id: string) => {
    const { error } = await supabase.from('resources').delete().eq('id', id);
    if (!error) {
      notify('success', 'Resource deleted.');
      await loadResources();
    }
  };

  // ============================================================================
  // HANDLERS: GALLERY CRUD
  // ============================================================================
  const handleSaveGallery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!galImageUrl.trim()) {
      notify('error', 'Please upload an event photograph first.');
      return;
    }

    setSavingGallery(true);
    try {
      const { error } = await supabase.from('gallery').insert({
        title: galTitle.trim(),
        caption: galCaption.trim() || null,
        event_name: galEventName.trim(),
        event_year: Number(galEventYear) || new Date().getFullYear(),
        image_url: galImageUrl.trim(),
        photographer: galPhotographer.trim() || null,
        display_order: Number(galOrder) || 100,
      });

      if (error) throw new Error(error.message);
      setGalTitle('');
      setGalCaption('');
      setGalImageUrl('');
      notify('success', 'Photograph published to Gallery.');
      await loadGallery();
    } catch (err) {
      notify('error', err instanceof Error ? err.message : 'Failed to save gallery photo.');
    } finally {
      setSavingGallery(false);
    }
  };

  const handleDeleteGallery = async (id: string) => {
    const { error } = await supabase.from('gallery').delete().eq('id', id);
    if (!error) {
      notify('success', 'Gallery photo removed.');
      await loadGallery();
    }
  };

  const TABS: Array<{
    key: AdminTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { key: 'moderation', label: 'Article Moderation', icon: FileCheck2, badge: pendingCount },
    { key: 'memberships', label: 'Membership Registry', icon: KeyRound },
    { key: 'news', label: 'News', icon: Newspaper },
    { key: 'activities', label: 'Activities', icon: Layers },
    { key: 'panel', label: 'Panel', icon: ShieldCheck },
    { key: 'alumni', label: 'Alumni', icon: Award },
    { key: 'resources', label: 'Resources', icon: FolderLock },
    { key: 'gallery', label: 'Gallery', icon: Camera },
  ];

  return (
    <PageWrapper>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {/* Top Admin Header */}
        <div className="rounded-3xl bg-reactor-950 p-6 text-white shadow-lg sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-3 py-1 font-mono text-xs font-semibold text-amber-300 ring-1 ring-inset ring-amber-400/40">
                <ShieldCheck className="h-3.5 w-3.5" />
                MNEC Executive &amp; Editorial Control Center
              </span>
              <h1 className="mt-2.5 text-2xl font-bold sm:text-3xl">Admin Dashboard</h1>
              <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                Signed in as <strong>{profile?.full_name}</strong> ({profile?.membership_number})
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-2xl border border-slate-800 bg-reactor-900 px-4 py-2.5">
                <span className="block font-mono text-lg font-bold text-amber-400">
                  {pendingCount}
                </span>
                <span className="text-[11px] text-slate-400">Pending Articles</span>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-reactor-900 px-4 py-2.5">
                <span className="block font-mono text-lg font-bold text-cyan-400">
                  {memberships.filter((m) => m.is_claimed).length}/{memberships.length}
                </span>
                <span className="text-[11px] text-slate-400">IDs Claimed</span>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-reactor-900 px-4 py-2.5">
                <span className="block font-mono text-lg font-bold text-emerald-400">
                  {resourcesList.length}
                </span>
                <span className="text-[11px] text-slate-400">Gated Courses</span>
              </div>
            </div>
          </div>

          {/* Admin Navigation Tabs */}
          <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-800 pt-5">
            {TABS.map(({ key, label, icon: Icon, badge }) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  activeTab === key
                    ? 'bg-cyan-500 text-reactor-950'
                    : 'bg-reactor-900 text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
                {typeof badge === 'number' && badge > 0 && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      activeTab === key
                        ? 'bg-reactor-950 text-cyan-300'
                        : 'bg-amber-500 text-reactor-950'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Global Action Feedback Banner */}
        {bannerError && (
          <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
            <span>{bannerError}</span>
          </div>
        )}
        {bannerSuccess && (
          <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
            <span>{bannerSuccess}</span>
          </div>
        )}

        {/* ====================================================================
            TAB 1: ARTICLE MODERATION PIPELINE
            ==================================================================== */}
        {activeTab === 'moderation' && (
          <div className="mt-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {(['pending', 'approved', 'rejected', 'all'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setArticleFilter(status)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                      articleFilter === status
                        ? 'bg-reactor-900 text-cyan-300'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {status} (
                    {status === 'all'
                      ? articles.length
                      : articles.filter((a) => a.status === status).length}
                    )
                  </button>
                ))}
              </div>
            </div>

            {filteredModerationArticles.length === 0 ? (
              <EmptyState
                icon={<FileCheck2 className="h-6 w-6 text-cyan-600" />}
                title={`No ${articleFilter === 'all' ? '' : articleFilter} Articles`}
                description="Member article submissions will appear here for editorial review."
              />
            ) : (
              <div className="space-y-4">
                {filteredModerationArticles.map((art) => {
                  const author = articleAuthors[art.author_id];
                  return (
                    <div
                      key={art.id}
                      className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                    >
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <ArticleStatusBadge status={art.status} />
                            <span className="rounded bg-slate-100 px-2.5 py-0.5 font-mono text-xs text-slate-700">
                              {art.category}
                            </span>
                            <span className="font-mono text-xs text-slate-500">
                              {estimateReadTime(art.body)}
                            </span>
                          </div>

                          <h3 className="text-lg font-bold text-slate-900">{art.title}</h3>
                          <p className="text-xs text-slate-500">
                            Author: <strong>{author?.full_name || 'Member'}</strong> (
                            {author?.batch || 'NSE'}) • Submitted {formatDate(art.created_at)}
                          </p>
                          <p className="text-sm text-slate-600">{art.excerpt}</p>

                          {/* Optional Reviewer Feedback Input */}
                          <div className="pt-2">
                            <input
                              type="text"
                              value={reviewNotes[art.id] ?? art.admin_review_note ?? ''}
                              onChange={(e) =>
                                setReviewNotes((prev) => ({
                                  ...prev,
                                  [art.id]: e.target.value,
                                }))
                              }
                              placeholder="Optional editorial feedback / revision note for author..."
                              className="w-full max-w-xl rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 focus:border-cyan-500 focus:bg-white focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewArticle(art)}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5 text-cyan-700" />
                            Inspect Full Draft
                          </button>

                          {art.status !== 'approved' && (
                            <button
                              type="button"
                              disabled={moderatingId === art.id}
                              onClick={() => handleModerateArticle(art.id, 'approved')}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Approve
                            </button>
                          )}

                          {art.status !== 'rejected' && (
                            <button
                              type="button"
                              disabled={moderatingId === art.id}
                              onClick={() => handleModerateArticle(art.id, 'rejected')}
                              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteArticle(art.id)}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Full Article Preview Modal */}
            {previewArticle && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-reactor-950/80 p-4 backdrop-blur-sm"
                role="dialog"
                aria-modal="true"
              >
                <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl sm:p-8">
                  <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                    <div>
                      <ArticleStatusBadge status={previewArticle.status} />
                      <h2 className="mt-2 text-xl font-bold text-slate-900">
                        {previewArticle.title}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewArticle(null)}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>

                  {previewArticle.cover_image_url && (
                    <img
                      src={previewArticle.cover_image_url}
                      alt={previewArticle.title}
                      className="mt-4 max-h-64 w-full rounded-2xl object-cover"
                    />
                  )}

                  <div className="mt-4 rounded-xl bg-slate-50 p-4 text-xs text-slate-700">
                    <strong>Abstract:</strong> {previewArticle.excerpt}
                  </div>

                  <div className="mt-5 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                    {previewArticle.body}
                  </div>

                  <div className="mt-6 flex flex-wrap justify-end gap-2.5 border-t border-slate-200 pt-4">
                    <button
                      type="button"
                      onClick={() => handleModerateArticle(previewArticle.id, 'rejected')}
                      className="rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      Reject with Feedback
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModerateArticle(previewArticle.id, 'approved')}
                      className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      Approve &amp; Publish Now
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ====================================================================
            TAB 2: OFFLINE MEMBERSHIP REGISTRY
            ==================================================================== */}
        {activeTab === 'memberships' && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            {/* Left Forms: Single + Bulk */}
            <div className="space-y-6 lg:col-span-5">
              <form
                onSubmit={handleAddSingleMembership}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h2 className="text-base font-bold text-slate-900">
                  Issue Single Offline Membership ID
                </h2>
                <div className="mt-4 space-y-3">
                  <input
                    type="text"
                    required
                    value={singleMemberId}
                    onChange={(e) => setSingleMemberId(e.target.value.toUpperCase())}
                    placeholder="Membership Number * (e.g., MNEC-2026-015)"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm uppercase focus:border-cyan-600 focus:outline-none"
                  />
                  <input
                    type="text"
                    value={singleAssignedName}
                    onChange={(e) => setSingleAssignedName(e.target.value)}
                    placeholder="Assigned Member Name (Optional)"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
                  />
                  <div className="grid grid-cols-2 gap-2.5">
                    <input
                      type="text"
                      value={singleBatch}
                      onChange={(e) => setSingleBatch(e.target.value)}
                      placeholder="Batch (e.g., NSE-10)"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-xs focus:border-cyan-600 focus:outline-none"
                    />
                    <input
                      type="text"
                      value={singleStudentId}
                      onChange={(e) => setSingleStudentId(e.target.value)}
                      placeholder="Student ID"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-xs focus:border-cyan-600 focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingMemberships}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-reactor-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-reactor-800"
                  >
                    <Plus className="h-4 w-4 text-cyan-400" />
                    Register Membership ID
                  </button>
                </div>
              </form>

              <form
                onSubmit={handleBulkAddMemberships}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h2 className="text-base font-bold text-slate-900">Bulk Import Membership IDs</h2>
                <p className="mt-1 text-xs text-slate-500">
                  One entry per line: <code>MNEC-2026-020, Full Name, NSE-11, 202528012</code> (or
                  ID alone).
                </p>
                <textarea
                  rows={5}
                  required
                  value={bulkPasteInput}
                  onChange={(e) => setBulkPasteInput(e.target.value)}
                  placeholder={`MNEC-2026-020, Ayesha Rahman, NSE-11, 202528004\nMNEC-2026-021, Tanvir Ahmed, NSE-11, 202528005`}
                  className="mt-3 w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-xs focus:border-cyan-600 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={savingMemberships}
                  className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-cyan-700"
                >
                  <Upload className="h-4 w-4" />
                  Bulk Import Registry Entries
                </button>
              </form>
            </div>

            {/* Right Table: Registry Status */}
            <div className="lg:col-span-7">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="border-b border-slate-200 px-6 py-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Official Membership Registry ({memberships.length})
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 font-mono uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Membership ID</th>
                        <th className="px-4 py-3">Assigned Info</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {memberships.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                            No offline membership IDs issued yet. Add IDs on the left to enable
                            member registration.
                          </td>
                        </tr>
                      ) : (
                        memberships.map((m) => (
                          <tr key={m.id}>
                            <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                              {m.membership_number}
                            </td>
                            <td className="px-4 py-3 text-slate-600">
                              {m.assigned_name || 'Unassigned'}
                              {m.batch ? ` • ${m.batch}` : ''}
                            </td>
                            <td className="px-4 py-3">
                              {m.is_claimed ? (
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700">
                                  <CheckCircle2 className="h-3 w-3" />
                                  Claimed {m.claimed_at ? `(${formatDate(m.claimed_at)})` : ''}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-medium text-amber-800">
                                  Available
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {!m.is_claimed && (
                                <button
                                  type="button"
                                  onClick={() => handleDeleteUnclaimedMembership(m.id)}
                                  className="text-rose-600 hover:text-rose-700"
                                  title="Delete unclaimed ID"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 3: NEWS CRUD
            ==================================================================== */}
        {activeTab === 'news' && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveNews}
              className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {editingNewsId ? 'Edit News Announcement' : 'Publish News Announcement'}
                </h2>
                {editingNewsId && (
                  <button
                    type="button"
                    onClick={resetNewsForm}
                    className="text-xs text-slate-500 underline"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>

              <input
                type="text"
                required
                value={newsTitle}
                onChange={(e) => setNewsTitle(e.target.value)}
                placeholder="Headline *"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />

              <select
                value={newsCategory}
                onChange={(e) => setNewsCategory(e.target.value as NewsCategory)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              >
                {NEWS_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <textarea
                rows={2}
                required
                value={newsSummary}
                onChange={(e) => setNewsSummary(e.target.value)}
                placeholder="Short summary *"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />

              <textarea
                rows={5}
                required
                value={newsContent}
                onChange={(e) => setNewsContent(e.target.value)}
                placeholder="Full announcement body *"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />

              <div className="flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <ImagePlus className="h-4 w-4 text-cyan-700" />
                  {uploadingMediaField === 'news' ? 'Uploading...' : 'Upload Banner Image'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleAdminImageUpload(e, 'news', setNewsCoverUrl)}
                    className="hidden"
                  />
                </label>
                {newsCoverUrl && (
                  <span className="text-xs font-medium text-emerald-700">Image attached</span>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={newsFeatured}
                  onChange={(e) => setNewsFeatured(e.target.checked)}
                />
                Feature on Home Page
              </label>

              <button
                type="submit"
                disabled={savingNews}
                className="w-full rounded-xl bg-reactor-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-reactor-800"
              >
                {savingNews
                  ? 'Saving...'
                  : editingNewsId
                    ? 'Update Announcement'
                    : 'Publish Announcement'}
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {newsList.map((item) => (
                <div
                  key={item.id}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <span className="rounded bg-cyan-50 px-2 py-0.5 font-mono text-xs text-cyan-800">
                      {item.category}
                    </span>
                    <h3 className="mt-1.5 text-base font-bold text-slate-900">{item.title}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">{item.summary}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNewsId(item.id);
                        setNewsTitle(item.title);
                        setNewsCategory(item.category);
                        setNewsSummary(item.summary);
                        setNewsContent(item.content);
                        setNewsCoverUrl(item.cover_image_url ?? '');
                        setNewsFeatured(item.is_featured);
                      }}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteNews(item.id)}
                      className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 4: ACTIVITIES CRUD
            ==================================================================== */}
        {activeTab === 'activities' && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveActivity}
              className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {editingActivityId ? 'Edit Activity' : 'Add Club Activity / Event'}
                </h2>
                {editingActivityId && (
                  <button
                    type="button"
                    onClick={resetActivityForm}
                    className="text-xs text-slate-500 underline"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <input
                type="text"
                required
                value={actTitle}
                onChange={(e) => setActTitle(e.target.value)}
                placeholder="Activity / Competition Title *"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={actCategory}
                  onChange={(e) => setActCategory(e.target.value as ActivityCategory)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-cyan-600 focus:outline-none"
                >
                  {ACTIVITY_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={actYearLabel}
                  onChange={(e) => setActYearLabel(e.target.value)}
                  placeholder="Year Label (e.g., 2026)"
                  className="rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs focus:border-cyan-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="date"
                  value={actDate}
                  onChange={(e) => setActDate(e.target.value)}
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-cyan-600 focus:outline-none"
                />
                <input
                  type="text"
                  value={actLocation}
                  onChange={(e) => setActLocation(e.target.value)}
                  placeholder="Venue / Location"
                  className="rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-cyan-600 focus:outline-none"
                />
              </div>

              <textarea
                rows={2}
                required
                value={actSummary}
                onChange={(e) => setActSummary(e.target.value)}
                placeholder="Short summary *"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />

              <textarea
                rows={4}
                required
                value={actDescription}
                onChange={(e) => setActDescription(e.target.value)}
                placeholder="Full event description *"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />

              <textarea
                rows={3}
                value={actHighlightsInput}
                onChange={(e) => setActHighlightsInput(e.target.value)}
                placeholder="Key highlights (one bullet per line)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-cyan-600 focus:outline-none"
              />

              <div className="flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <ImagePlus className="h-4 w-4 text-cyan-700" />
                  {uploadingMediaField === 'activities' ? 'Uploading...' : 'Upload Event Cover'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleAdminImageUpload(e, 'activities', setActCoverUrl)}
                    className="hidden"
                  />
                </label>
                {actCoverUrl && (
                  <span className="text-xs font-medium text-emerald-700">Cover ready</span>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={actFeatured}
                  onChange={(e) => setActFeatured(e.target.checked)}
                />
                Include in Home Swiper Slider
              </label>

              <button
                type="submit"
                disabled={savingActivity}
                className="w-full rounded-xl bg-reactor-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-reactor-800"
              >
                {savingActivity
                  ? 'Saving...'
                  : editingActivityId
                    ? 'Update Activity'
                    : 'Save Activity'}
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {activitiesList.map((act) => (
                <div
                  key={act.id}
                  className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-reactor-900 px-2 py-0.5 font-mono text-xs text-cyan-300">
                        {act.category}
                      </span>
                      <span className="font-mono text-xs text-slate-500">{act.year_label}</span>
                    </div>
                    <h3 className="mt-1.5 text-base font-bold text-slate-900">{act.title}</h3>
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">{act.summary}</p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingActivityId(act.id);
                        setActTitle(act.title);
                        setActCategory(act.category);
                        setActDate(act.event_date ?? '');
                        setActYearLabel(act.year_label);
                        setActLocation(act.location ?? '');
                        setActSummary(act.summary);
                        setActDescription(act.description);
                        setActHighlightsInput((act.highlights || []).join('\n'));
                        setActCoverUrl(act.cover_image_url ?? '');
                        setActExternalLink(act.external_link ?? '');
                        setActFeatured(act.is_featured);
                      }}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteActivity(act.id)}
                      className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 5: PANEL MEMBERS CRUD
            ==================================================================== */}
        {activeTab === 'panel' && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSavePanel}
              className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {editingPanelId ? 'Edit Panel Member' : 'Add Panel / Advisor Member'}
                </h2>
                {editingPanelId && (
                  <button
                    type="button"
                    onClick={resetPanelForm}
                    className="text-xs text-slate-500 underline"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <input
                type="text"
                required
                value={panelName}
                onChange={(e) => setPanelName(e.target.value)}
                placeholder="Full Name *"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />

              <input
                type="text"
                required
                value={panelDesignation}
                onChange={(e) => setPanelDesignation(e.target.value)}
                placeholder="Designation * (e.g., President, Club Moderator)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={panelGroup}
                  onChange={(e) => setPanelGroup(e.target.value as PanelGroup)}
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-cyan-600 focus:outline-none"
                >
                  {PANEL_GROUPS.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  value={panelTenure}
                  onChange={(e) => setPanelTenure(e.target.value)}
                  placeholder="Tenure (e.g., 2026 – 2027)"
                  className="rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs focus:border-cyan-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  value={panelBatch}
                  onChange={(e) => setPanelBatch(e.target.value)}
                  placeholder="Batch (e.g., NSE-09)"
                  className="rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs focus:border-cyan-600 focus:outline-none"
                />
                <input
                  type="number"
                  value={panelOrder}
                  onChange={(e) => setPanelOrder(Number(e.target.value))}
                  placeholder="Sort Order (1 = First)"
                  className="rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs focus:border-cyan-600 focus:outline-none"
                />
              </div>

              <input
                type="email"
                value={panelEmail}
                onChange={(e) => setPanelEmail(e.target.value)}
                placeholder="Official Email (Optional)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-cyan-600 focus:outline-none"
              />

              <textarea
                rows={2}
                value={panelBio}
                onChange={(e) => setPanelBio(e.target.value)}
                placeholder="Brief role note / bio (Optional)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-cyan-600 focus:outline-none"
              />

              <div className="flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <ImagePlus className="h-4 w-4 text-cyan-700" />
                  {uploadingMediaField === 'panel' ? 'Uploading...' : 'Upload Portrait'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleAdminImageUpload(e, 'panel', setPanelPhotoUrl)}
                    className="hidden"
                  />
                </label>
                {panelPhotoUrl && (
                  <span className="text-xs font-medium text-emerald-700">Photo attached</span>
                )}
              </div>

              <button
                type="submit"
                disabled={savingPanel}
                className="w-full rounded-xl bg-reactor-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-reactor-800"
              >
                {savingPanel
                  ? 'Saving...'
                  : editingPanelId
                    ? 'Update Panel Member'
                    : 'Add to Panel'}
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {panelList.map((member) => (
                <div
                  key={member.id}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-cyan-50 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-800">
                        {member.designation}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-600">
                        {member.panel_group}
                      </span>
                    </div>
                    <h3 className="mt-1 text-base font-bold text-slate-900">{member.full_name}</h3>
                    <p className="font-mono text-xs text-slate-500">
                      {member.tenure} {member.batch ? `• ${member.batch}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPanelId(member.id);
                        setPanelName(member.full_name);
                        setPanelDesignation(member.designation);
                        setPanelGroup(member.panel_group);
                        setPanelTenure(member.tenure);
                        setPanelDeptInfo(member.department_info ?? '');
                        setPanelBatch(member.batch ?? '');
                        setPanelStudentId(member.student_id ?? '');
                        setPanelEmail(member.email ?? '');
                        setPanelLinkedin(member.linkedin_url ?? '');
                        setPanelPhotoUrl(member.photo_url ?? '');
                        setPanelBio(member.bio ?? '');
                        setPanelOrder(member.display_order);
                        setPanelIsCurrent(member.is_current);
                      }}
                      className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePanel(member.id)}
                      className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 6: ALUMNI CRUD
            ==================================================================== */}
        {activeTab === 'alumni' && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveAlumni}
              className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {editingAlumniId ? 'Edit Alumni Profile' : 'Add MNEC Alumni Profile'}
                </h2>
                {editingAlumniId && (
                  <button
                    type="button"
                    onClick={resetAlumniForm}
                    className="text-xs text-slate-500 underline"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <input
                type="text"
                required
                value={alumName}
                onChange={(e) => setAlumName(e.target.value)}
                placeholder="Full Name *"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />

              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  required
                  value={alumBatch}
                  onChange={(e) => setAlumBatch(e.target.value)}
                  placeholder="Batch * (e.g., NSE-04)"
                  className="rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs focus:border-cyan-600 focus:outline-none"
                />
                <input
                  type="number"
                  value={alumGradYear}
                  onChange={(e) => setAlumGradYear(e.target.value)}
                  placeholder="Graduation Year (e.g., 2022)"
                  className="rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs focus:border-cyan-600 focus:outline-none"
                />
              </div>

              <input
                type="text"
                required
                value={alumPastRole}
                onChange={(e) => setAlumPastRole(e.target.value)}
                placeholder="Past MNEC Role * (e.g., General Secretary)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-cyan-600 focus:outline-none"
              />

              <input
                type="text"
                required
                value={alumPosition}
                onChange={(e) => setAlumPosition(e.target.value)}
                placeholder="Current Role / Title *"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-cyan-600 focus:outline-none"
              />

              <input
                type="text"
                required
                value={alumOrg}
                onChange={(e) => setAlumOrg(e.target.value)}
                placeholder="Current Institution / Company * (e.g., BAEC / Rooppur NPP)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-cyan-600 focus:outline-none"
              />

              <input
                type="text"
                value={alumLocation}
                onChange={(e) => setAlumLocation(e.target.value)}
                placeholder="City / Country (Optional)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-cyan-600 focus:outline-none"
              />

              <input
                type="url"
                value={alumLinkedin}
                onChange={(e) => setAlumLinkedin(e.target.value)}
                placeholder="LinkedIn URL (Optional)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-cyan-600 focus:outline-none"
              />

              <div className="flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <ImagePlus className="h-4 w-4 text-cyan-700" />
                  {uploadingMediaField === 'alumni' ? 'Uploading...' : 'Upload Portrait'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleAdminImageUpload(e, 'alumni', setAlumPhotoUrl)}
                    className="hidden"
                  />
                </label>
                {alumPhotoUrl && (
                  <span className="text-xs font-medium text-emerald-700">Portrait ready</span>
                )}
              </div>

              <button
                type="submit"
                disabled={savingAlumni}
                className="w-full rounded-xl bg-reactor-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-reactor-800"
              >
                {savingAlumni
                  ? 'Saving...'
                  : editingAlumniId
                    ? 'Update Alumni'
                    : 'Save Alumni Profile'}
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {alumniList.length === 0 ? (
                <EmptyState
                  icon={<Users className="h-6 w-6 text-cyan-600" />}
                  title="No Alumni Records Added Yet"
                  description="Add verified MNEC alumni profiles using the form on the left."
                />
              ) : (
                alumniList.map((alum) => (
                  <div
                    key={alum.id}
                    className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                  >
                    <div>
                      <span className="rounded bg-cyan-50 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-800">
                        {alum.batch}
                      </span>
                      <h3 className="mt-1 text-base font-bold text-slate-900">{alum.full_name}</h3>
                      <p className="text-xs text-slate-600">
                        {alum.current_position} at <strong>{alum.current_organization}</strong> •
                        Former {alum.past_club_role}
                      </p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAlumniId(alum.id);
                          setAlumName(alum.full_name);
                          setAlumBatch(alum.batch);
                          setAlumGradYear(alum.graduation_year ? String(alum.graduation_year) : '');
                          setAlumPastRole(alum.past_club_role);
                          setAlumPosition(alum.current_position);
                          setAlumOrg(alum.current_organization);
                          setAlumLocation(alum.location ?? '');
                          setAlumDomain(alum.research_or_industry_domain ?? '');
                          setAlumLinkedin(alum.linkedin_url ?? '');
                          setAlumPhotoUrl(alum.photo_url ?? '');
                          setAlumQuote(alum.quote ?? '');
                        }}
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteAlumni(alum.id)}
                        className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 7: ROLE-GATED RESOURCES & COURSES CRUD
            ==================================================================== */}
        {activeTab === 'resources' && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveResource}
              className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">
                  {editingResourceId ? 'Edit Member Resource' : 'Upload Member-Only Resource'}
                </h2>
                {editingResourceId && (
                  <button
                    type="button"
                    onClick={resetResourceForm}
                    className="text-xs text-slate-500 underline"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <input
                type="text"
                required
                value={resTitle}
                onChange={(e) => setResTitle(e.target.value)}
                placeholder="Course / Guide Title *"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />

              <select
                value={resCategory}
                onChange={(e) => setResCategory(e.target.value as ResourceCategory)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs focus:border-cyan-600 focus:outline-none"
              >
                {RESOURCE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <textarea
                rows={3}
                required
                value={resDescription}
                onChange={(e) => setResDescription(e.target.value)}
                placeholder="Catalog description (visible to public & members) *"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-cyan-600 focus:outline-none"
              />

              <input
                type="text"
                value={resInstructor}
                onChange={(e) => setResInstructor(e.target.value)}
                placeholder="Instructor / Prepared By (Optional)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-cyan-600 focus:outline-none"
              />

              {/* Private Storage File Upload */}
              <div className="rounded-xl border border-amber-500/30 bg-amber-50/60 p-3.5">
                <span className="block font-mono text-[11px] font-semibold uppercase text-amber-900">
                  Protected Asset (Members-Only Access)
                </span>
                <div className="mt-2 flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-reactor-900 px-3 py-2 text-xs font-semibold text-white hover:bg-reactor-800">
                    {uploadingPrivateFile ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-cyan-400" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="h-3.5 w-3.5 text-cyan-400" />
                        Upload PDF / ZIP / PPTX
                      </>
                    )}
                    <input
                      type="file"
                      onChange={handlePrivateFileUpload}
                      disabled={uploadingPrivateFile}
                      className="hidden"
                    />
                  </label>
                  {resStoragePath && (
                    <span className="font-mono text-[11px] text-emerald-800">
                      Stored: {resStoragePath}
                    </span>
                  )}
                </div>

                <input
                  type="url"
                  value={resExternalUrl}
                  onChange={(e) => setResExternalUrl(e.target.value)}
                  placeholder="OR paste external course URL (https://...)"
                  className="mt-2.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs focus:border-cyan-600 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingResource || uploadingPrivateFile}
                className="w-full rounded-xl bg-reactor-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-reactor-800"
              >
                {savingResource
                  ? 'Saving...'
                  : editingResourceId
                    ? 'Update Resource'
                    : 'Publish Gated Resource'}
              </button>
            </form>

            <div className="space-y-3 lg:col-span-7">
              {resourcesList.length === 0 ? (
                <EmptyState
                  icon={<FolderLock className="h-6 w-6 text-cyan-600" />}
                  title="No Resources Uploaded Yet"
                  description="Upload course PDFs, simulation guides, or lecture modules on the left."
                />
              ) : (
                resourcesList.map((res) => {
                  const asset = resourceAssetsMap[res.id];
                  return (
                    <div
                      key={res.id}
                      className="flex items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-cyan-50 px-2 py-0.5 font-mono text-xs font-semibold text-cyan-800">
                            {res.category}
                          </span>
                          <span className="font-mono text-xs text-slate-500">
                            {res.file_type} {res.file_size_label ? `(${res.file_size_label})` : ''}
                          </span>
                        </div>
                        <h3 className="mt-1 text-base font-bold text-slate-900">{res.title}</h3>
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                          {res.description}
                        </p>
                        {asset && (
                          <p className="mt-1.5 font-mono text-[11px] text-emerald-700">
                            {asset.storage_path
                              ? `Private Bucket: ${asset.storage_path}`
                              : `External Link: ${asset.external_url}`}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingResourceId(res.id);
                            setResTitle(res.title);
                            setResCategory(res.category);
                            setResDescription(res.description);
                            setResFileType(res.file_type);
                            setResFileSize(res.file_size_label ?? '');
                            setResInstructor(res.instructor_or_author ?? '');
                            setResCoverUrl(res.cover_image_url ?? '');
                            setResStoragePath(asset?.storage_path ?? '');
                            setResExternalUrl(asset?.external_url ?? '');
                          }}
                          className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteResource(res.id)}
                          className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ====================================================================
            TAB 8: GALLERY PHOTO MANAGEMENT
            ==================================================================== */}
        {activeTab === 'gallery' && (
          <div className="mt-8 grid gap-8 lg:grid-cols-12">
            <form
              onSubmit={handleSaveGallery}
              className="space-y-3.5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
            >
              <h2 className="text-base font-bold text-slate-900">Upload Event Photograph</h2>

              <input
                type="text"
                required
                value={galTitle}
                onChange={(e) => setGalTitle(e.target.value)}
                placeholder="Photo Title *"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-cyan-600 focus:outline-none"
              />

              <div className="grid grid-cols-3 gap-2.5">
                <input
                  type="text"
                  required
                  value={galEventName}
                  onChange={(e) => setGalEventName(e.target.value)}
                  placeholder="Event Name *"
                  className="col-span-2 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:border-cyan-600 focus:outline-none"
                />
                <input
                  type="number"
                  required
                  value={galEventYear}
                  onChange={(e) => setGalEventYear(Number(e.target.value))}
                  placeholder="Year *"
                  className="rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs focus:border-cyan-600 focus:outline-none"
                />
              </div>

              <textarea
                rows={2}
                value={galCaption}
                onChange={(e) => setGalCaption(e.target.value)}
                placeholder="Caption / Context (Optional)"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-xs focus:border-cyan-600 focus:outline-none"
              />

              <div className="flex items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <ImagePlus className="h-4 w-4 text-cyan-700" />
                  {uploadingMediaField === 'gallery' ? 'Uploading...' : 'Select Photo File *'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleAdminImageUpload(e, 'gallery', setGalImageUrl)}
                    className="hidden"
                  />
                </label>
                {galImageUrl && (
                  <span className="text-xs font-medium text-emerald-700">Photo uploaded</span>
                )}
              </div>

              {galImageUrl && (
                <img
                  src={galImageUrl}
                  alt="Gallery upload preview"
                  className="max-h-40 rounded-xl border border-slate-200 object-cover"
                />
              )}

              <button
                type="submit"
                disabled={savingGallery}
                className="w-full rounded-xl bg-reactor-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-reactor-800"
              >
                {savingGallery ? 'Publishing...' : 'Add Photo to Gallery'}
              </button>
            </form>

            <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
              {galleryList.length === 0 ? (
                <div className="sm:col-span-2">
                  <EmptyState
                    icon={<Camera className="h-6 w-6 text-cyan-600" />}
                    title="No Gallery Photos Uploaded Yet"
                    description="Upload event photos on the left to populate the public Gallery carousel and lightbox."
                  />
                </div>
              ) : (
                galleryList.map((photo) => (
                  <div
                    key={photo.id}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    <img
                      src={photo.image_url}
                      alt={photo.title}
                      className="h-40 w-full object-cover"
                    />
                    <div className="flex items-start justify-between gap-2 p-4">
                      <div>
                        <span className="font-mono text-[11px] text-cyan-700">
                          {photo.event_name} ({photo.event_year})
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">{photo.title}</h3>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteGallery(photo.id)}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </PageWrapper>
  );
};
