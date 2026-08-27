export type StoragePlatform = 'extension' | 'browser' | 'volatile'

export function selectStoragePlatform(capabilities: { extensionStorage: boolean; indexedDb: boolean }): StoragePlatform {
  if (capabilities.extensionStorage) return 'extension'
  if (capabilities.indexedDb) return 'browser'
  return 'volatile'
}
