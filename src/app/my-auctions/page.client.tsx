'use client'

import { useCallback } from 'react'
import { ArrowLeft } from 'iconoir-react'
import Link from 'next/link'
import MyAuctionList from '@/components/auctions/MyAuctionList'
import ErrorNotice from '@/components/ErrorNotice'
import Loading from '@/components/Loading'
import WalletButton from '@/components/wallet/WalletButton'
import { auctionAddress } from '@/utils/auctions/contracts'
import { nextAuctionPoll } from '@/utils/auctions/readAuctions'
import { readMyAuctions, type MyAuction } from '@/utils/auctions/readMyAuctions'
import { useAuctionQuery } from '@/utils/auctions/useAuctionQuery'
import { useWallet } from '@/utils/auctions/walletContext'
import { backLink, detailPageShell, emptyPanel, outlineButton } from '@/utils/styles'

function nextPoll(entries: MyAuction[]) {
  return nextAuctionPoll(entries.map(({ auction }) => auction))
}

export default function MyAuctionsPage() {
  const { account, correctNetwork } = useWallet()
  const load = useCallback(async () => {
    if (!account) throw new Error('Connect a wallet to view your auctions.')
    return readMyAuctions(account)
  }, [account])
  const canLoad = !!(auctionAddress && account && correctNetwork)
  const { data, error, refresh } = useAuctionQuery(load, canLoad, nextPoll)

  return (
    <main className={detailPageShell}>
      <Link href="/" className={backLink}>
        <ArrowLeft width={17} height={17} aria-hidden /> All auctions
      </Link>
      <h1 className="mb-24 font-serif text-[clamp(42px,6vw,66px)] leading-[1.1] font-normal tracking-[-.045em] wrap-anywhere">
        My auctions
      </h1>
      {!auctionAddress && <p className={emptyPanel}>Auctions are currently unavailable.</p>}
      {!!auctionAddress && !canLoad && (
        <div className={emptyPanel}>
          <WalletButton connectLabel="Connect to view my auctions" />
        </div>
      )}
      {canLoad && !data && !error && <Loading onRetry={refresh} label="Loading your auctions" />}
      {error && (
        <div className="mb-12">
          <ErrorNotice message={error} onRetry={refresh} />
        </div>
      )}
      {data && !data.length && !error && (
        <div className={emptyPanel}>
          <p>No bids or listings for this wallet yet.</p>
          <Link className={outlineButton} href="/">
            Browse auctions
          </Link>
        </div>
      )}
      {!!data?.length && <MyAuctionList key={account} entries={data} />}
    </main>
  )
}
