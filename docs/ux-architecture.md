# Canopy Wallet — UX Architecture

## Design position

Canopy uses **Prismatic Liquid Glass**: mineral-black depth, low-glare sea-glass highlights, transparent layered panels, and compact status-first motion. The visual treatment is intentionally secondary to wallet clarity. Every value-moving action has a plainly labeled state, and visual polish must not imply security guarantees that the project cannot substantiate.

## Navigation model

The signed-in mobile application uses a fixed four-part navigation surface designed for one-handed access. It is not a claim of multi-wallet parity; each section reflects an implemented, bounded capability.

| Section | Purpose | Truthful content | Primary exit/action |
| --- | --- | --- | --- |
| Home | View the active Sepolia account. | Live native ETH balance, public shortened address, explicit stale state. | Refresh balance or open Send. |
| Send | Prepare one native testnet transfer. | Recipient, amount, preflight/review state, no contract data. | Review or return Home. |
| Activity | Avoid a misleading history surface. | Explicit empty local-session state; no third-party indexer claim. | Use an active-session explorer link when one exists. |
| Settings | Make local-device and install behavior visible. | Storage scope, PWA install guidance, lock, and irreversible local-vault removal. | Lock or remove local test vault. |

## Critical flows

The onboarding journey begins in a browser, PWA, or extension with a clear statement of the active storage mode. A new account’s recovery phrase is displayed one time only, with an acknowledgement before the wallet locks. An imported private key is accepted only for test use, encrypted locally, then cleared from form state.

Unlock requires a local password and moves decrypted material into active process memory. Home can read a balance; failure keeps any last value visually stale rather than presenting it as current. Send moves through draft, preflight, review, broadcast, submitted, and confirmed or failed/unknown states. The Dynamic Island-style status region reports these transitions through an accessible live region without keys, phrases, passwords, or raw provider errors.

## Interaction and accessibility contract

Primary actions and navigation targets meet a 44px-or-larger target size. Native buttons and labels carry the semantic interaction model. The review sheet receives initial focus, supports Escape to cancel, and returns focus to the review trigger. Motion is limited to transform and opacity, and `prefers-reduced-motion` preserves status information while suppressing non-essential movement.

The PWA installation action appears only after a supporting browser emits `beforeinstallprompt`. On iOS, the interface offers browser-native Add-to-Home-Screen guidance because the event is unsupported there.[1] Neither installation nor standalone mode changes the encrypted vault’s browser-local storage scope.

## Reference

[1]: https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable "MDN: Making PWAs installable"
