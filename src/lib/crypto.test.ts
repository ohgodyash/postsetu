import test from "node:test";
import assert from "node:assert/strict";
import { decryptToken, encryptToken } from "./crypto.ts";

test("encryptToken and decryptToken round-trip with TOKEN_ENCRYPTION_KEY", () => {
  const prevKey = process.env.TOKEN_ENCRYPTION_KEY;
  process.env.TOKEN_ENCRYPTION_KEY =
    "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

  try {
    const raw = "EAABsbCS1iHgBO_test_meta_token";
    const encrypted1 = encryptToken(raw);
    const encrypted2 = encryptToken(raw);

    assert.ok(encrypted1.startsWith("enc:v1:"));
    assert.notEqual(encrypted1, encrypted2); // random IV per call
    assert.equal(decryptToken(encrypted1), raw);
    assert.equal(decryptToken(encrypted2), raw);
  } finally {
    if (prevKey === undefined) {
      delete process.env.TOKEN_ENCRYPTION_KEY;
    } else {
      process.env.TOKEN_ENCRYPTION_KEY = prevKey;
    }
  }
});

test("decryptToken rejects tampered ciphertext", () => {
  const prevKey = process.env.TOKEN_ENCRYPTION_KEY;
  process.env.TOKEN_ENCRYPTION_KEY =
    "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

  try {
    const encrypted = encryptToken("secret-token");
    const tampered = encrypted.slice(0, -2) + "ff";
    assert.throws(() => decryptToken(tampered));
  } finally {
    if (prevKey === undefined) {
      delete process.env.TOKEN_ENCRYPTION_KEY;
    } else {
      process.env.TOKEN_ENCRYPTION_KEY = prevKey;
    }
  }
});

test("decryptToken passes through legacy plaintext tokens", () => {
  assert.equal(decryptToken("legacy_plain_token"), "legacy_plain_token");
});
