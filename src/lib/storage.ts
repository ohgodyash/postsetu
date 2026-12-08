import { createClient } from "@/lib/supabase/client";

export const POST_MEDIA_BUCKET = "post-media";
export const MAX_MEDIA_BYTES = 8 * 1024 * 1024; // 8 MB (Meta Instagram limit)
export const ALLOWED_MEDIA_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export function validateImageFile(file: File): string | null {
  if (
    !ALLOWED_MEDIA_TYPES.includes(
      file.type as (typeof ALLOWED_MEDIA_TYPES)[number]
    )
  ) {
    return "Please choose a JPG, PNG, or WebP image.";
  }
  if (file.size > MAX_MEDIA_BYTES) {
    return "Image must be 8 MB or smaller.";
  }
  return null;
}

export interface UploadedMediaResult {
  path: string;
  publicUrl: string;
}

export async function uploadPostImage(
  userId: string,
  file: File
): Promise<UploadedMediaResult> {
  const validationError = validateImageFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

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

  return { path: filePath, publicUrl };
}

export async function deletePostImage(path: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.storage
    .from(POST_MEDIA_BUCKET)
    .remove([path]);

  if (error) {
    throw new Error(error.message);
  }
}
