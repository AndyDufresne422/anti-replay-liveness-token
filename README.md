# Signed, expiring tokens for liveness sessions

Tie a selfie or liveness capture to one session and one short time window, so a recording of a successful check cannot be replayed.

## Quick start

Needs Node 18 or newer, no dependencies. From the repository folder:

```bash
cd anti-replay-liveness-token
npm test
```

## Usage

```js
import { issueToken } from "./src/index.js";

const result = issueToken(
  "sess-1",
  "server-secret",
  1700000000,
  120,
  "abc123",
  {
    "purpose": "selfie"
  },
);
console.log(result);
```

Result:

```json
"eyJleHAiOjE3MDAwMDAxMjAsImlhdCI6MTcwMDAwMDAwMCwibm9uY2UiOiJhYmMxMjMiLCJwdXJwb3NlIjoic2VsZmllIiwic2lkIjoic2Vzcy0xIn0.iEa7xdwY7iynSYqP5eGpTT9xmOo1d9B1246gic2W4KE"
```

Or from the command line:

```bash
node bin/cli.js 'sess-1' 'server-secret' 1700000000 120
```

## API

- `issueToken(sessionId, secret, now, ttl = 120, nonce = null, claims = null)`
- `verifyToken(token, secret, now, seenNonces = null)`

## Details

- The token is `base64url(payload).base64url(hmac)` where the payload is canonical JSON (sorted keys, no spaces) with the session id, issue and expiry times, a random nonce and any claims you add.
- The HMAC-SHA256 key never leaves the server. The client only carries the token back.
- Verification checks the signature in constant time, then the expiry, then whether the nonce was already seen (you hand it a list or set of used nonces).
- Session ids are limited to letters, digits, underscore and dash to keep the canonical form identical in every language.

## What it does not do

- This protects the session, not the camera. It does not detect a presentation attack by itself. That is the job of the liveness model.
- Keep the used-nonce store somewhere shared (Redis or your database) if you run more than one server, and expire entries with the token.
- Rotate the key on a schedule and keep it out of client code.

## Tests

Run `node --test`. The cases in `test/cases.json` come from published examples where those exist and from hand-checked values otherwise.

## Production use

The check this token protects is the liveness model itself. FaceOnLive's liveness detection SDK provides passive liveness checks, and you can bind its result to a session token like this one.

[FaceOnLive](https://faceonlive.com) · [GitHub](https://github.com/FaceOnLive)

## License

MIT, see [LICENSE](LICENSE).
