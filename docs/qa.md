# Quality Assurance Record

## Automated checks

The local suite contains nine deterministic tests. It verifies successful native-transfer drafting, rejection of malformed recipient/amount input, Sepolia-only network enforcement, exact maximum-cost arithmetic, safe user-facing error mapping, ciphertext-only vault persistence, correct-password unlock, wrong-password rejection, and minimum password enforcement.

The initial production build revealed a large monolithic Ethers bundle. The first corrective step was replacing root imports with documented Ethers subpaths; it did not materially reduce the critical initial chunk. The code was then reorganized so the locked/onboarding shell loads storage and UI only, while cryptographic wallet and RPC code is dynamically imported at the action boundary. The resulting production output had no chunk above 500 kB, with a 418 kB initial minified JavaScript chunk and deferred wallet/signing chunks. This is a bundle observation, not a claim of real-device performance or Core Web Vitals compliance.

## Browser verification

Local-preview QA confirmed the first-render onboarding view, creation form, encrypted vault creation, one-time recovery acknowledgement, lock transition, correct-password unlock, live Sepolia account read, and malformed-recipient preflight refusal. The local development view correctly labels its memory-only storage boundary. Browser QA found a generic error text for malformed recipient input; a red regression test was added, then the mapper was changed to preserve a small allowlist of safe local validation errors while still redacting arbitrary RPC errors. A second browser check confirmed that transient recovery state cannot render an empty phrase surface after an interrupted refresh.

No transfer was confirmed or broadcast during QA. The generated local-preview account was memory-only and cleared by the dev-refresh safety guard.

## Release checks

The release candidate passed ESLint, nine Vitest checks, strict TypeScript compilation, Vite production build, and the bespoke manifest-policy verifier. `pnpm audit --prod --audit-level=high` returned no known vulnerabilities. The staged-diff scan found no credentials, plaintext test password, key containers, or build output. Source inspection found no dynamic HTML execution, Web Storage, content scripts, injected provider, raw `fetch`, or broad extension host permission.

The browser console contained only the React development-tools advisory and no application error or warning. Keyboard inspection confirmed a visible focus treatment on the onboarding primary action. Extension packaging was verified structurally from `dist/`; a Chrome profile was not modified by loading the unpacked package during the automated review.

No funded testnet transfer was signed or broadcast. The send path is verified through deterministic preflight and error-state behavior; confirmation and receipt tracking require a separately funded Sepolia account and explicit user decision.
