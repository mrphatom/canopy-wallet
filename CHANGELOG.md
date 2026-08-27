# Changelog

All notable changes to this project are documented here.

## [0.2.0] - 2026-08-27

### Added

- Mobile browser persistence through an IndexedDB vault adapter that receives encrypted envelopes only.
- Installable PWA metadata, deterministic 192px/512px icons, production-only service-worker registration, Android/Chromium install action, and iOS Add-to-Home-Screen guidance.
- Full mobile locked-state navigation with Home, Send, Activity, and Settings sections.
- A deterministic PWA artifact verifier and IndexedDB connection-cleanup regression test.

### Changed

- Browser/PWA and MV3 extension storage are now documented as separate, non-migrating vault targets.
- The service worker now caches only the static application shell and build assets; it does not cache navigations, arbitrary same-origin data paths, or RPC traffic.
- The browser interface now uses viewport safe-area padding, touch-safe controls, and a responsive application shell instead of an extension-popup-only presentation.

### Security

- Preserved the Sepolia-native-ETH-only policy, exact network validation, explicit preflight/review/broadcast state separation, and no-content-script extension posture.
- Added clear browser storage-loss and PWA-installation limitations; the project remains unaudited and unsuitable for real funds.

## [0.1.0] - 2026-08-27

### Added

- A Sepolia-only Manifest V3 browser-extension wallet with local encrypted-vault creation and single-key import.
- PBKDF2/AES-GCM vault encryption, trusted-context extension storage, one-time recovery display, and in-memory session unlock.
- Native ETH transfer preflight with exact chain check, recipient/amount validation, balance, fee, gas, and maximum-cost review.
- Dynamic Island-style accessible transaction feedback, quality tests, CI, packaging verification, and explicit security documentation.

### Security

- The initial release contains no mainnet support, dApp injection, content scripts, remote executable code, telemetry, or persistent plaintext private material.
