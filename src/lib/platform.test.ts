import { describe, expect, it } from 'vitest'
import { selectStoragePlatform } from './platform'

describe('selectStoragePlatform', () => {
  it('prefers the Chromium extension vault over the browser vault when both capabilities exist', () => {
    expect(selectStoragePlatform({ extensionStorage: true, indexedDb: true })).toBe('extension')
  })

  it('selects encrypted browser storage when extension APIs are absent', () => {
    expect(selectStoragePlatform({ extensionStorage: false, indexedDb: true })).toBe('browser')
  })

  it('uses volatile memory only when neither persistent vault capability is available', () => {
    expect(selectStoragePlatform({ extensionStorage: false, indexedDb: false })).toBe('volatile')
  })
})
