# Canopy Wallet

**Canopy Wallet** is a focused, testnet-only Chromium browser wallet for Ethereum Sepolia. It demonstrates browser-extension engineering, local encrypted custody, EVM transaction preflight, and an explicit confirmation flow within a polished React and TypeScript popup.

> **Do not use with real funds.** This project has not received an independent security audit. It enables Sepolia native-ETH transfers only and is a reviewable engineering project, not a production custody product.

## What it does

Canopy creates a new EOA or imports one EVM private key, persists only an AES-GCM-encrypted vault record in extension storage, and holds the decrypted signer only in active memory after local password unlock. Before a send, it validates the recipient and amount, verifies chain ID, reads balance and fee data, estimates gas, calculates maximum cost, and requires an unambiguous review action before broadcasting.

| Area | Implementation | Safety boundary |
| --- | --- | --- |
| Extension | Chrome Manifest V3 popup and minimal background worker. | No content scripts, injected provider, dApp bridge, or externally connectable API. |
| Vault | PBKDF2-derived, non-extractable AES-GCM key and random salt/IV. | Password, private key, and recovery phrase are never intentionally persisted in plaintext or logged. |
| Chain | Exact `11155111` Ethereum Sepolia allowlist. | Mainnet and arbitrary networks are rejected. |
| Transfers | Native ETH only, with balance, fee, gas, and maximum-cost preflight. | No contract data, token approvals, swaps, NFTs, batches, or automatic retries. |
| Feedback | Dynamic Island-style `aria-live` transaction status capsule. | “Submitted” is not presented as “confirmed.” |

## Install and run

```sh
pnpm install --frozen-lockfile
pnpm lint
pnpm test
pnpm build
```

For local UI development, run `pnpm dev`. The development site intentionally uses memory-only vault storage and labels that condition. To test actual extension storage, run `pnpm build`, open `chrome://extensions`, enable Developer mode, choose **Load unpacked**, and select `dist/`.

## Architecture

```text
React popup (App.tsx)
  ├── storage.ts      → Chrome trusted-context vault store / memory preview adapter
  ├── vault.ts        → WebCrypto encryption plus Ethers wallet creation/import/unlock
  ├── transaction.ts  → pure recipient, amount, testnet, and maximum-cost rules
  ├── wallet.ts       → Sepolia-only provider, read, preflight, broadcast, confirmation
  └── IslandToast.tsx → non-sensitive status feedback

Manifest V3 background worker → locks storage visibility to trusted extension contexts
```

The locked/onboarding popup defers Ethers-dependent modules until a wallet action is requested. `scripts/verify-extension.mjs` rejects a non-MV3 manifest, added permissions, wildcard host access, content scripts, and a weak packaged-code CSP.

## Security posture

Canopy uses the async Ethers wallet path because Ethers advises asynchronous encrypted-wallet APIs over synchronous work that can freeze the UI.[1] WebCrypto derives an AES-GCM encryption key through PBKDF2, which MDN documents as appropriate for password-derived key material.[2] Its MV3 storage strategy follows Chrome’s current extension storage documentation.[3]

This is not a complete security program. It does **not** protect against a compromised device or browser, malicious extensions, extension-distribution compromise, unsafe passwords, untrusted RPC responses, or deliberate approval of an incorrect recipient. Read [the security review](docs/security-review.md), [UX architecture](docs/ux-architecture.md), [state matrix](docs/state-matrix.md), and [full specification](SPEC.md) for explicit limits.

## Quality checks

| Check | Purpose |
| --- | --- |
| `pnpm test` | Nine deterministic tests for vault encryption/unlock and native transfer safeguards. |
| `pnpm lint` | Static TypeScript and React quality checks. |
| `pnpm build` | Strict TypeScript compilation, Vite production bundle, then extension-policy verification. |
| CI | Repeats lockfile install, lint, test, and build on Node 22. |

## Scope deliberately deferred

Hardware wallets, recovery-phrase import, multi-account derivation, token portfolios, contract interactions, dApp connections, EIP-1193 injection, telemetry, remote backups, and mainnet operation are not in this release. Each requires separate security and product work. There is no warranty or audit representation.

## License

MIT. See [LICENSE](LICENSE).

[1]: https://docs.ethers.org/v6/api/wallet/ "Ethers v6 Wallet API"
[2]: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey "MDN Web Crypto SubtleCrypto.deriveKey"
[3]: https://developer.chrome.com/docs/extensions/reference/api/storage "Chrome for Developers: chrome.storage"
