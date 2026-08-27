# Transaction and Vault State Matrix

| Domain state | Visual state | User action enabled | No automatic action |
| --- | --- | --- | --- |
| No vault | Onboarding card. | Create or import. | No placeholder wallet is persisted. |
| Locked | Obscured balance and unlock form. | Unlock, reset. | No RPC balance call or signing. |
| Unlocked / reading | Last balance or stable layout. | Lock. | No send until read completes and Sepolia verifies. |
| Draft send | Recipient and amount fields. | Preflight. | No signature or balance mutation. |
| Review | Fixed human-readable destination, amount, max fee, and total. | Confirm once, cancel. | No timeout-based confirmation. |
| Broadcasting | Dynamic Island progress state. | View read-only details. | No duplicate submit. |
| Submitted / confirming | Hash plus explorer link. | Open explorer. | No optimistic “confirmed” balance. |
| Failed / unknown | Mapped status capsule. | Retry preflight, inspect hash. | No resend or hidden retry. |
