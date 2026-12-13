'use client'

import { useState } from 'react'
import Link from 'next/link'
import AuctionArtwork from './AuctionArtwork'
import ErrorNotice from '@/components/ErrorNotice'
import Loading from '@/components/Loading'
import { auctionAddress } from '@/utils/auctions/contracts'
import { getAuctionPhase, readAuctions } from '@/utils/auctions/readAuctions'
import { useAuctionQuery } from '@/utils/auctions/useAuctionQuery'
import AuctionStatus from './AuctionStatus'

export default function AuctionsCatalog() {
  const [completed, setCompleted] = useState(false)
  const { data, error, refresh } = useAuctionQuery(readAuctions, !!auctionAddress)

  if (!auctionAddress) return <p>Auctions are currently unavailable.</p>
  if (error) return <ErrorNotice message={error} onRetry={refresh} />
  if (!data) return <Loading label="Loading lots" onRetry={refresh} />

  return (
    <section>
      <div className="mb-24 flex items-center justify-between gap-12">
        <h1 className="font-serif text-[36px]">{completed ? 'Completed auctions' : 'Auctions'}</h1>
        <button className="underline" onClick={() => setCompleted(!completed)}>
          {completed ? 'View active lots' : 'View completed lots'}
        </button>
      </div>
      <div className="grid gap-24 sm:grid-cols-2">
        {data
          .filter((auction) => auction.finalized === completed)
          .map((auction) => (
            <Link href={`/auctions/${auction.id}`} key={auction.id} className="grid gap-8">
              <AuctionArtwork nft={auction.nft} />
              <h2 className="font-serif text-[28px]">{auction.nft.name}</h2>
              <AuctionStatus phase={getAuctionPhase(auction)} />
            </Link>
          ))}
      </div>
    </section>
  )
}
