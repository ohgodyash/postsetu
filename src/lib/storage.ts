import { createClient } from "@/lib/supabase/client";

export const POST_MEDIA_BUCKET = "post-media";
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB (Supabase free tier limit)

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const ALLOWED_VIDEO_TYPES = [
  "video/mp4",
  "video/quicktime",
] as const;

export type MediaKind = "image" | "video";

export function detectMediaKind(mimeType: string): MediaKind | null {
  if (
    ALLOWED_IMAGE_TYPES.includes(
      mimeType as (typeof ALLOWED_IMAGE_TYPES)[number]
    )
  ) {
    return "image";
  }
  if (
    ALLOWED_VIDEO_TYPES.includes(
      mimeType as (typeof ALLOWED_VIDEO_TYPES)[number]
    )
  ) {
    return "video";
  }
  return null;
}

export function validateMediaFile(file: File): string | null {
  const kind = detectMediaKind(file.type);
  if (!kind) {
    return "Please choose a JPG, PNG, WebP image or an MP4/MOV video.";
  }
  if (kind === "image" && file.size > MAX_IMAGE_BYTES) {
    return "Images must be 8 MB or smaller.";
  }
  if (kind === "video" && file.size > MAX_VIDEO_BYTES) {
    return "Videos must be 50 MB or smaller.";
  }
  return null;
}

export interface UploadedMediaResult {
  path: string;
  publicUrl: string;
  mediaType: MediaKind;
}

export async function uploadPostMedia(
  userId: string,
  file: File
): Promise<UploadedMediaResult> {
  const validationError = validateMediaFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const mediaType = detectMediaKind(file.type)!;
  const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
  const filePath = `${userId}/${Date.now()}-${cleanName}`;

  const supabase = createClient();
  const { error } = await supabase.storage
    .from(POST_MEDIA_BUCKET)
    .upload(filePath, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    throw new Error(error.message);
  }

  const {
    data: { publicUrl },
  } = supabase.storage.from(POST_MEDIA_BUCKET).getPublicUrl(filePath);

  return { path: filePath, publicUrl, mediaType };
}

export async function deletePostMedia(path: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.storage
    .from(POST_MEDIA_BUCKET)
    .remove([path]);

  if (error) {
    throw new Error(error.message);
  }
}
