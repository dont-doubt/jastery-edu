import {
  BaseError,
  ContractFunctionRevertedError,
  isAddressEqual,
  zeroAddress,
  type Address,
} from 'viem'
import { collectionAbi, getAuctionContract, publicClient } from './contracts'

type Nft = {
  id: bigint
  name: string
  description?: string
  image?: string
  source?: string
}

const metadataRequests = new Map<string, Promise<Nft>>()

export class AuctionNotFoundError extends Error {
  constructor() {
    super('Auction not found')
  }
}

let settingRequest: ReturnType<typeof loadAuctionSettings> | undefined

function loadAuctionSettings() {
  const contract = getAuctionContract()
  return Promise.all([
    publicClient.readContract({ ...contract, functionName: 'collection' }),
    publicClient.readContract({ ...contract, functionName: 'bondAmount' }),
  ])
}

function readAuctionSettings() {
  settingRequest ??= loadAuctionSettings().catch((error: unknown) => {
    settingRequest = undefined
    throw error
  })
  return settingRequest
}

function readNft(collection: Address, id: bigint) {
  const key = `${collection}:${id}`
  const cached = metadataRequests.get(key)
  if (cached) return cached

  const request = fetchNft(collection, id)
  metadataRequests.set(key, request)
  void request.catch(() => metadataRequests.delete(key))
  return request
}

async function fetchNft(collection: Address, id: bigint): Promise<Nft> {
  const uri = await publicClient.readContract({
    address: collection,
    abi: collectionAbi,
    functionName: 'tokenURI',
    args: [id],
  })
  const response = await fetch(uri, { signal: AbortSignal.timeout(3500) })
  if (!response.ok) throw new Error('Could not load the lot artwork.')
  const data: unknown = await response.json()
  const nft: Nft = { id, name: `Lot #${id}` }
  if (!data || typeof data !== 'object') return nft

  if ('name' in data && typeof data.name === 'string' && data.name.trim()) {
    nft.name = data.name
  }
  if ('description' in data && typeof data.description === 'string') {
    nft.description = data.description
  }
  if ('image' in data && typeof data.image === 'string') {
    nft.image = data.image
  }
  if (
    'external_url' in data &&
    typeof data.external_url === 'string' &&
    data.external_url.startsWith('https://')
  ) {
    nft.source = data.external_url
  }
  return nft
}

let lastBlock: { timestamp: bigint; observedAt: number } | undefined

async function readAuctionBlock() {
  const { number, timestamp } = await publicClient.getBlock()
  const now = performance.now()
  // Keep ticks aligned across polls, but resync if Anvil advances its clock.
  let observedAt = now
  if (lastBlock) {
    const expected = lastBlock.observedAt + Number(timestamp - lastBlock.timestamp) * 1000
    if (timestamp === lastBlock.timestamp || Math.abs(expected - now) < 1500) observedAt = expected
  }
  lastBlock = { timestamp, observedAt }
  return { number, timestamp, observedAt }
}

async function readAuction(
  id: bigint,
  block: Awaited<ReturnType<typeof readAuctionBlock>>,
  collection: Address,
) {
  const auction = await publicClient.readContract({
    ...getAuctionContract(),
    functionName: 'getAuction',
    args: [id],
    blockNumber: block.number,
  })
  const nft = await readNft(collection, auction.tokenId).catch((): Nft => ({
    id: auction.tokenId,
    name: `Lot #${auction.tokenId}`,
  }))
  return {
    ...auction,
    id,
    blockNumber: block.number,
    timestamp: block.timestamp,
    observedAt: block.observedAt,
    nft,
  }
}

export type Auction = Awaited<ReturnType<typeof readAuction>>
export type AuctionPhase = 'commit' | 'reveal' | 'finalize' | 'ended'
export type LotNft = Nft

export function canClaimNft(auction: Auction, account: Address) {
  if (!auction.finalized || auction.nftClaimed) return false
  const recipient = auction.winner === zeroAddress ? auction.seller : auction.winner
  return isAddressEqual(recipient, account)
}

