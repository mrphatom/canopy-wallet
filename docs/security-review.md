# Canopy Wallet — Security Review

## Review scope

This review covers the browser/PWA and Chromium MV3 vault boundaries in the `v0.2.0` mobile expansion. It is a source-and-test review, **not** an independent audit or a claim that Canopy Wallet is suitable for real-value custody.

| Boundary | Stored or received data | Control | Residual risk |
| --- | --- | --- | --- |
| Vault persistence | Encrypted `VaultRecord` only. | PBKDF2-derived non-extractable AES-GCM key; random salt/IV; no intentional plaintext persistence. | Local browser/profile compromise and weak passwords can defeat or attack local custody. |
| Browser/PWA storage | IndexedDB record scoped to one origin. | Session address remains process-memory-only; reset deletes the record; adapter can close its database connection. | Browser quotas, eviction, cleared site data, or a different browser/profile can remove or isolate the vault. |
| PWA worker | Static root shell and Vite asset files only. | Explicit shell/`/assets/` allowlist; no navigation caching, no dynamic route cache, no RPC cache. | A future worker change needs equivalent review because workers can intercept requests.[1] |
| Extension storage | Local encrypted envelope and public session address. | MV3, trusted-context storage access, exact minimal permission/host policy. | Malicious extensions, browser defects, profile compromise, and distribution compromise remain out of scope. |
| Chain/RPC | Sepolia network ID, balance, gas, fee, transaction/receipt responses. | Exact `11155111` check, HTTPS endpoint, safe error mapping, no silent endpoint rotation. | A reachable endpoint can still be wrong, unavailable, or misleading. |
| Send form | Recipient and amount chosen by the user. | Recipient/value validation, native-only payload policy, max-cost preflight, review sheet, no automatic retry. | A user can still approve the wrong recipient or value. |

## Storage assessment

IndexedDB is asynchronous, transactional client-side storage and follows the same-origin model.[2] Canopy uses it only after encryption, treats browser-managed persistence as fallible, and describes storage loss plainly in the interface. The PWA and extension intentionally use different adapters: they cannot silently migrate a vault across browser and extension trust boundaries.

The vault password, private key, and recovery phrase must not enter URLs, console logs, toast details, analytics, test snapshots, images, or version control. React renders text through its normal escaping behavior; this codebase does not use unsafe HTML rendering, injected scripts, embedded iframes, `postMessage` handling, or remote executable code.

## PWA cache review

The PWA manifest and service worker permit a browser to offer a standalone installation where supported.[3] The worker is intentionally restricted because it can act as a proxy between an application and the network.[1] It precaches only the locked application shell and caches only same-origin static build resources. It does not cache `fetch` responses merely because they are same-origin, does not cache navigation responses, and has no JSON-RPC hostname/string in its source.

An offline app shell is not an offline blockchain wallet. It may present the locked UI and allow local decryption where browser data exists, but transaction actions require connectivity and do not queue, simulate, sign, or broadcast while the network is unavailable.

## Required controls before scope expansion

Mainnet, multi-chain support, contract interaction, third-party indexers, dApp injection, biometrics, native secure storage, background services, hardware wallets, and remote backup each require a new threat model, security review, test plan, user confirmation model, and external audit consideration. No present implementation or documentation should be read as approval for those additions.

## References

[1]: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API "MDN: Service Worker API"
[2]: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API "MDN: IndexedDB API"
[3]: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable "MDN: Making PWAs installable"
