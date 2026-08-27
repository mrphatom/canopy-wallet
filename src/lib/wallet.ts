import { JsonRpcProvider, type TransactionResponse } from 'ethers/providers'
import { Wallet } from 'ethers/wallet'
import {
  createTransferDraft,
  requireSepolia,
  totalMaximumWei,
  type TransferInput,
} from './transaction'

export const SEPOLIA_RPC_URL = 'https://ethereum-sepolia-rpc.publicnode.com'
export const SEPOLIA_EXPLORER_BASE = 'https://sepolia.etherscan.io/tx/'

export type AccountSnapshot = {
  address: string
  balanceWei: bigint
  chainId: bigint
}

export type TransferPreflight = {
  recipient: string
  amount: string
  valueWei: bigint
  balanceWei: bigint
  gasLimit: bigint
  maxFeePerGas: bigint
  maxFeeWei: bigint
  totalMaximumWei: bigint
}

export type BroadcastResult = {
  hash: string
  explorerUrl: string
}

export function createSepoliaProvider(): JsonRpcProvider {
  return new JsonRpcProvider(SEPOLIA_RPC_URL)
}

export async function readAccount(wallet: Wallet, provider = createSepoliaProvider()): Promise<AccountSnapshot> {
  const network = await provider.getNetwork()
  requireSepolia(network.chainId)
  const balanceWei = await provider.getBalance(wallet.address)
  return { address: wallet.address, balanceWei, chainId: network.chainId }
}

// Native-only preflight: destination, value, no call data, gas estimate, fee, and
// total maximum cost are all fixed before the review sheet can be opened.
// Ethers provider methods: https://docs.ethers.org/v6/api/providers/
export async function preflightTransfer(
  wallet: Wallet,
  input: TransferInput,
  provider = createSepoliaProvider(),
): Promise<TransferPreflight> {
  const draft = createTransferDraft(input)
  const network = await provider.getNetwork()
  requireSepolia(network.chainId)

  const [balanceWei, feeData] = await Promise.all([
    provider.getBalance(wallet.address),
    provider.getFeeData(),
  ])
  const maxFeePerGas = feeData.maxFeePerGas ?? feeData.gasPrice
  if (maxFeePerGas === null) {
    throw new Error('The Sepolia endpoint did not provide fee data. No transaction was prepared.')
  }

  const gasLimit = await provider.estimateGas({
    from: wallet.address,
    to: draft.recipient,
    value: draft.valueWei,
    data: draft.data,
  })
  const maxFeeWei = gasLimit * maxFeePerGas
  const maximum = totalMaximumWei(draft.valueWei, gasLimit, maxFeePerGas)
  if (balanceWei < maximum) {
    throw new Error('Insufficient funds for this send and its maximum network fee.')
  }

  return {
    recipient: draft.recipient,
    amount: draft.amount,
    valueWei: draft.valueWei,
    balanceWei,
    gasLimit,
    maxFeePerGas,
    maxFeeWei,
    totalMaximumWei: maximum,
  }
}

// This function is called only after the user has reviewed preflight fields and
// deliberately confirms one native Sepolia send in the UI.
export async function broadcastTransfer(
  wallet: Wallet,
  preflight: TransferPreflight,
  provider = createSepoliaProvider(),
): Promise<{ response: TransactionResponse; result: BroadcastResult }> {
  const network = await provider.getNetwork()
  requireSepolia(network.chainId)
  const signer = wallet.connect(provider)
  const response = await signer.sendTransaction({
    to: preflight.recipient,
    value: preflight.valueWei,
    data: '0x',
    gasLimit: preflight.gasLimit,
    maxFeePerGas: preflight.maxFeePerGas,
    chainId: network.chainId,
  })
  return {
    response,
    result: { hash: response.hash, explorerUrl: `${SEPOLIA_EXPLORER_BASE}${response.hash}` },
  }
}

export async function waitForConfirmation(response: TransactionResponse): Promise<void> {
  const receipt = await response.wait(1, 120_000)
  if (!receipt || receipt.status !== 1) {
    throw new Error('The transaction was not confirmed successfully within the confirmation window.')
  }
}
