import crypto from "node:crypto";
import { getSupabaseEnv } from "@/lib/supabase/config";

export const MIN_PASSWORD_LENGTH = 8;

export function validatePasswordStrength(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `Password must be at least ${MIN_PASSWORD_LENGTH} characters long.`;
  }
  return null;
}

/**
 * Ensures any media URL submitted to publish/schedule routes belongs strictly
 * to the authenticated user's folder inside PostSetu's Supabase Storage bucket.
 */
export function isValidUserMediaUrl(mediaUrl: string, userId: string): boolean {
  const { url: supabaseOrigin } = getSupabaseEnv();
  if (!supabaseOrigin) {
    return false;
  }

  try {
    const parsed = new URL(mediaUrl);
    const expectedPrefix = `/storage/v1/object/public/post-media/${userId}/`;
    return (
      parsed.origin === supabaseOrigin &&
      parsed.pathname.startsWith(expectedPrefix) &&
      !parsed.pathname.includes("..")
    );
  } catch {
    return false;
  }
}

export function safeTimingEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}
