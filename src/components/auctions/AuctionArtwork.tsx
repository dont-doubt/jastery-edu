'use client'

import { useState } from 'react'
import { MediaImage } from 'iconoir-react'
import Image from 'next/image'
import type { LotNft } from '@/utils/auctions/readAuctions'

function imageSource(image: string | undefined) {
  if (!image) return
  if (image.startsWith('/') && !image.startsWith('//')) return image
  if (image.startsWith('https://') || image.startsWith('data:image/')) return image
}

export default function AuctionArtwork({
  nft,
  aboveFold = false,
  sizes = '(max-width: 720px) 100vw, 52vw',
  className = 'aspect-3/2 rounded-xl',
}: {
  nft: LotNft
  aboveFold?: boolean
  sizes?: string
  className?: string
}) {
  const source = imageSource(nft.image)
  const [unavailableSource, setUnavailableSource] = useState<string>()

  return (
    <div className={`relative grid place-items-center bg-artwork text-muted ${className}`}>
      {source && unavailableSource !== source ? (
        <Image
          className="rounded-[inherit] object-cover"
          src={source}
          alt={nft.name}
          fill
          sizes={sizes}
          unoptimized={!source.startsWith('/')}
          loading={aboveFold ? 'eager' : undefined}
          fetchPriority={aboveFold ? 'high' : undefined}
          onError={() => setUnavailableSource(source)}
        />
      ) : (
        <div
          className="grid justify-items-center gap-6 p-8 text-center text-[13px]"
          role="img"
          aria-label={`Artwork unavailable for ${nft.name}`}
        >
          <MediaImage strokeWidth={1.25} width={32} height={32} aria-hidden />
          <span aria-hidden>Artwork unavailable</span>
        </div>
      )}
    </div>
  )
}
