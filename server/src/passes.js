import { createHash, randomBytes } from "node:crypto";

function fail(code) {
  const err = new Error(code);
  err.code = code;
  return err;
}

/// In-memory desk of API keys for active Passes. The raw key is returned once.
export function createDesk() {
  const keys = new Map();
  return {
    /// Issue a key for a subscriber whose pass expires after `now`.
    /// Returns `{ token, subscriber, expiresAt }`. Throws `pass_expired` or `bad_pass`.
    issue(subscriber, expiresAt, now) {
      if (!subscriber || typeof expiresAt !== "number" || typeof now !== "number") throw fail("bad_pass");
      if (now >= expiresAt) throw fail("pass_expired");
      const token = `aesum_${randomBytes(24).toString("base64url")}`;
      const hash = createHash("sha256").update(token).digest("hex");
      keys.set(hash, { subscriber, expiresAt });
      return { token, subscriber, expiresAt };
    },
    /// Resolve a raw key. Throws `unknown_key` or `pass_expired`.
    lookup(token, now) {
      if (typeof token !== "string" || !token.startsWith("aesum_")) throw fail("unknown_key");
      const hash = createHash("sha256").update(token).digest("hex");
      const row = keys.get(hash);
      if (!row) throw fail("unknown_key");
      if (now >= row.expiresAt) throw fail("pass_expired");
      return { subscriber: row.subscriber, expiresAt: row.expiresAt };
    },
  };
}
