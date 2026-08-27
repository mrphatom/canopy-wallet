import { describe, expect, it } from 'vitest'
import { createVault, unlockVault } from './vault'
import { MemoryVaultStorage } from './storage'

describe('encrypted vault', () => {
  it('persists only ciphertext and unlocks the same address with the correct password', async () => {
    const storage = new MemoryVaultStorage()
    const created = await createVault('correct horse battery staple', storage)
    const record = await storage.get()

    expect(record).not.toBeNull()
    expect(JSON.stringify(record)).not.toContain('privateKey')
    expect(record?.ciphertext).not.toMatch(/^0x[0-9a-f]{64}$/i)

    const unlocked = await unlockVault('correct horse battery staple', record!, storage)
    expect(unlocked.address).toBe(created.address)
    expect(await storage.getSessionAddress()).toBe(created.address)
  })

  it('refuses an incorrect password without changing the stored vault', async () => {
    const storage = new MemoryVaultStorage()
    await createVault('correct horse battery staple', storage)
    const record = await storage.get()

    await expect(unlockVault('wrong password here', record!, storage)).rejects.toThrow('Unable to unlock')
    expect(await storage.get()).toEqual(record)
  })

  it('rejects passwords that are too short before storing a vault', async () => {
    const storage = new MemoryVaultStorage()

    await expect(createVault('short', storage)).rejects.toThrow('12')
    expect(await storage.get()).toBeNull()
  })
})
