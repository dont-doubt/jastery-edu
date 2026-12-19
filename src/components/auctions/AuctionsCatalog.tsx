'use client'

import { MediaImage, Search } from 'iconoir-react'
import { useState } from 'react'
import ErrorNotice from '@/components/ErrorNotice'
import Loading from '@/components/Loading'
import { auctionAddress } from '@/utils/auctions/contracts'
import { getAuctionPhase, nextAuctionPoll, readAuctions } from '@/utils/auctions/readAuctions'
import { useAuctionQuery } from '@/utils/auctions/useAuctionQuery'
import { emptyPanel } from '@/utils/styles'
import AuctionCard from './AuctionCard'
import CatalogBrowser, { type PhaseFilter } from './CatalogBrowser'
import CatalogGroup from './CatalogGroup'
import FeaturedAuction from './FeaturedAuction'

const viewButton =
  'border-b-2 border-transparent px-2 pb-10 text-[15px] font-medium text-muted hover:text-ink aria-pressed:border-ink aria-pressed:text-ink'

const catalogLayout = 'grid items-start gap-[clamp(24px,4vw,50px)] max-[650px]:gap-30'
const catalogColumns = 'grid-cols-[minmax(0,1.55fr)_minmax(270px,1fr)] max-[650px]:grid-cols-1'

function CatalogPlaceholder() {
  return (
    <div aria-hidden className={`${catalogLayout} ${catalogColumns} motion-safe:animate-pulse`}>
      <div className="grid gap-18">
        <div className="aspect-[1.65] rounded-sm bg-subtle" />
        <div className="h-14 w-1/4 rounded-sm bg-subtle" />
        <div className="h-36 w-2/3 rounded-sm bg-subtle" />
      </div>
      <div className="grid gap-16">
        <div className="h-24 w-1/3 rounded-sm bg-subtle" />
        {[1, 2, 3, 4].map((row) => (
          <div key={row} className="flex items-center gap-14">
            <div className="aspect-3/2 w-1/3 max-w-128 rounded-sm bg-subtle" />
            <div className="h-20 w-1/2 rounded-sm bg-subtle" />
          </div>
        ))}
      </div>
    </div>
  )
}

function normalizeSearch(value: string) {
  return value.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

export default function AuctionsCatalog() {
  const [view, setView] = useState<'active' | 'completed'>('active')
  const [query, setQuery] = useState('')
  const [phaseFilter, setPhaseFilter] = useState<PhaseFilter>('all')
  const { data, error, refresh } = useAuctionQuery(readAuctions, !!auctionAddress, nextAuctionPoll)
  const terms = normalizeSearch(query).match(/[\p{L}\p{N}]+/gu) ?? []
  const searching = terms.length > 0
  const auctions = data?.filter((auction) => {
    if (auction.finalized !== (view === 'completed')) return false
    if (!searching) return true
    const text = normalizeSearch(`${auction.nft.name} ${auction.nft.description ?? ''}`)
    return terms.every((term) => text.includes(term))
  })
  const featuredPool =
    !searching && view === 'active'
      ? (auctions?.filter((auction) => {
          const phase = getAuctionPhase(auction)
          return phaseFilter === 'all' ? phase !== 'finalize' : phase === phaseFilter
        }) ?? [])
      : []
  const staticFeatured = !searching && view === 'completed' ? auctions?.[0] : undefined
  const listedAuctions = staticFeatured ? auctions?.slice(1) : auctions
  const splitLayout = !!listedAuctions?.length && (featuredPool.length > 0 || !!staticFeatured)

  return (
    <>
      <header className="mb-24 grid grid-cols-[minmax(0,1fr)_minmax(160px,240px)_max-content] items-end gap-x-24 gap-y-10 border-b border-line max-[650px]:grid-cols-[minmax(0,1fr)_max-content] max-[650px]:gap-x-14">
        <h1 className="mb-12 wrap-anywhere font-serif text-[clamp(42px,6vw,66px)] font-normal leading-[1.1] tracking-[-.045em] max-[650px]:col-span-full max-[650px]:mb-0">
          Auctions
        </h1>
        <label className="mb-12 flex min-h-40 min-w-0 items-center gap-8 rounded-md bg-subtle px-10 py-6 text-muted focus-within:outline-1 focus-within:outline-offset-2 focus-within:outline-accent-ink max-[650px]:mb-10 max-[360px]:col-span-full max-[360px]:mb-0">
          <Search className="shrink-0" width={17} height={17} aria-hidden />
          <input
            className="w-full min-w-0 bg-transparent text-[14px] text-ink placeholder:text-muted focus-visible:outline-none"
            type="search"
            aria-label="Search auctions"
            placeholder="Search lots"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <div
          className="flex min-h-40 justify-self-end gap-24 max-[360px]:col-start-2"
          role="group"
          aria-label="Filter auctions"
        >
          <button
            className={viewButton}
            type="button"
            onClick={() => setView('active')}
            aria-pressed={view === 'active'}
          >
            Active
          </button>
          <button
            className={viewButton}
            type="button"
            onClick={() => setView('completed')}
            aria-pressed={view === 'completed'}
          >
            Completed
          </button>
        </div>
      </header>
      {!auctionAddress && <p className={emptyPanel}>Auctions are currently unavailable.</p>}
      {!!auctionAddress && !data && !error && (
        <Loading label="Loading lots" onRetry={refresh}>
          <CatalogPlaceholder />
        </Loading>
      )}
      {error && <ErrorNotice message={error} onRetry={refresh} />}
      {!!auctions && auctions.length === 0 && !error && (
        <div className={emptyPanel}>
          <MediaImage width={30} height={30} strokeWidth={1.25} aria-hidden />
          <p>
            {searching
              ? 'No auctions match your search.'
              : view === 'active'
                ? 'No active auctions yet.'
                : 'No completed auctions yet.'}
          </p>
        </div>
      )}
      {!!auctions?.length && (
        <div
          className={`${catalogLayout} ${splitLayout ? catalogColumns : 'grid-cols-1'} ${error ? 'mt-12' : ''}`}
        >
          {!!featuredPool.length && <FeaturedAuction auctions={featuredPool} />}
          {staticFeatured && <AuctionCard auction={staticFeatured} featured wide={!splitLayout} />}
          {!!listedAuctions?.length && (
            <section
              className="grid min-w-0 gap-18"
              aria-label={searching ? 'Search results' : 'All auctions'}
            >
              <h2 className="font-serif text-[24px] font-normal leading-[1.2]">
                {searching
                  ? `${auctions.length} ${auctions.length === 1 ? 'result' : 'results'}`
                  : 'All auctions'}
              </h2>
              {view === 'active' ? (
                <CatalogBrowser
                  auctions={listedAuctions}
                  filterPhases={!searching}
                  phaseFilter={phaseFilter}
                  setPhaseFilter={setPhaseFilter}
                />
              ) : (
                <CatalogGroup key="ended" auctions={listedAuctions} phase="ended" />
              )}
            </section>
          )}
        </div>
      )}
    </>
  )
}
