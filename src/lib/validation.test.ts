import test from "node:test";
import assert from "node:assert/strict";
import {
  isValidUserMediaUrl,
  safeTimingEqual,
  validatePasswordStrength,
} from "./validation.ts";

test("validatePasswordStrength enforces minimum 8 characters", () => {
  assert.notEqual(validatePasswordStrength("1234567"), null);
  assert.equal(validatePasswordStrength("12345678"), null);
});

test("isValidUserMediaUrl allows only the user's Supabase post-media folder", () => {
  const prevUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";

  try {
    const userId = "user-123";
    assert.equal(
      isValidUserMediaUrl(
        "https://example.supabase.co/storage/v1/object/public/post-media/user-123/photo.jpg",
        userId
      ),
      true
    );
    // Reject another user's folder
    assert.equal(
      isValidUserMediaUrl(
        "https://example.supabase.co/storage/v1/object/public/post-media/other-user/photo.jpg",
        userId
      ),
      false
    );
    // Reject external SSRF URL
    assert.equal(
      isValidUserMediaUrl("https://evil.example.com/photo.jpg", userId),
      false
    );
    // Reject path traversal
    assert.equal(
      isValidUserMediaUrl(
        "https://example.supabase.co/storage/v1/object/public/post-media/user-123/../other/photo.jpg",
        userId
      ),
      false
    );
  } finally {
    if (prevUrl === undefined) {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    } else {
      process.env.NEXT_PUBLIC_SUPABASE_URL = prevUrl;
    }
  }
});

test("safeTimingEqual compares strings securely", () => {
  assert.equal(safeTimingEqual("Bearer abc", "Bearer abc"), true);
  assert.equal(safeTimingEqual("Bearer abc", "Bearer abd"), false);
  assert.equal(safeTimingEqual("short", "longer-string"), false);
});
