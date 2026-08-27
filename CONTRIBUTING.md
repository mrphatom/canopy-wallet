# Contributing

Canopy Wallet is a security-sensitive testnet project. Open an issue before proposing a change that widens custody, chain, permission, RPC, signing, persistence, or dApp-integration scope. Do not add telemetry, remote scripts, secrets, private keys, recovery phrases, screenshots of real accounts, or fabricated transaction claims.

Use a red-to-green test for behavior changes, then run `pnpm lint`, `pnpm test`, and `pnpm build`. Keep user-facing send flows explicit: construct, simulate/preflight, review, broadcast, and confirm are separate states. Any mainnet support, new external network connection, account persistence change, or extension permission requires a written threat-model update.
