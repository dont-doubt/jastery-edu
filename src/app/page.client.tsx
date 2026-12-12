'use client'

import AuctionsCatalog from '@/components/auctions/AuctionsCatalog'
import { pageShell } from '@/utils/styles'

export default function AuctionsPage() {
  return (
    <main className={`${pageShell} pt-44 pb-80 max-[650px]:pt-34 max-[650px]:pb-50`}>
      <AuctionsCatalog />
    </main>
  )
}
