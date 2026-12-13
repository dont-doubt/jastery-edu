import {
  BaseError,
  ContractFunctionRevertedError,
  createWalletClient,
  custom,
  decodeErrorResult,
  isAddressEqual,
  isHex,
  type Address,
  type Hash,
  type Hex,
} from 'viem'
import type {} from 'viem/window'
import { auctionAbi, auctionChain, publicClient } from './contracts'

const auctionErrors: Partial<Record<string, string>> = {
  InvalidConfiguration: 'Choose a valid bidding and reveal window.',
  UnknownAuction: 'This auction does not exist.',
  WrongPhase:
    'The auction has moved to another phase. Check its current status before trying again.',
  AlreadyFinalized: 'This auction has already been finalized.',
  NotTokenOwner: 'The connected wallet no longer owns this NFT.',
  SellerCannotBid: 'The seller cannot bid on this lot.',
  InvalidCommitment: 'The reveal details do not match the sealed bid.',
  BidAlreadyCommitted: 'This wallet already has a sealed bid for this lot.',
  NoCommitment: 'This wallet does not have a sealed bid for this lot.',
  BidAlreadyRevealed: 'This bid has already been revealed.',
  BidBelowBond: 'The bid must be at least the fixed bond.',
  IncorrectPayment: 'The payment does not match the required amount.',
  NotNftRecipient: 'This wallet cannot claim the NFT.',
  InvalidRecipient: 'Choose a valid recipient for the NFT.',
  NftAlreadyClaimed: 'This NFT has already been claimed.',
  NothingToWithdraw: 'This wallet has no balance to withdraw from this auction.',
  EthTransferFailed: 'The receiving wallet could not accept the ETH transfer.',
}

export function getWalletClient() {
  const provider = window.ethereum
  if (!provider) throw new Error('Open Jastery in a browser with an Ethereum wallet extension.')
  return createWalletClient({ chain: auctionChain, transport: custom(provider) })
}

export async function connectWallet() {
  const client = getWalletClient()
  await client.requestAddresses()
}

function hasProviderCode(error: unknown, code: number): boolean {
  if (!error || typeof error !== 'object') return false
  if ('code' in error && error.code === code) return true
  return 'cause' in error && hasProviderCode(error.cause, code)
}

export async function switchWalletNetwork() {
  const client = getWalletClient()
  try {
    await client.switchChain({ id: auctionChain.id })
  } catch (error) {
    if (!hasProviderCode(error, 4902)) throw error
    await client.addChain({ chain: auctionChain })
    await client.switchChain({ id: auctionChain.id })
  }
}

export function describeWalletError(error: unknown) {
  if (hasProviderCode(error, 4001)) return 'You declined the wallet request.'
  if (error instanceof BaseError) {
    const revert = error.walk((cause) => cause instanceof ContractFunctionRevertedError)
    if (revert instanceof ContractFunctionRevertedError && revert.data) {
      return auctionErrors[revert.data.errorName] ?? 'The contract rejected this transaction.'
    }

    const cause = error.walk(
      (cause) =>
        typeof cause === 'object' && cause !== null && 'data' in cause && isHex(cause.data),
    )
    if (typeof cause === 'object' && cause !== null && 'data' in cause && isHex(cause.data)) {
      try {
        const { errorName } = decodeErrorResult({ abi: auctionAbi, data: cause.data })
        return auctionErrors[errorName] ?? 'The contract rejected this transaction.'
      } catch {
        return 'The contract rejected this transaction.'
      }
    }

    return error.shortMessage
  }
  return error instanceof Error ? error.message : 'The wallet request failed.'
}

export async function sendContractTransaction(
  account: Address,
  to: Address,
  data: Hex,
  value?: bigint,
) {
  const client = getWalletClient()
  const [accounts, walletChain, rpcChain] = await Promise.all([
    client.getAddresses(),
    client.getChainId(),
    publicClient.getChainId(),
  ])
  if (!accounts[0] || !isAddressEqual(accounts[0], account)) {
    throw new Error('Switch back to the wallet that started this action.')
  }
  if (walletChain !== auctionChain.id) {
    throw new Error('Switch your wallet to Jastery Local and try again.')
  }
  if (rpcChain !== auctionChain.id) throw new Error('The local auction network is unavailable.')

  await publicClient.call({ account, to, data, value })
  const hash = await client.sendTransaction({ account, to, data, value })
  return { hash }
}

export async function checkContractTransaction(hash: Hash, timeout: number) {
  let replaced = false
  const receipt = await publicClient.waitForTransactionReceipt({
    hash,
    timeout,
    onReplaced: ({ reason }) => {
      replaced = reason !== 'repriced'
    },
  })
  return { receipt, replaced }
}
