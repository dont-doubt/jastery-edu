import { type Address } from 'viem'
import { collectionAbi, getAuctionContract, publicClient } from './contracts'

type Nft = {
  id: bigint
  name: string
  description?: string
  image?: string
  source?: string
}

const metadataRequests = new Map<string, Promise<Nft>>()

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

async function readAuctionBlock() {
  const { number, timestamp } = await publicClient.getBlock()
  return { number, timestamp }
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
    nft,
  }
}

export type Auction = Awaited<ReturnType<typeof readAuction>>
export type AuctionPhase = 'commit' | 'reveal' | 'finalize' | 'ended'

export function getAuctionPhase(auction: Auction): AuctionPhase {
  if (auction.finalized) return 'ended'
  if (auction.timestamp >= auction.revealEndsAt) return 'finalize'
  if (auction.timestamp >= auction.biddingEndsAt) return 'reveal'
  return 'commit'
}

export function readAuctionCount(blockNumber?: bigint) {
  return publicClient.readContract({
    ...getAuctionContract(),
    functionName: 'auctionCount',
    blockNumber,
  })
}

export async function readAuctions() {
  const [collection, block] = await Promise.all([
    publicClient.readContract({ ...getAuctionContract(), functionName: 'collection' }),
    readAuctionBlock(),
  ])
  const count = await readAuctionCount(block.number)
  const ids = Array.from({ length: Number(count) }, (_, index) => count - BigInt(index))
  return Promise.all(ids.map((id) => readAuction(id, block, collection)))
}
