# UX Architecture

## Primary journeys

| Journey | Entry | Completion | Escape or recovery |
| --- | --- | --- | --- |
| Create vault | Empty extension popup. | Recovery confirmation creates encrypted local vault, then locks it. | Leave without persisting a wallet. |
| Unlock | Locked state. | Password decrypts in memory and invokes balance read. | Retry without disclosure if decryption fails. |
| Import test account | Empty popup onboarding. | Valid private key is encrypted locally after confirmation. | Clear input and abandon without storage write. |
| Prepare send | Unlocked home. | Preflight opens review only when checks pass. | Edit fields or dismiss review; no signing occurs. |
| Confirm send | Review sheet. | User broadcasts once and transaction state becomes submitted. | Dismiss review; no transaction is sent. |
| Lock | Header or inactivity action. | In-memory signer and recovery display clear. | Reopen and unlock intentionally. |

## Component ownership

`vault.ts` owns encryption and Chrome storage adaptation. `wallet.ts` owns testnet provider construction, balance reads, transaction preflight, and broadcasting. `transaction.ts` owns pure validation, totals, and state mapping. `App.tsx` owns UI orchestration only; it must never parse persisted ciphertext or assemble raw values silently. `IslandToast.tsx` owns aria-live status messaging and no sensitive field values.
