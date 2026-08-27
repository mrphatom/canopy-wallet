import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const projectRoot = resolve(import.meta.dirname, '..')
const distributionRoot = resolve(projectRoot, 'dist')
const manifestPath = resolve(distributionRoot, 'canopy.webmanifest')
const workerPath = resolve(distributionRoot, 'service-worker.js')
const requiredIconPaths = ['icons/icon-192.png', 'icons/icon-512.png']

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))
const worker = readFileSync(workerPath, 'utf8')

if (manifest.start_url !== '/' || manifest.scope !== '/' || manifest.display !== 'standalone') {
  throw new Error('PWA manifest must provide standalone root-scoped installation.')
}

if (!Array.isArray(manifest.icons) || manifest.icons.length < 2) {
  throw new Error('PWA manifest must provide both required application icons.')
}

for (const iconPath of requiredIconPaths) {
  if (!existsSync(resolve(distributionRoot, iconPath))) {
    throw new Error(`Required PWA icon is missing: ${iconPath}`)
  }
}

if (!worker.includes('isStaticAppAsset')) {
  throw new Error('PWA service worker must use an explicit static-asset cache policy.')
}

if (worker.includes('cache.put(event.request') || worker.includes('publicnode') || worker.includes('rpc')) {
  throw new Error('PWA service worker must not dynamically cache request paths or RPC traffic.')
}

if (!worker.includes("caches.match('/')")) {
  throw new Error('PWA service worker must retain an offline app-shell fallback.')
}

console.log('PWA policy verified: standalone manifest, required icons, static-only worker cache, and offline shell fallback.')
