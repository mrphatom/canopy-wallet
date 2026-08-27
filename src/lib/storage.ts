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
