'use client'

import { useState } from 'react'
import { getAuctionPhase, type Auction } from '@/utils/auctions/readAuctions'
import CatalogGroup from './CatalogGroup'

const activePhases = ['commit', 'reveal', 'finalize'] as const
const filterRow = 'grid grid-cols-[58px_minmax(0,1fr)] items-baseline gap-14'
const filterButton =
  'min-h-34 py-4 text-[14px] font-medium leading-[1.3] text-muted hover:text-ink aria-pressed:text-ink aria-pressed:underline aria-pressed:decoration-accent-ink aria-pressed:decoration-2 aria-pressed:underline-offset-4'
const phaseFilters = [
  { value: 'all', label: 'All' },
  { value: 'commit', label: 'Bidding' },
  { value: 'reveal', label: 'Reveal' },
  { value: 'finalize', label: 'Finalize' },
] as const
export type PhaseFilter = (typeof phaseFilters)[number]['value']

const sortModes = [
  { value: 'ending', label: 'Ending soon' },
  { value: 'newest', label: 'Newest' },
  { value: 'bids', label: 'Most bids' },
] as const

function closesAt(auction: Auction) {
  return getAuctionPhase(auction) === 'commit' ? auction.biddingEndsAt : auction.revealEndsAt
}

function compareBigInt(left: bigint, right: bigint) {
  if (left === right) return 0
  return left < right ? -1 : 1
}

export default function CatalogBrowser({
  auctions,
  phaseFilter,
  setPhaseFilter,
  filterPhases = true,
}: {
  auctions: Auction[]
  phaseFilter: PhaseFilter
  setPhaseFilter: (phase: PhaseFilter) => void
  filterPhases?: boolean
}) {
  const [sort, setSort] = useState<(typeof sortModes)[number]['value']>('ending')
  const shownPhases = !filterPhases || phaseFilter === 'all' ? activePhases : [phaseFilter]
  const groups = shownPhases
    .map((phase) => ({
      phase,
      lots: auctions.filter((auction) => getAuctionPhase(auction) === phase),
    }))
    .filter(({ lots }) => lots.length > 0)

  function orderGroup(group: Auction[]) {
    if (sort === 'newest') return group
    return group.toSorted((left, right) =>
      sort === 'bids'
        ? compareBigInt(right.commitmentCount, left.commitmentCount)
        : compareBigInt(closesAt(left), closesAt(right)),
    )
  }

  return (
    <>
      <div className="grid gap-12">
        {filterPhases && (
          <div className={filterRow} role="group" aria-label="Phase">
            <span className="text-[13px] font-[650] text-ink">Phase</span>
            <div className="flex flex-wrap items-center gap-x-10">
              {phaseFilters.map(({ value, label }) => (
                <button
                  className={filterButton}
                  key={value}
                  type="button"
                  aria-pressed={phaseFilter === value}
                  onClick={() => setPhaseFilter(value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className={filterRow} role="group" aria-label="Sort by">
          <span className="text-[13px] font-[650] text-ink">Sort by</span>
          <div className="flex flex-wrap items-center gap-x-10">
            {sortModes.map(({ value, label }) => (
              <button
                className={filterButton}
                key={value}
                type="button"
                aria-pressed={sort === value}
                onClick={() => setSort(value)}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>
      {groups.map(({ phase, lots }, index) => (
        <CatalogGroup key={phase} auctions={orderGroup(lots)} phase={phase} separated={index > 0} />
      ))}
      {filterPhases && phaseFilter !== 'all' && !groups.length && (
        <p className="text-[13px] text-muted">No auctions in this phase.</p>
      )}
    </>
  )
}
