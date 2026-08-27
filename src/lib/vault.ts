import { Wallet } from 'ethers/wallet'
import type { VaultRecord, VaultStorage } from './storage'

export type { VaultRecord, VaultStorage } from './storage'

const PBKDF2_ITERATIONS = 310_000
const SALT_BYTES = 16
const IV_BYTES = 12

export type CreatedVault = {
  address: string
  recoveryPhrase: string
}


// WebCrypto PBKDF2 is appropriate for deriving an AES key from a user password.
// Source: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey
export async function createVault(password: string, storage: VaultStorage): Promise<CreatedVault> {
  requirePassword(password)
  const wallet = Wallet.createRandom()
  const recoveryPhrase = wallet.mnemonic?.phrase

  if (!recoveryPhrase) {
    throw new Error('Secure recovery phrase generation was unavailable.')
  }

  await persistPrivateKey(wallet.privateKey, wallet.address, password, storage)
  return { address: wallet.address, recoveryPhrase }
}

export async function importVault(privateKey: string, password: string, storage: VaultStorage): Promise<string> {
  requirePassword(password)
  let wallet: Wallet
  try {
    wallet = new Wallet(privateKey.trim())
  } catch {
    throw new Error('Enter a valid EVM private key.')
  }
  await persistPrivateKey(wallet.privateKey, wallet.address, password, storage)
  return wallet.address
}

export async function unlockVault(password: string, record: VaultRecord, storage: VaultStorage): Promise<Wallet> {
  requirePassword(password)
  try {
    const key = await deriveVaultKey(password, fromBase64(record.salt), record.iterations)
    const plaintext = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: toArrayBuffer(fromBase64(record.iv)) },
      key,
      toArrayBuffer(fromBase64(record.ciphertext)),
    )
    const privateKey = new TextDecoder().decode(plaintext)
    const wallet = new Wallet(privateKey)
    if (wallet.address !== record.address) {
      throw new Error('Vault address mismatch.')
    }
    await storage.setSessionAddress(wallet.address)
    return wallet
  } catch {
    throw new Error('Unable to unlock this vault. Check the password and try again.')
  }
}

async function persistPrivateKey(privateKey: string, address: string, password: string, storage: VaultStorage): Promise<void> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES))
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES))
  const key = await deriveVaultKey(password, salt, PBKDF2_ITERATIONS)
  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    new TextEncoder().encode(privateKey),
  )
  await storage.set({
    version: 1,
    address,
    salt: toBase64(salt),
    iv: toBase64(iv),
    ciphertext: toBase64(new Uint8Array(ciphertext)),
    iterations: PBKDF2_ITERATIONS,
  })
  await storage.setSessionAddress(null)
}

async function deriveVaultKey(password: string, salt: Uint8Array, iterations: number): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveKey'],
  )
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', hash: 'SHA-256', salt: toArrayBuffer(salt), iterations },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

function requirePassword(password: string): void {
  if (password.length < 12) {
    throw new Error('Password must be at least 12 characters.')
  }
}

function toBase64(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary)
}

function fromBase64(value: string): Uint8Array {
  const binary = atob(value)
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return copy.buffer
}
