# Canopy Wallet — Security-First Browser Wallet Specification

## Product position

Canopy Wallet is a **Manifest V3 browser-extension wallet for Ethereum Sepolia only**. It creates or imports an EOA, encrypts its keystore locally, displays live testnet ETH balances, builds a native ETH transfer, presents a human-readable preflight before any signing, broadcasts only after a deliberate confirmation, and tracks the transaction until confirmation or a bounded failure state.

> **Maturity boundary:** this repository is a testnet-only engineering project. It is not audited, not mainnet-enabled, not a hardware-wallet integration, not an injected EIP-1193 provider, and must not be used with real funds. “Production-grade” in this project means structured, tested, documented engineering controls—not a claim of professional security audit or suitability for value custody.

## Chosen chain and transaction scope

The initial release only permits Ethereum Sepolia (`chainId` 11155111), native ETH sends, and HTTPS JSON-RPC endpoints. It deliberately rejects mainnet and contract-call data. That reduced surface area allows one transaction model to receive deep validation rather than creating a broad but weak multi-chain wallet.

| Capability | v0.1 behavior | Boundary |
| --- | --- | --- |
| Vault | Locally encrypted Ethers JSON keystore held in Chrome extension storage. | Never writes plaintext key, phrase, or password to persistent storage. |
| Account creation | Creates a random HD wallet and makes recovery confirmation explicit. | The recovery phrase is only shown once during creation; UI state clears on lock. |
| Import | Imports one valid EVM private key. | Import is not logged or sent to a service. |
| Network | Sepolia JSON-RPC, defaulting to a public endpoint that users can replace with an HTTPS Sepolia-compatible endpoint. | No mainnet, no arbitrary chain, and no automatic RPC failover. |
| Send | Native ETH only, recipient address + positive value, simulation and fee estimate before confirmation. | No contract data, tokens, NFTs, approvals, swaps, or batch sends. |
| Extension | Chrome/Chromium MV3 popup plus background storage hardening. | No dApp injection, content scripts, or `postMessage` bridge. |

## Source-backed implementation choices

The wallet uses the asynchronous Ethers encrypted-JSON functions because the current Ethers wallet documentation identifies asynchronous encryption/decryption as preferable to synchronous work that can freeze the UI.[1] The vault derives a non-extractable AES-GCM key from the user password with PBKDF2 and a fresh salt per vault; WebCrypto documents PBKDF2 for low-entropy password material and AES-GCM as an appropriate derived-key target.[2] The extension uses Manifest V3 and only packaged JavaScript; Chrome documents MV3 as the current extension platform and prohibits remotely hosted executable code.[3] Chrome storage is used instead of Web Storage, and its local-storage access is restricted to trusted extension contexts; Chrome’s current storage documentation explains both the extension storage recommendation and access-level control.[4]

## Trust boundaries and threat model

| Asset or boundary | Primary risk | Product control | Residual risk |
| --- | --- | --- | --- |
| Recovery phrase / private key | Disclosure from persistence, UI, logs, or script injection. | Browser-local encrypted vault; no telemetry; no remote scripts; React text escaping; lock clears in-memory signer. | A compromised browser profile, malicious extension, or endpoint compromise remains outside this app’s control. |
| Password | Brute force or accidental retention. | PBKDF2, random salt, non-extractable AES key, form state cleared after vault actions. | Password strength and local device security remain user responsibilities. |
| RPC response | Chain spoofing, bad data, outage. | Exact Sepolia chain-ID check; HTTPS only; bounded error states; no silent endpoint switch. | A trusted endpoint can still return misleading state; user must choose an endpoint they trust. |
| Send form | Misaddress, amount error, unexpected execution. | EVM address + positive-value validation, native-only data policy, fee preflight, explicit review sheet, single-confirm action, no automatic retry. | The user can still deliberately approve a bad recipient or amount. |
| Browser extension | Excessive permission or untrusted context access. | Minimal MV3 permissions, no content scripts, no dApp bridge, no host wildcard, trusted-only vault storage. | Extension distribution, browser bugs, and dependency supply chain require independent review before any real use. |

## Transaction state machine

```text
draft -> preflighting -> review -> broadcasting -> submitted -> confirming -> confirmed
             |              |             |              |               |
             +--------------+-------------+--------------+---------------+-> failed
```

The UI never treats “broadcast” as “confirmed.” A preflight fetches the network identity, balance, gas estimate, fee data, and total maximum cost; a failed preflight blocks confirmation. A sent transaction exposes its hash and Sepolia explorer link. Failed or unknown outcomes preserve the form fields and never trigger an automatic resend. This follows the explicit built/sent/confirmed separation required for value-moving flows.[5]

## Experience and accessibility contract

The design movement is **Prismatic Liquid Glass**: near-black mineral backgrounds, pearl surfaces, a limited sea-glass accent, soft-lens depth, and intentionally sparse density. The popup uses an asymmetric balance card, layered panels, and a Dynamic Island-inspired status capsule that expands only for meaningful wallet events. It avoids excessive glowing gradients, performs all motion with opacity/transform, supports `prefers-reduced-motion`, supplies visible keyboard focus, and keeps text contrast independent of transparent surfaces.

| State | Preserve | Communicate | Safe next action |
| --- | --- | --- | --- |
| Locked | No decrypted wallet material. | “Vault locked.” | Unlock or reset local test vault. |
| Unlock failure | Password field only. | Generic unlock failure, never password detail. | Retry. |
| Read failure | Last known balance is labeled stale. | RPC unavailable or wrong chain. | Retry or review endpoint. |
| Preflight failure | Recipient and amount fields. | Specific validation or simulation reason. | Edit and retry. |
| Submitted | Transaction hash and form state. | “Broadcast; not yet confirmed.” | View explorer or wait. |
| Confirmation timeout | Hash and submitted details. | “Status unknown; check explorer.” | Open explorer; never resend automatically. |

## Verification and release conditions

The project must provide deterministic tests for encryption/decryption, wrong-password rejection, recipient/amount validation, testnet chain rejection, fee summary, and transaction-state mapping. Browser QA must cover onboarding, lock/unlock, invalid input, blocked wrong-network preflight, review dismissal, confirmed/failed status controls, keyboard flow, and reduced motion. The release gate includes `pnpm lint`, `pnpm test`, `pnpm build`, dependency audit, no-secret scan, packaged-extension inspection, and a documented limitation statement.

## References

[1]: https://docs.ethers.org/v6/api/wallet/ "Ethers v6 Wallet API"
[2]: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey "MDN Web Crypto SubtleCrypto.deriveKey"
[3]: https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3 "Chrome for Developers: Manifest V3"
[4]: https://developer.chrome.com/docs/extensions/reference/api/storage "Chrome for Developers: chrome.storage"
[5]: https://developer.solana.com/developers/guides/advanced/confirmation "Transaction UX state-separation principle"
