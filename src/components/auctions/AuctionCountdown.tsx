'use client'

import { useEffect, useState } from 'react'
import { formatTimeLeft } from '@/utils/auctions/auctionDisplay'
import { auctionDeadline, type Auction } from '@/utils/auctions/readAuctions'

export default function AuctionCountdown({ auction }: { auction: Auction }) {
  const endsAt = auctionDeadline(auction)
  const [now, setNow] = useState(() => performance.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(performance.now()), 1000)
    return () => clearInterval(timer)
  }, [])

  return formatTimeLeft(endsAt, now)
}
