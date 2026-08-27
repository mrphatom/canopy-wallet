export type TransactionError = { kind: 'rejected' | 'insufficient-funds' | 'network' | 'unknown'; message: string }

export function mapTransactionError(error: unknown): TransactionError {
  const raw = error instanceof Error ? error.message.toLowerCase() : ''
  if (raw.includes('valid recipient address')) return { kind: 'unknown', message: 'Enter a valid recipient address.' }
  if (raw.includes('amount must be positive')) return { kind: 'unknown', message: 'Amount must be positive.' }
  if (raw.includes('no more than 18 decimal places')) return { kind: 'unknown', message: 'Amount must use no more than 18 decimal places.' }
  if (raw.includes('valid eth amount')) return { kind: 'unknown', message: 'Enter a valid ETH amount.' }
  if (raw.includes('only operates on ethereum sepolia')) return { kind: 'network', message: 'Canopy Wallet only operates on Ethereum Sepolia testnet.' }
  if (raw.includes('user rejected') || raw.includes('cancelled') || raw.includes('canceled')) return { kind: 'rejected', message: 'Transaction confirmation was cancelled. Nothing was sent.' }
  if (raw.includes('insufficient funds') || raw.includes('insufficient balance')) return { kind: 'insufficient-funds', message: 'The account does not have enough Sepolia ETH for this send and its fee.' }
  if (raw.includes('network') || raw.includes('socket') || raw.includes('fetch') || raw.includes('rpc')) return { kind: 'network', message: 'The Sepolia network request did not complete. Check the network and retry the preflight.' }
  return { kind: 'unknown', message: 'The transaction could not complete. Review the details and retry the preflight; it was not retried automatically.' }
}
