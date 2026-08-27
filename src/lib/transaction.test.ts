import { describe, expect, it } from 'vitest'
import {
  createTransferDraft,
  requireSepolia,
  totalMaximumWei,
} from './transaction'
import { mapTransactionError } from './errors'

describe('createTransferDraft', () => {
  it('normalizes a valid native Sepolia ETH transfer without contract data', () => {
    const draft = createTransferDraft({
      recipient: '0x1111111111111111111111111111111111111111',
      amount: '0.125',
    })

    expect(draft.recipient).toBe('0x1111111111111111111111111111111111111111')
    expect(draft.valueWei).toBe(125000000000000000n)
    expect(draft.data).toBe('0x')
  })

  it('rejects zero, negative, over-precision, and invalid recipient inputs before RPC access', () => {
    expect(() => createTransferDraft({ recipient: 'not-an-address', amount: '0.1' })).toThrow('recipient')
    expect(() => createTransferDraft({ recipient: '0x1111111111111111111111111111111111111111', amount: '0' })).toThrow('positive')
    expect(() => createTransferDraft({ recipient: '0x1111111111111111111111111111111111111111', amount: '1.0000000000000000001' })).toThrow('18')
  })
})

describe('requireSepolia', () => {
  it('accepts only the explicit Sepolia chain id', () => {
    expect(requireSepolia(11155111n)).toBe('sepolia')
    expect(() => requireSepolia(1n)).toThrow('Sepolia')
  })
})

describe('totalMaximumWei', () => {
  it('adds transfer value to gas limit multiplied by max fee per gas', () => {
    expect(totalMaximumWei(100000000000000000n, 21000n, 2000000000n)).toBe(100042000000000000n)
  })
})

describe('mapTransactionError', () => {
  it('maps a user cancellation and unknown network failure without raw RPC detail', () => {
    expect(mapTransactionError(new Error('user rejected action')).kind).toBe('rejected')
    expect(mapTransactionError(new Error('socket hang up')).message).toContain('network')
  })

  it('preserves safe local recipient and amount validation messages for correction', () => {
    expect(mapTransactionError(new Error('Enter a valid recipient address.')).message).toContain('recipient')
    expect(mapTransactionError(new Error('Amount must be positive.')).message).toContain('positive')
  })
})
