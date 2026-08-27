# Security Review

Canopy Wallet has a deliberately narrow custody boundary. The encrypted vault is the only persisted sensitive artifact; the decrypted Ethers wallet exists in process memory only after a local unlock and is cleared by lock. Passwords, recovery phrases, and private keys must never enter query strings, toast content, browser console output, analytics, screenshots, or committed fixtures.

The app accepts untrusted recipient and RPC endpoint input. Recipient strings are parsed through Ethers address validation. Native amount strings are canonicalized as positive 18-decimal ETH values. Endpoint configuration requires `https:` and the returned chain ID must be exactly Sepolia before balance reading, preflight, or sending. No user-supplied URL is fetched by a server, so the app has no server-side request forgery surface; extension host access is limited to the packaged Sepolia endpoint.

The extension contains no content script, dApp provider bridge, remote code, `eval`, or dynamic HTML. It uses React’s text rendering rather than raw HTML injection. It must be served or installed in a secure extension context because WebCrypto is a secure-context API.[1] The repository ships a Content Security Policy in the manifest that permits scripts only from the extension package and blocks remote object loading.

> This review is a design artifact, not an external audit. Before funding or production distribution, obtain an independent cryptographic, browser-extension, dependency, and threat-model review.

## Reference

[1]: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey "MDN Web Crypto SubtleCrypto.deriveKey"