export function getAuctionPhase(auction: Auction): AuctionPhase {
  if (auction.finalized) return 'ended'
  if (auction.timestamp >= auction.revealEndsAt) return 'finalize'
  if (auction.timestamp >= auction.biddingEndsAt) return 'reveal'
  return 'commit'
}

export function auctionDeadline({ biddingEndsAt, revealEndsAt, timestamp, observedAt }: Auction) {
  const deadline = timestamp < biddingEndsAt ? biddingEndsAt : revealEndsAt
  return observedAt + Number(deadline - timestamp) * 1000
}

export function nextAuctionPoll(auctions: Auction[], interval = 12_000) {
  const now = performance.now()
  let delay = interval
  for (const auction of auctions) {
    if (auction.finalized || auction.timestamp >= auction.revealEndsAt) continue
    const remaining = auctionDeadline(auction) - now
    if (remaining > 0) delay = Math.min(delay, Math.ceil(remaining) + 50)
  }
  return delay
}

export function readAuctionCount(blockNumber?: bigint) {
  return publicClient.readContract({
    ...getAuctionContract(),
    functionName: 'auctionCount',
    blockNumber,
  })
}

export async function readAuctions() {
  const [[collection], block] = await Promise.all([readAuctionSettings(), readAuctionBlock()])
  const count = await readAuctionCount(block.number)
  const ids = Array.from({ length: Number(count) }, (_, index) => count - BigInt(index))
  return Promise.all(ids.map((id) => readAuction(id, block, collection)))
}

export async function readAuctionDetails(id: bigint, account?: Address) {
  const contract = getAuctionContract()
  const [[collection, bond], block] = await Promise.all([readAuctionSettings(), readAuctionBlock()])

  try {
    const [auction, bid, claimable, balance] = await Promise.all([
      readAuction(id, block, collection),
      account
        ? publicClient.readContract({
            ...contract,
            functionName: 'getBid',
            args: [id, account],
            blockNumber: block.number,
          })
        : undefined,
      account
        ? publicClient.readContract({
            ...contract,
            functionName: 'claimableEth',
            args: [id, account],
            blockNumber: block.number,
          })
        : 0n,
      account
        ? publicClient.getBalance({ address: account, blockNumber: block.number })
        : undefined,
    ])
    return { auction, bond, bid, claimable, balance }
  } catch (error) {
    const cause =
      error instanceof BaseError &&
      error.walk((item) => item instanceof ContractFunctionRevertedError)
    if (
      cause instanceof ContractFunctionRevertedError &&
      cause.data?.errorName === 'UnknownAuction'
    ) {
      throw new AuctionNotFoundError()
    }
    throw error
  }
}

export type AuctionDetails = Awaited<ReturnType<typeof readAuctionDetails>>

export async function readOwnedNfts(account: Address) {
  const [[collection, bond], block] = await Promise.all([
    readAuctionSettings(),
    publicClient.getBlock(),
  ])
  const nftContract = { address: collection, abi: collectionAbi, blockNumber: block.number }
  const [balance, count] = await Promise.all([
    publicClient.readContract({ ...nftContract, functionName: 'balanceOf', args: [account] }),
    publicClient.readContract({ ...nftContract, functionName: 'totalMinted' }),
  ])
  if (balance === 0n) return { collection, bond, tokens: [] }
  const ids = Array.from({ length: Number(count) }, (_, index) => BigInt(index) + 1n)
  const tokens = await Promise.all(
    ids.map(async (id) => {
      const owner = await publicClient.readContract({
        ...nftContract,
        functionName: 'ownerOf',
        args: [id],
      })
      if (!isAddressEqual(owner, account)) return null
      return readNft(collection, id).catch((): Nft => ({ id, name: `Lot #${id}` }))
    }),
  )
  return { collection, bond, tokens: tokens.filter((token) => token !== null) }
}
