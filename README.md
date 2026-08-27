# Canopy Wallet

**Canopy Wallet** is a mobile-first, testnet-only self-custody wallet foundation for Ethereum Sepolia. It runs in a normal browser, can be installed as a Progressive Web App (PWA) where the browser supports it, and also packages as a minimal Chromium Manifest V3 extension. The project demonstrates local encrypted vault storage, explicit native-transfer review, and a deliberately narrow security surface in React and TypeScript.

> **Do not use with real funds.** Canopy has not received an independent security audit. It supports **Sepolia native ETH only** and is a reviewable engineering project, not a provider-grade custody product.

## What is implemented

Canopy creates a new EVM account or imports one test private key, then stores only an AES-GCM-encrypted vault envelope. The decrypted signer is retained only in active application memory after local password unlock. A send flow validates recipient and amount, checks Sepolia identity, reads balance and fee data, estimates gas, presents the maximum total cost, and requires a specific review action before one broadcast attempt.

| Area | Browser/PWA implementation | Chromium extension implementation | Deliberate boundary |
| --- | --- | --- | --- |
| Persistent vault | Encrypted envelope in origin-scoped IndexedDB. | Encrypted envelope in `chrome.storage.local`. | No plaintext key, recovery phrase, or password is intentionally persisted. |
| Session metadata | Held only in process memory. | Public address uses extension session storage. | Browser/PWA mode never makes session metadata durable. |
| Installation | Manifest, 192/512px icons, standalone display, and a static-shell service worker. | MV3 popup and minimal background worker. | PWA availability and install UI depend on the browser and platform. |
| Network | Exact Sepolia chain ID `11155111`. | Exact Sepolia chain ID `11155111`. | No mainnet, arbitrary networks, or automatic endpoint switching. |
| Transfers | Native ETH with review-first preflight. | Native ETH with review-first preflight. | No tokens, contracts, approvals, swaps, NFTs, batches, or automatic retries. |

## Run locally

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm test
pnpm build
pnpm preview --host 0.0.0.0 --port 4175
```

`pnpm build` produces one Vite artifact and runs two independent policy checks: `verify:pwa` validates the built manifest, icons, static-only cache rule, and offline shell fallback; `verify:extension` rejects weakened MV3 permissions, content scripts, wildcard host access, external connections, or a weak extension CSP.

For PWA testing, serve the production build over HTTPS or localhost. Chromium-based browsers require a manifest containing a name, 192px and 512px icons, `start_url`, display mode, and no related native-app preference for install promotion; the in-page install button relies on `beforeinstallprompt`, which iOS does not support.[1] Canopy therefore shows platform-specific Add-to-Home-Screen guidance on iOS instead of promising a universal button.

To inspect the extension, run `pnpm build`, open `chrome://extensions`, enable **Developer mode**, choose **Load unpacked**, and select `dist/`.

## Storage and recovery expectations

Browser/PWA storage is local to the current browser origin. IndexedDB is asynchronous, transactional, subject to same-origin controls, and governed by browser quota/eviction behavior; clearing site data or browser eviction can remove the encrypted vault.[2] An installed PWA does **not** create a native secure enclave, automatic backup, or cross-browser sync. Extension and browser/PWA vaults are separate and do not migrate automatically.

Write the recovery phrase down offline during account creation. The phrase is presented once and is cleared from interface state when the flow is completed. Canopy does not provide remote backup, account recovery, or support-assisted restoration.

## PWA offline posture

Canopy’s service worker uses an explicit cache policy: it precaches the locked application shell and may runtime-cache only same-origin static build assets under `/assets/`. It does not intercept or cache cross-origin RPC traffic, browser vault data, dynamic application data, exports, or arbitrary same-origin paths. Service workers can intercept requests and control granular caching, which is why the scope is intentionally conservative.[3]

The cached shell can render without a connection. Unlocking a locally stored vault remains a local operation, but balance reads, transfer preflight, broadcast, confirmation, and live network status still require a reachable Sepolia RPC endpoint. Browser online/offline signals are advisory only and are never treated as proof that RPC is available.

## Security posture

Canopy derives a non-extractable AES-GCM key from the local password via PBKDF2 and a fresh random salt, then persists an encrypted envelope only. Web Crypto documents PBKDF2 as a password-derived-key mechanism and AES-GCM as a supported derived-key target.[4] The extension path uses Manifest V3 and restricts extension storage to trusted contexts; Chrome documents both MV3’s packaged-code model and extension-storage access controls.[5] [6]

This project does **not** defend against a compromised device or browser profile, malicious extensions, malicious dependencies, endpoint compromise, unsafe passwords, malicious recovery handling, or a user deliberately approving an incorrect recipient. It contains no independent audit, warranty, or provider-parity claim. Read the [security review](docs/security-review.md), [UX architecture](docs/ux-architecture.md), [state matrix](docs/state-matrix.md), and [full specification](SPEC.md) before reusing any part of the project.

## Scope intentionally deferred

Hardware-backed keys, native keychain/Secure Enclave integration, mnemonic import, multi-account derivation, tokens, NFT handling, swaps, dApp injection, EIP-1193 provider support, transaction-history indexing, phishing detection, remote backups, telemetry, mainnet, and real-fund validation are deferred. Each needs its own product decision, threat model, testing strategy, and security review.

## License

MIT. See [LICENSE](LICENSE).

## References

[1]: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable "MDN: Making PWAs installable"
[2]: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API "MDN: IndexedDB API"
[3]: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API "MDN: Service Worker API"
[4]: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey "MDN: SubtleCrypto.deriveKey"
[5]: https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3 "Chrome for Developers: Manifest V3"
[6]: https://developer.chrome.com/docs/extensions/reference/api/storage "Chrome for Developers: chrome.storage"
