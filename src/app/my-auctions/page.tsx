import type { Metadata } from 'next'
import MyAuctionsPage from './page.client'

export const metadata: Metadata = { title: 'My auctions' }

export default function Page() {
  return <MyAuctionsPage />
}
