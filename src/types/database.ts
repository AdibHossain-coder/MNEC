export type UserRole = 'member' | 'admin';

export type NewsCategory =
  | 'Announcement'
  | 'Event Notice'
  | 'Achievement'
  | 'Department Update'
  | 'Recruitment';

export type ArticleCategory =
  | 'Nuclear Technology'
  | 'Reactor Physics'
  | 'Research Summary'
  | 'Radiation Protection'
  | 'Opinion & Policy'
  | 'Simulation & Computing';

export type ArticleStatus = 'pending' | 'approved' | 'rejected';

export type ReactionType = 'like' | 'insightful' | 'applause';

export type CommentEntryType = 'comment' | 'question' | 'answer';

export type PanelGroup = 'Faculty Advisory' | 'Executive Committee' | 'Past Leadership';

export type ActivityCategory =
  | 'Workshop'
  | 'Seminar'
  | 'Competition'
  | 'Industrial Visit'
  | 'Webinar'
  | 'Publication'
  | 'Campus Event';

export type ResourceCategory =
  | 'Course Module'
  | 'Simulation Guide'
  | 'Lecture Notes'
  | 'Research Paper'
  | 'Safety & Radiation'
  | 'Software Toolkit';

export interface ValidMembership {
  id: string;
  membership_number: string;
  assigned_student_id: string | null;
  assigned_name: string | null;
  batch: string | null;
  is_claimed: boolean;
  claimed_by: string | null;
  claimed_at: string | null;
  created_by: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  full_name: string;
  email: string;
  student_id: string;
  batch: string;
  membership_number: string;
  role: UserRole;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
  updated_at: string;
}

export interface PublicAuthorProfile {
  id: string;
  full_name: string;
  batch: string;
  avatar_url: string | null;
  role: UserRole;
}

export interface NewsItem {
  id: string;
  title: string;
  slug: string;
  category: NewsCategory;
  summary: string;
  content: string;
  cover_image_url: string | null;
  is_featured: boolean;
  published_at: string;
  author_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Article {
  id: string;
  author_id: string;
  title: string;
  slug: string;
  category: ArticleCategory;
  tags: string[];
  excerpt: string;
  body: string;
  cover_image_url: string | null;
  status: ArticleStatus;
  admin_review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ArticleReaction {
  id: string;
  article_id: string;
  user_id: string;
  reaction_type: ReactionType;
  created_at: string;
}

export interface ArticleComment {
  id: string;
  article_id: string;
  author_id: string;
  parent_id: string | null;
  entry_type: CommentEntryType;
  body: string;
  is_resolved: boolean;
  created_at: string;
  updated_at: string;
}

export interface PanelMember {
  id: string;
  full_name: string;
  designation: string;
  panel_group: PanelGroup;
  tenure: string;
  department_info: string | null;
  batch: string | null;
  student_id: string | null;
  email: string | null;
  linkedin_url: string | null;
  photo_url: string | null;
  bio: string | null;
  display_order: number;
  is_current: boolean;
  created_at: string;
  updated_at: string;
}

export interface AlumniMember {
  id: string;
  full_name: string;
  batch: string;
  graduation_year: number | null;
  past_club_role: string;
  current_position: string;
  current_organization: string;
  location: string | null;
  research_or_industry_domain: string | null;
  linkedin_url: string | null;
  photo_url: string | null;
  quote: string | null;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface ActivityItem {
  id: string;
  title: string;
  slug: string;
  category: ActivityCategory;
  event_date: string | null;
  year_label: string;
  location: string | null;
  summary: string;
  description: string;
  highlights: string[];
  cover_image_url: string | null;
  external_link: string | null;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface ResourceCatalogItem {
  id: string;
  title: string;
  slug: string;
  category: ResourceCategory;
  description: string;
  cover_image_url: string | null;
  file_type: string;
  file_size_label: string | null;
  instructor_or_author: string | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface ResourceAsset {
  resource_id: string;
  storage_path: string | null;
  external_url: string | null;
  access_notes: string | null;
  updated_at: string;
}

export interface GalleryPhoto {
  id: string;
  title: string;
  caption: string | null;
  event_name: string;
  event_year: number;
  image_url: string;
  photographer: string | null;
  is_featured: boolean;
  display_order: number;
  created_at: string;
}

export interface AboutSection {
  id: string;
  section_key: string;
  title: string;
  subtitle: string | null;
  body: string;
  bullet_items: unknown;
  metadata: Record<string, unknown>;
  display_order: number;
  updated_at: string;
}

export interface MembershipVerificationResult {
  valid: boolean;
  claimed: boolean;
  message: string;
}
