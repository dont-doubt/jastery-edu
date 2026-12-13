import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { auctionAddress } from '@/utils/auctions/contracts'
import { readAuctionCount } from '@/utils/auctions/readAuctions'
import AuctionPage from './page.client'

const lotExists = cache(async (id: string) => {
  if (!/^[1-9]\d{0,77}$/.test(id) || BigInt(id) >= 1n << 256n) return false
  const count = auctionAddress ? await readAuctionCount().catch(() => undefined) : undefined
  return count === undefined || BigInt(id) <= count
})

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  return { title: (await lotExists(id)) ? `Lot #${id}` : 'Auction not found' }
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!(await lotExists(id))) notFound()

  return <AuctionPage id={id} />
}
