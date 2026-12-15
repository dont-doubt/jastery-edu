import {
  numberToHex,
  parseEventLogs,
  zeroAddress,
  type Address,
  type ParseEventLogsReturnType,
} from 'viem'
import { auctionAbi, getAuctionContract, publicClient } from './contracts'

type AuctionEvent = ParseEventLogsReturnType<typeof auctionAbi, undefined, true>[number]

function describeEvent({ eventName, args }: AuctionEvent): {
  label: string
  account?: Address
  role?: string
  amount?: bigint
} {
  switch (eventName) {
    case 'AuctionCreated':
      return { label: 'Auction listed', role: 'Seller', account: args.seller }
    case 'BidCommitted':
      return { label: 'Sealed bid placed', role: 'Bidder', account: args.bidder }
    case 'BidRevealed':
      return { label: 'Bid revealed', role: 'Bidder', account: args.bidder, amount: args.amount }
    case 'AuctionFinalized':
      return args.winner === zeroAddress
        ? { label: 'Ended without a winner' }
        : { label: 'Auction won', role: 'Winner', account: args.winner, amount: args.winningBid }
    case 'NftClaimed':
      return { label: 'NFT claimed', role: 'Recipient', account: args.recipient }
    case 'EthWithdrawn':
      return { label: 'ETH withdrawn', role: 'Account', account: args.account, amount: args.amount }
  }
}

export async function readAuctionActivity(id: bigint) {
  const { address, abi } = getAuctionContract()
  // Every auction event has auctionId as its first indexed argument.
  const logs = await publicClient.request({
    method: 'eth_getLogs',
    params: [
      {
        address,
        fromBlock: '0x0',
        toBlock: 'latest',
        topics: [null, numberToHex(id, { size: 32 })],
      },
    ],
  })
  const events = parseEventLogs({ abi, logs }).reverse()
  const times = new Map<string, Promise<bigint>>()
  function blockTime(event: AuctionEvent) {
    if (event.blockTimestamp != null) return event.blockTimestamp
    const blockHash = event.blockHash
    const cached = times.get(blockHash)
    if (cached) return cached
    const time = publicClient.getBlock({ blockHash }).then((block) => block.timestamp)
    times.set(blockHash, time)
    return time
  }

  return Promise.all(
    events.map(async (event) => {
      return {
        ...describeEvent(event),
        timestamp: await blockTime(event),
        blockNumber: event.blockNumber,
        hash: event.transactionHash,
        logIndex: event.logIndex,
      }
    }),
  )
}
