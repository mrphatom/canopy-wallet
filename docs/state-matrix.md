# Canopy Wallet — State Matrix

Canopy models vault, browser-installation, network, and transaction states separately. This avoids presenting local persistence, browser connectivity, signing, broadcast, and confirmation as one ambiguous “loading” state.

| State | Preserve | Communicate | Safe next action |
| --- | --- | --- | --- |
| Storage opening | No signer; no recovery phrase. | Local storage is opening. | Wait; show an explicit storage error if access fails. |
| Browser vault available | Encrypted browser record only. | Vault is local to this browser/origin and can be cleared or evicted. | Unlock, or remove the test vault. |
| Extension vault available | Encrypted extension record only. | Vault is scoped to the installed extension profile. | Unlock, or remove the test vault. |
| Volatile browser mode | In-process data only. | Persistent storage is unavailable; ending the session clears wallet data. | Use a browser with persistent storage or exit. |
| PWA install offered | Current unlocked/locked view. | Installation is optional and browser-dependent. | Invoke the browser install prompt. |
| iOS install guidance | Current unlocked/locked view. | Add to Home Screen is performed through the browser Share menu. | Follow the displayed browser-native path. |
| Offline shell | Cached shell and encrypted local record, when present. | Chain reads and actions need a reachable endpoint; online status is advisory. | Reconnect, unlock locally if available, or avoid chain actions. |
| Locked | Encrypted record only; no signer. | Vault locked. | Unlock or reset the local test vault. |
| Unlock failure | Password field only. | Unlock did not complete; no password detail is echoed. | Correct password and retry. |
| Home balance read | Last valid balance, if any. | Reading, current, or stale/error state. | Refresh; treat stale values as non-authoritative. |
| Empty activity | No fabricated records. | Canopy does not index history in this release. | Use an available transaction explorer link from the active session. |
| Send draft | Recipient and amount. | Native Sepolia ETH only. | Edit fields and request preflight. |
| Preflight failure | Recipient and amount. | Validation, network, balance, or fee issue; no transaction was signed. | Correct/retry without auto-resend. |
| Review | Preflight summary and form values. | Maximum cost and testnet scope before signing. | Cancel or intentionally sign/broadcast once. |
| Submitted / confirming | Explorer link and transaction hash, when returned. | Broadcast succeeded; confirmation is pending. | Wait or inspect explorer; never auto-resend. |
| Confirmed | Explorer link and cleared send draft. | Receipt reports one Sepolia confirmation. | Return to Home or inspect explorer. |
| Failed / unknown | Form values and explorer link, when returned. | Result needs attention; no false confirmation. | Check explorer, correct fields, or perform a new explicit send. |
