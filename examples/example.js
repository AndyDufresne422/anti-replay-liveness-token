import { issueToken } from "../src/index.js";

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
