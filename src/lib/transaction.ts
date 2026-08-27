import { getAddress } from 'ethers/address'
import { parseEther } from 'ethers/utils'

export const SEPOLIA_CHAIN_ID = 11155111n

export type TransferInput = {
  recipient: string
  amount: string
}

export type TransferDraft = {
  recipient: string
  amount: string
  valueWei: bigint
  data: '0x'
}

// Ethers v6 getAddress validates and normalizes an EVM address.
// Source: https://docs.ethers.org/v6/api/address/
export function createTransferDraft(input: TransferInput): TransferDraft {
  const amount = input.amount.trim()
  const parts = amount.split('.')

  if (parts.length > 2 || parts[1]?.length > 18) {
    throw new Error('Amount must use no more than 18 decimal places.')
  }

  let recipient: string
  try {
    recipient = getAddress(input.recipient.trim())
  } catch {
    throw new Error('Enter a valid recipient address.')
  }

  let valueWei: bigint
  try {
    valueWei = parseEther(amount)
  } catch {
    throw new Error('Enter a valid ETH amount.')
  }

  if (valueWei <= 0n) {
    throw new Error('Amount must be positive.')
  }

  return { recipient, amount, valueWei, data: '0x' }
}

export function requireSepolia(chainId: bigint): 'sepolia' {
  if (chainId !== SEPOLIA_CHAIN_ID) {
    throw new Error('Canopy Wallet only operates on Ethereum Sepolia testnet.')
  }
  return 'sepolia'
}

export function totalMaximumWei(valueWei: bigint, gasLimit: bigint, maxFeePerGas: bigint): bigint {
  return valueWei + gasLimit * maxFeePerGas
}
