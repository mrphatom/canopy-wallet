import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { IndexedDbVaultStorage, type VaultRecord } from './storage'

const encryptedRecord: VaultRecord = {
  version: 1,
  address: '0x1111111111111111111111111111111111111111',
  salt: 'salt-base64',
  iv: 'iv-base64',
  ciphertext: 'ciphertext-base64',
  iterations: 310_000,
}

describe('IndexedDbVaultStorage', () => {
  it('closes its backing database so browser-managed vault data can be cleaned up deterministically', async () => {
    const databaseName = `canopy-vault-test-${crypto.randomUUID()}`
    const storage = new IndexedDbVaultStorage(databaseName)
    await storage.set(encryptedRecord)

    await storage.close()

    await expect(deleteDatabase(databaseName)).resolves.toBeUndefined()
  })

  it('persists only the encrypted vault envelope across browser-storage instances', async () => {
    const databaseName = `canopy-vault-test-${crypto.randomUUID()}`
    const writer = new IndexedDbVaultStorage(databaseName)
    await writer.set(encryptedRecord)

    const reader = new IndexedDbVaultStorage(databaseName)
    const stored = await reader.get()

    expect(stored).toEqual(encryptedRecord)
    expect(JSON.stringify(stored)).not.toContain('private')
  })

  it('keeps public session metadata in process memory rather than durable browser storage', async () => {
    const databaseName = `canopy-vault-test-${crypto.randomUUID()}`
    const firstSession = new IndexedDbVaultStorage(databaseName)
    await firstSession.setSessionAddress(encryptedRecord.address)

    expect(await firstSession.getSessionAddress()).toBe(encryptedRecord.address)
    expect(await new IndexedDbVaultStorage(databaseName).getSessionAddress()).toBeNull()
  })

  it('removes the encrypted vault envelope and ephemeral session state together', async () => {
    const storage = new IndexedDbVaultStorage(`canopy-vault-test-${crypto.randomUUID()}`)
    await storage.set(encryptedRecord)
    await storage.setSessionAddress(encryptedRecord.address)

    await storage.clear()

    expect(await storage.get()).toBeNull()
    expect(await storage.getSessionAddress()).toBeNull()
  })
})

function deleteDatabase(name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.deleteDatabase(name)
    request.onsuccess = () => resolve()
    request.onerror = () => reject(request.error ?? new Error('Browser test database could not be deleted.'))
    request.onblocked = () => reject(new Error('Browser test database was still open.'))
  })
}
