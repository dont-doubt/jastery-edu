'use client'

import { useCallback } from 'react'
import { ArrowLeft } from 'iconoir-react'
import Link from 'next/link'
import CreateAuctionForm from '@/components/auctions/CreateAuctionForm'
import ErrorNotice from '@/components/ErrorNotice'
import Loading from '@/components/Loading'
import WalletButton from '@/components/wallet/WalletButton'
import { auctionAddress } from '@/utils/auctions/contracts'
import { readOwnedNfts } from '@/utils/auctions/readAuctions'
import { useAuctionQuery } from '@/utils/auctions/useAuctionQuery'
import { useWallet } from '@/utils/auctions/walletContext'
import { backLink, detailPageShell, emptyPanel } from '@/utils/styles'

export default function CreatePage() {
  const { account, correctNetwork } = useWallet()
  const load = useCallback(async () => {
    if (!account) throw new Error('Connect a wallet to view your NFTs.')
    return readOwnedNfts(account)
  }, [account])
  const canLoad = !!(auctionAddress && account && correctNetwork)
  const { data, error, refresh } = useAuctionQuery(load, canLoad, 12_000)

  return (
    <main className={detailPageShell}>
      <Link href="/" className={backLink}>
        <ArrowLeft width={17} height={17} aria-hidden /> All auctions
      </Link>
      <div className="mb-34 max-[650px]:mb-24">
        <h1 className="font-serif text-[clamp(52px,8vw,88px)] leading-[1.1] font-normal tracking-[-.045em] wrap-anywhere">
          Create auction
        </h1>
      </div>
      {!auctionAddress && <p className={emptyPanel}>Auction network unavailable.</p>}
      {!!auctionAddress && !canLoad && (
        <div className={emptyPanel}>
          <WalletButton />
        </div>
      )}
      {canLoad && !data && !error && <Loading onRetry={refresh} label="Loading your NFTs" />}
      {error && (
        <div className="mb-12">
          <ErrorNotice message={error} onRetry={refresh} />
        </div>
      )}
      {data && account && <CreateAuctionForm key={account} inventory={data} account={account} />}
    </main>
  )
}
