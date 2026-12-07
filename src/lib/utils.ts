import { supabase } from './supabase';
import type { PublicAuthorProfile } from '../types/database';

export function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  const suffix = Math.random().toString(36).substring(2, 6);
  return `${base || 'entry'}-${suffix}`;
}

export function formatDate(dateString: string | null | undefined): string {
  if (!dateString) return 'Date TBA';
  const parsed = new Date(dateString);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function estimateReadTime(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 210));
  return `${minutes} min read`;
}

/**
 * Fetches public-safe author metadata for a list of user UUIDs without relying
 * on PostgREST foreign-key inference across SQL views.
 */
export async function fetchAuthorMap(
  authorIds: Array<string | null | undefined>
): Promise<Record<string, PublicAuthorProfile>> {
  const uniqueIds = Array.from(new Set(authorIds.filter((id): id is string => Boolean(id))));
  if (uniqueIds.length === 0) return {};

  const { data, error } = await supabase
    .from('public_author_profiles')
    .select('id, full_name, batch, avatar_url, role')
    .in('id', uniqueIds);

  if (error || !data) return {};

  return data.reduce<Record<string, PublicAuthorProfile>>((acc, item) => {
    acc[item.id] = item as PublicAuthorProfile;
    return acc;
  }, {});
}

/**
 * Uploads an image file to the `public-media` bucket and returns its public URL.
 */
export async function uploadPublicMedia(file: File, folderPath: string): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
  const fullPath = `${folderPath}/${safeName}`;

  const { error: uploadError } = await supabase.storage
    .from('public-media')
    .upload(fullPath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw new Error(uploadError.message);
  }

  const { data } = supabase.storage.from('public-media').getPublicUrl(fullPath);
  return data.publicUrl;
}

/**
 * Uploads a member-only resource file (PDF, ZIP, PPTX, etc.) to the private `member-resources` bucket.
 */
export async function uploadPrivateResource(file: File): Promise<string> {
  const ext = file.name.split('.').pop()?.toLowerCase() || 'pdf';
  const safeName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${ext}`;
  const fullPath = `catalog/${safeName}`;

  const { error } = await supabase.storage
    .from('member-resources')
    .upload(fullPath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    throw new Error(error.message);
  }

  return fullPath;
}

/**
 * Generates a 1-hour signed download URL for an authenticated MNEC member.
 */
export async function getSignedResourceUrl(storagePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from('member-resources')
    .createSignedUrl(storagePath, 3600);

  if (error || !data?.signedUrl) {
    throw new Error(error?.message || 'Unable to generate secure download link.');
  }

  return data.signedUrl;
}
