'use client'

import { useEffect, useState } from 'react'
import { formatTimeLeft } from '@/utils/auctions/auctionDisplay'
import { auctionDeadline, type Auction } from '@/utils/auctions/readAuctions'

export default function AuctionCountdown({ auction }: { auction: Auction }) {
  const endsAt = auctionDeadline(auction)
  const [now, setNow] = useState(() => performance.now())

  useEffect(() => {
    let timer: number
    function tick() {
      clearTimeout(timer)
      const current = performance.now()
      setNow(current)
      const remaining = endsAt - current
      if (remaining <= 0) return
      const step = remaining >= 3_660_000 ? 60_000 : 1000
      timer = window.setTimeout(tick, Math.ceil(remaining) % step || step)
    }
    tick()
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [endsAt])

  return formatTimeLeft(endsAt, now)
}
