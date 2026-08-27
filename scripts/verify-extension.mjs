import { access, readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const dist = resolve('dist')
const manifestPath = resolve(dist, 'manifest.json')
const manifest = JSON.parse(await readFile(manifestPath, 'utf8'))

if (manifest.manifest_version !== 3) throw new Error('Extension must use Manifest V3.')
if (!Array.isArray(manifest.permissions) || manifest.permissions.join(',') !== 'storage') throw new Error('Extension permissions must remain limited to storage.')
if (!Array.isArray(manifest.host_permissions) || manifest.host_permissions.length !== 1 || manifest.host_permissions[0] !== 'https://ethereum-sepolia-rpc.publicnode.com/*') throw new Error('Extension host permission must remain limited to the configured Sepolia RPC endpoint.')
if (manifest.content_scripts || manifest.externally_connectable) throw new Error('Canopy Wallet must not inject content scripts or expose external connections.')
if (!manifest.content_security_policy?.extension_pages?.includes("script-src 'self'")) throw new Error('Extension CSP must restrict scripts to packaged code.')
await access(resolve(dist, 'background.js'))
console.log('Extension package policy verified: MV3, local storage only, one Sepolia endpoint, no content scripts.')
