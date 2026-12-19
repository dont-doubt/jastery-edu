import { isAddressEqual, type Address } from 'viem'
import { getAuctionContract, publicClient } from './contracts'
import { canClaimNft, getAuctionPhase, readAuctions, type Auction } from './readAuctions'

async function readParticipation(auction: Auction, account: Address) {
  const seller = isAddressEqual(auction.seller, account)
  const leading = isAddressEqual(auction.winner, account)
  const won = auction.finalized && leading
  const contract = getAuctionContract()
  const query = {
    ...contract,
    args: [auction.id, account],
    blockNumber: auction.blockNumber,
  } as const

  let bidAmount = leading ? auction.winningBid : 0n
  if (!seller && !leading) {
    if (!auction.commitmentCount) return null
    const bid = await publicClient.readContract({ ...query, functionName: 'getBid' })
    if (!bid.commitOrder) return null
    bidAmount = bid.amount
  }

  const phase = getAuctionPhase(auction)
  const canWithdraw = auction.finalized && !won && (seller ? auction.proceeds : bidAmount) > 0n
  const claimable = canWithdraw
    ? await publicClient.readContract({ ...query, functionName: 'claimableEth' })
    : 0n
  const canClaim = canClaimNft(auction, account)
  const needsReveal = phase === 'reveal' && !seller && !bidAmount
  const needsAction = needsReveal || phase === 'finalize' || canClaim || claimable > 0n

  return { auction, phase, seller, won, bidAmount, claimable, canClaim, needsReveal, needsAction }
}

export type MyAuction = NonNullable<Awaited<ReturnType<typeof readParticipation>>>

export async function readMyAuctions(account: Address) {
  const auctions = await readAuctions()
  const entries = await Promise.all(auctions.map((auction) => readParticipation(auction, account)))
  return entries
    .filter((entry) => entry !== null)
    .sort((a, b) => {
      if (a.needsReveal && b.needsReveal) {
        return Number(a.auction.revealEndsAt - b.auction.revealEndsAt)
      }
      return (
        Number(b.needsReveal) - Number(a.needsReveal) ||
        Number(b.needsAction) - Number(a.needsAction) ||
        Number(a.auction.finalized) - Number(b.auction.finalized)
      )
    })
}
