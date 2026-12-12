'use client'

import { useEffect, useState } from 'react'
import ErrorNotice from '@/components/ErrorNotice'
import Loading from '@/components/Loading'
import { auctionAddress } from '@/utils/auctions/contracts'
import { getAuctionPhase, readAuctions, type Auction } from '@/utils/auctions/readAuctions'
import AuctionStatus from './AuctionStatus'

export default function AuctionsCatalog() {
  const [data, setData] = useState<Auction[]>()
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const refresh = () => setAttempt((n) => n + 1)

  useEffect(() => {
    if (!auctionAddress) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>

    async function reload() {
      try {
        const lots = await readAuctions()
        if (!cancelled) {
          setData(lots)
          setError('')
        }
      } catch {
        if (!cancelled) setError('Cannot reach Anvil. Is it running?')
      }
      if (!cancelled) timer = setTimeout(reload, 5000)
    }

    void reload()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [attempt])

  if (!auctionAddress) return <p>Auctions are currently unavailable.</p>
  if (error) return <ErrorNotice message={error} onRetry={refresh} />
  if (!data) return <Loading label="Loading lots" onRetry={refresh} />

  return (
    <div className="grid gap-24 sm:grid-cols-2">
      {data.map((auction) => (
        <article key={auction.id} className="grid gap-8">
          <img className="aspect-3/2 w-full object-cover" src={auction.nft.image} alt="" />
          <h2 className="font-serif text-[28px]">{auction.nft.name}</h2>
          <AuctionStatus phase={getAuctionPhase(auction)} />
        </article>
      ))}
    </div>
  )
}
