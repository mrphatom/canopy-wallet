# Changelog

## [0.1.0] - 2026-08-27

### Added

- A Sepolia-only Manifest V3 browser-extension wallet with local encrypted-vault creation and single-key import.
- PBKDF2/AES-GCM vault encryption, trusted-context extension storage, one-time recovery display, and in-memory session unlock.
- Native ETH transfer preflight with exact chain check, recipient/amount validation, balance, fee, gas, and maximum-cost review.
- Dynamic Island-style accessible transaction feedback, quality tests, CI, packaging verification, and explicit security documentation.

### Security

- The initial release contains no mainnet support, dApp injection, content scripts, remote executable code, telemetry, or persistent plaintext private material.
