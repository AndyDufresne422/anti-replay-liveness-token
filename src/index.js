// HMAC signed, expiring liveness-session tokens with nonce replay protection.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const RESERVED = ["sid", "iat", "exp", "nonce"];

const b64 = (buf) => Buffer.from(buf).toString("base64url");

function canon(obj) {
  return "{" + Object.keys(obj).sort().map((k) => JSON.stringify(k) + ":" + JSON.stringify(obj[k])).join(",") + "}";
}

const sig = (secret, body) => createHmac("sha256", secret).update(body).digest("base64url");

export function issueToken(sessionId, secret, now, ttl = 120, nonce = null, claims = null) {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(sessionId)) throw new Error("session_id may only contain letters, digits, _ and -, up to 64 characters");
  const payload = {};
  for (const [k, v] of Object.entries(claims || {})) {
    if (RESERVED.includes(k)) continue;
    if (!Number.isInteger(v) && !(typeof v === "string" && /^[\x00-\x7f]*$/.test(v))) throw new Error(`claim '${k}' must be an integer or an ASCII string`);
    payload[k] = v;
  }
  Object.assign(payload, { sid: sessionId, iat: now, exp: now + ttl, nonce: nonce || randomBytes(8).toString("hex") });
  const body = b64(canon(payload));
  return body + "." + sig(secret, body);
}

export function verifyToken(token, secret, now, seenNonces = null) {
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return { valid: false, reason: "malformed token", claims: null };
  const [body, given] = parts;
  const expected = Buffer.from(sig(secret, body));
  const got = Buffer.from(given);
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return { valid: false, reason: "signature mismatch", claims: null };
  let claims;
  try {
    claims = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return { valid: false, reason: "malformed token", claims: null };
  }
  if (now >= claims.exp) return { valid: false, reason: "expired", claims };
  if (seenNonces && seenNonces.includes(claims.nonce)) return { valid: false, reason: "nonce already used", claims };
  return { valid: true, reason: null, claims };
}
