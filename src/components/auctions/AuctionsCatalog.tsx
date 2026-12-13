'use client'

import Link from 'next/link'
import AuctionArtwork from './AuctionArtwork'
import ErrorNotice from '@/components/ErrorNotice'
import Loading from '@/components/Loading'
import { auctionAddress } from '@/utils/auctions/contracts'
import { getAuctionPhase, readAuctions } from '@/utils/auctions/readAuctions'
import { useAuctionQuery } from '@/utils/auctions/useAuctionQuery'
import AuctionStatus from './AuctionStatus'

export default function AuctionsCatalog() {
  const { data, error, refresh } = useAuctionQuery(readAuctions, !!auctionAddress)

  if (!auctionAddress) return <p>Auctions are currently unavailable.</p>
  if (error) return <ErrorNotice message={error} onRetry={refresh} />
  if (!data) return <Loading label="Loading lots" onRetry={refresh} />

  return (
    <div className="grid gap-24 sm:grid-cols-2">
      {data.map((auction) => (
        <Link href={`/auctions/${auction.id}`} key={auction.id} className="grid gap-8">
          <AuctionArtwork nft={auction.nft} />
          <h2 className="font-serif text-[28px]">{auction.nft.name}</h2>
          <AuctionStatus phase={getAuctionPhase(auction)} />
        </Link>
      ))}
    </div>
  )
}
