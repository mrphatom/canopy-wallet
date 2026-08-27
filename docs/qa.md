# Canopy Wallet — Quality Assurance Record

## Release candidate: `v0.2.0`

This record covers the mobile-browser/PWA expansion on 2026-08-27. It distinguishes deterministic local verification from browser checks and from scenarios that were intentionally not performed.

| Gate | Result | Evidence |
| --- | --- | --- |
| Lint | Passed | `pnpm lint` completed without ESLint findings. |
| Unit tests | Passed | `pnpm test` completed **16** deterministic Vitest tests: vault encryption/unlock, transaction validation and cost rules, extension/browser/volatile platform selection, IndexedDB encrypted-record persistence, session volatility, clear, and explicit database-connection cleanup. |
| Production build | Passed | Strict TypeScript compilation and Vite build completed. The initial shell was 430.08 kB minified / 126.55 kB gzip; deferred vault/signing chunks remain separate. This is a bundle observation, not a Core Web Vitals claim. |
| PWA policy | Passed | `verify:pwa` confirmed root-scoped standalone manifest, required built icons, static-only worker cache policy, and offline shell fallback. |
| Extension policy | Passed | `verify:extension` confirmed MV3, exact local storage permission, one Sepolia endpoint, no content scripts, and no external connection API. |
| Dependency audit | Passed | `pnpm audit --prod --audit-level=high` reported no known vulnerabilities. |

## Browser verification

The production Vite artifact was served over HTTPS and loaded in standard browser mode. The onboarding screen identified its **Mobile web mode** and did not report console errors. The initial browser-storage check completed earlier in the same mobile expansion with disposable account data only: encrypted vault creation, one-time recovery acknowledgement, lock, browser reload persistence, and local-vault removal all completed before the test vault was removed. No browser cookie, local-storage token, recovery phrase, private key, or password was inspected during this QA work.

The in-page install affordance appeared in the Chromium browser used for verification. The code path is browser-conditional: `beforeinstallprompt` is used when provided, while iOS renders native Add-to-Home-Screen guidance. The mobile navigation was checked through build/type verification and browser rendering; no claim is made for iOS/Android device-storage resilience because no physical-device matrix was exercised.

## Security and scope checks

The pre-commit scan passed `git diff --check` and found no secret-like private-key/API-key/PEM patterns in the source diff. Source inspection found no `localStorage`, `dangerouslySetInnerHTML`, `postMessage` bridge, mainnet implementation, content script, or arbitrary runtime cache policy. The only source scan matches were expected defensive text: the native transfer UI states that mainnet is rejected, and the policy verifiers reject prohibited cache/content-script configurations. The public-address copy control now reports success only after the browser Clipboard API accepts the action and provides a non-sensitive manual-selection fallback on denial.

No funded testnet transfer was signed or broadcast. The send path is verified through deterministic preflight and error-state behavior; a confirmed transfer and receipt tracking require a separately funded Sepolia account and an explicit user decision. The project remains unaudited and unsuitable for real funds.
