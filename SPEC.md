# Canopy Wallet — Mobile Browser and MV3 Wallet Specification

## Product position

Canopy Wallet is a **mobile-first browser wallet foundation for Ethereum Sepolia**. It runs as a conventional browser application, an installable PWA where supported, or a Chromium Manifest V3 extension. It creates or imports one EOA, encrypts the vault locally, displays live testnet ETH balances, prepares a native ETH transfer, requires a human-readable preflight before signing, broadcasts only after deliberate confirmation, and tracks the submitted transaction until one confirmation or a bounded failure state.

> **Maturity boundary:** Canopy is an unaudited testnet engineering project. It is not mainnet-enabled, a hardware-wallet integration, a native mobile wallet, an injected EIP-1193 provider, or a provider-parity replacement for MetaMask, Trust Wallet, Bitget Wallet, or any other custody product. It must not be used with real funds.

## Platform and capability contract

| Capability | Browser/PWA target | Chromium MV3 target | Boundary |
| --- | --- | --- | --- |
| Vault envelope | Store one already-encrypted `VaultRecord` in IndexedDB. | Store the same envelope in `chrome.storage.local`. | Separate targets do not auto-migrate, synchronize, or share vault data. |
| Session signer | Recreated after unlock and held in active application memory only. | Recreated after unlock and held in active application memory only. | Lock clears the signer and local session state. |
| Browser recovery | User-controlled recovery phrase only. | User-controlled recovery phrase only. | Clearing site data, browser eviction, profile removal, or extension removal can remove the encrypted vault. |
| PWA delivery | Root-scoped manifest, icon assets, standalone display, and static-shell worker. | Not applicable. | Browser/platform decides whether and how installation is offered. |
| Extension controls | Not applicable. | MV3, storage permission only, one Sepolia host, trusted storage contexts. | No content scripts, `postMessage` bridge, external connections, or provider injection. |
| Send | Native ETH, recipient/amount checks, network/balance/gas preflight, review, one broadcast. | Same. | No mainnet, contract `data`, tokens, approvals, swaps, NFTs, or batch execution. |

## Cryptography and persistent-data contract

The storage adapters receive only a `VaultRecord` created by the storage-agnostic vault layer. That record contains an address plus the salt, initialization vector, ciphertext, version, and PBKDF2 iteration count necessary to attempt local decryption. It must never contain a plaintext private key, password, recovery phrase, transaction draft, or raw RPC response.

The vault layer derives a non-extractable AES-GCM key from the user’s password with PBKDF2, a 16-byte random salt, a 12-byte random IV, and 310,000 iterations. Web Crypto documents `deriveKey()` as the mechanism for PBKDF2-derived material and supports AES-GCM as a target algorithm.[1] The cryptographic scheme reduces accidental storage exposure; it does not substitute for a security audit, a device trust model, or hardware-backed key custody.

## PWA and network behavior

The browser PWA references a root-scoped manifest with a standalone display mode and the 192px/512px icon sizes expected by Chromium installability checks.[2] `beforeinstallprompt` is used only when the browser exposes it; iOS does not support that event, so the UI presents Share → Add to Home Screen guidance instead.[2]

The service worker precaches a locked application shell and runtime-caches only root-shell paths and same-origin static assets under `/assets/`. It never caches navigation responses, arbitrary same-origin paths, IndexedDB data, or cross-origin RPC requests. Service workers act as request-interception proxies with granular cache control and run without DOM access; the explicit allowlist avoids silently expanding the worker’s authority when application routes evolve.[3]

The online/offline condition is advisory. Local unlock can work when the cached shell and encrypted record exist; balance reads, transfer preflight, broadcast, and confirmation require a reachable HTTPS Sepolia RPC. No chain action is queued while offline.

## Transaction state machine

```text
draft -> preflighting -> review -> broadcasting -> submitted -> confirming -> confirmed
             |              |             |              |               |
             +--------------+-------------+--------------+---------------+-> failed / unknown
```

A preflight fetches network identity, native balance, gas estimate, fee data, and total maximum cost. Failure blocks review. The interface keeps `submitted` and `confirmed` distinct, retains the transaction explorer link when it exists, and never retries a broadcast automatically. This implements the explicit built/sent/confirmed separation expected for value-moving wallet workflows.[4]

## Mobile interface and accessibility contract

The unlocked mobile application uses four user-visible sections: **Home**, **Send**, **Activity**, and **Settings**. The Home view shows only live Sepolia balance data and a public address. Send preserves form fields through preflight errors. Activity is an explicit empty local-session state rather than a fabricated history or unverified indexer result. Settings makes storage scope, installation behavior, lock, and local-vault removal visible.

The liquid-glass visual system remains subordinate to clear state. Primary controls meet a 44px-or-larger touch target, visible focus remains enabled, dialogs move focus to a safe control, the status capsule uses an `aria-live` region without sensitive strings, and reduced-motion rules retain state context while minimizing non-essential motion. These are implementation targets, not a claim of formal accessibility conformance.

## Verification and release conditions

| Gate | Evidence required |
| --- | --- |
| Vault | Encryption/unlock, wrong-password rejection, ciphertext-only persistence, IndexedDB persistence, session volatility, clear, and adapter cleanup tests. |
| PWA | Built-manifest fields/icons, static-only worker policy, no RPC cache term, and offline shell fallback verification. |
| Extension | MV3 manifest, exact permission/host allowlist, no content scripts/external connections, CSP, and background-worker inspection. |
| UI | Mobile browser entry view, lock/unlock and removal flow with disposable data, keyboard path, responsive layout, and console inspection. |
| Release | Lint, tests, build, production dependency audit, staged secret/artifact scan, documented limitations, immutable annotated tag. |

## References

[1]: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey "MDN: SubtleCrypto.deriveKey"
[2]: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable "MDN: Making PWAs installable"
[3]: https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API "MDN: Service Worker API"
[4]: https://developer.solana.com/developers/guides/advanced/confirmation "Transaction UX state-separation principle"
