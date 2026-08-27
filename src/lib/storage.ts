export type VaultRecord = {
  version: 1
  address: string
  salt: string
  iv: string
  ciphertext: string
  iterations: number
}

export interface VaultStorage {
  get(): Promise<VaultRecord | null>
  set(record: VaultRecord): Promise<void>
  clear(): Promise<void>
  setSessionAddress(address: string | null): Promise<void>
  getSessionAddress(): Promise<string | null>
}

export class MemoryVaultStorage implements VaultStorage {
  private record: VaultRecord | null = null
  private sessionAddress: string | null = null

  async get(): Promise<VaultRecord | null> { return this.record ? { ...this.record } : null }
  async set(record: VaultRecord): Promise<void> { this.record = { ...record } }
  async clear(): Promise<void> { this.record = null; this.sessionAddress = null }
  async setSessionAddress(address: string | null): Promise<void> { this.sessionAddress = address }
  async getSessionAddress(): Promise<string | null> { return this.sessionAddress }
}

/**
 * Browser-native encrypted-vault persistence. IndexedDB is asynchronous and
 * origin-scoped; the record is encrypted before this adapter receives it.
 * Source: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API
 */
export class IndexedDbVaultStorage implements VaultStorage {
  private readonly database: Promise<IDBDatabase>
  private sessionAddress: string | null = null

  constructor(databaseName = 'canopy-wallet') {
    this.database = openVaultDatabase(databaseName)
  }

  async get(): Promise<VaultRecord | null> {
    const database = await this.database
    const transaction = database.transaction('vault', 'readonly')
    const value = await requestValue<unknown>(transaction.objectStore('vault').get('canopy-vault'))
    await transactionFinished(transaction)
    return isVaultRecord(value) ? { ...value } : null
  }

  async set(record: VaultRecord): Promise<void> {
    const database = await this.database
    const transaction = database.transaction('vault', 'readwrite')
    transaction.objectStore('vault').put({ ...record }, 'canopy-vault')
    await transactionFinished(transaction)
  }

  async clear(): Promise<void> {
    const database = await this.database
    const transaction = database.transaction('vault', 'readwrite')
    transaction.objectStore('vault').delete('canopy-vault')
    await transactionFinished(transaction)
    this.sessionAddress = null
  }

  async setSessionAddress(address: string | null): Promise<void> { this.sessionAddress = address }
  async getSessionAddress(): Promise<string | null> { return this.sessionAddress }
  async close(): Promise<void> { (await this.database).close() }
}

function openVaultDatabase(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(name, 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('vault')) request.result.createObjectStore('vault')
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Unable to open browser vault storage.'))
    request.onblocked = () => reject(new Error('Browser vault storage is blocked by another open session.'))
  })
}

function requestValue<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Browser vault storage request failed.'))
  })
}

function transactionFinished(transaction: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error ?? new Error('Browser vault storage transaction failed.'))
    transaction.onabort = () => reject(transaction.error ?? new Error('Browser vault storage transaction was aborted.'))
  })
}

type ExtensionStorageArea = {
  get(keys: string | string[]): Promise<Record<string, unknown>>
  set(items: Record<string, unknown>): Promise<void>
  remove(keys: string | string[]): Promise<void>
  setAccessLevel?: (options: { accessLevel: 'TRUSTED_CONTEXTS' }) => Promise<void>
}

type ExtensionChrome = { storage?: { local: ExtensionStorageArea; session: ExtensionStorageArea } }

export class ChromeVaultStorage implements VaultStorage {
  private readonly chrome = (globalThis as typeof globalThis & { chrome?: ExtensionChrome }).chrome
  private local(): ExtensionStorageArea { if (!this.chrome?.storage) throw new Error('Canopy Wallet must run as a Chromium extension for persistent vault storage.'); return this.chrome.storage.local }
  private session(): ExtensionStorageArea { if (!this.chrome?.storage) throw new Error('Canopy Wallet must run as a Chromium extension for session vault storage.'); return this.chrome.storage.session }
  async harden(): Promise<void> { await this.local().setAccessLevel?.({ accessLevel: 'TRUSTED_CONTEXTS' }); await this.session().setAccessLevel?.({ accessLevel: 'TRUSTED_CONTEXTS' }) }
  async get(): Promise<VaultRecord | null> { const result = await this.local().get('canopy-vault'); return isVaultRecord(result['canopy-vault']) ? result['canopy-vault'] : null }
  async set(record: VaultRecord): Promise<void> { await this.local().set({ 'canopy-vault': record }) }
  async clear(): Promise<void> { await this.local().remove('canopy-vault'); await this.session().remove('canopy-address') }
  async setSessionAddress(address: string | null): Promise<void> { if (address) await this.session().set({ 'canopy-address': address }); else await this.session().remove('canopy-address') }
  async getSessionAddress(): Promise<string | null> { const result = await this.session().get('canopy-address'); return typeof result['canopy-address'] === 'string' ? result['canopy-address'] : null }
}

function isVaultRecord(value: unknown): value is VaultRecord {
  if (!value || typeof value !== 'object') return false
  const record = value as Record<string, unknown>
  return record.version === 1 && typeof record.address === 'string' && typeof record.salt === 'string' && typeof record.iv === 'string' && typeof record.ciphertext === 'string' && typeof record.iterations === 'number'
}
