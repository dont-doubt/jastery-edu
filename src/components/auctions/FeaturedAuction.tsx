'use client'

import { NavArrowLeft, NavArrowRight } from 'iconoir-react'
import { useEffect, useEffectEvent, useState } from 'react'
import type { Auction } from '@/utils/auctions/readAuctions'
import { preloadFeaturedArtwork } from './AuctionArtwork'
import AuctionCard from './AuctionCard'

const rotationIntervalMs = 12_000
const seedKey = 'jastery:featured-seed'
const arrowButton =
  'grid size-34 place-items-center rounded-full text-muted hover:bg-accent-wash hover:text-ink'

function getSessionSeed() {
  const seed = Math.random()
  try {
    const saved = sessionStorage.getItem(seedKey)
    if (saved !== null && Number(saved) >= 0 && Number(saved) < 1) return Number(saved)
    sessionStorage.setItem(seedKey, String(seed))
  } catch {
    return seed
  }
  return seed
}

export default function FeaturedAuction({ auctions }: { auctions: Auction[] }) {
  const [seed, setSeed] = useState<number>()
  const [selectedId, setSelectedId] = useState<bigint>()
  const [autoRotate, setAutoRotate] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    setSeed(getSessionSeed())
    setAutoRotate(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [])

  const selectedIndex = auctions.findIndex((auction) => auction.id === selectedId)
  const index = selectedIndex < 0 ? Math.floor((seed ?? 0) * auctions.length) : selectedIndex
  const featured = auctions[index]
  const count = auctions.length
  const nextImage = count > 1 ? auctions[(index + 1) % count]?.nft.image : undefined
  const previousImage = count > 2 ? auctions[(index - 1 + count) % count]?.nft.image : undefined

  useEffect(() => {
    if (seed === undefined) return
    preloadFeaturedArtwork(nextImage)
    preloadFeaturedArtwork(previousImage)
  }, [seed, nextImage, previousImage])

  function move(direction: 1 | -1) {
    const next = auctions[(index + direction + count) % count]
    if (next) setSelectedId(next.id)
  }

  function browse(direction: 1 | -1) {
    setAutoRotate(false)
    move(direction)
  }

  const advance = useEffectEvent(() => {
    if (!document.hidden) move(1)
  })

  useEffect(() => {
    if (!autoRotate || hovered || focused || count < 2) return
    const timer = window.setInterval(advance, rotationIntervalMs)
    return () => window.clearInterval(timer)
  }, [autoRotate, count, featured?.id, focused, hovered])

  if (!featured) return null

  return (
    <div
      className="grid min-w-0 gap-12"
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setHovered(true)
      }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false)
      }}
    >
      <AuctionCard
        auction={featured}
        featured
        controls={
          count > 1 ? (
            <div
              className="relative z-1 ms-auto flex gap-2"
              role="group"
              aria-label="Featured lots"
            >
              <button
                type="button"
                className={arrowButton}
                aria-label="Previous featured lot"
                onClick={() => browse(-1)}
              >
                <NavArrowLeft width={16} height={16} aria-hidden />
              </button>
              <button
                type="button"
                className={arrowButton}
                aria-label="Next featured lot"
                onClick={() => browse(1)}
              >
                <NavArrowRight width={16} height={16} aria-hidden />
              </button>
            </div>
          ) : undefined
        }
      />
    </div>
  )
}
