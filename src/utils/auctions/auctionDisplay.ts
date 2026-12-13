import type { Address } from 'viem'
import type { Auction, AuctionPhase } from './readAuctions'

export const phaseLabels: Record<AuctionPhase, string> = {
  commit: 'Open for bids',
  reveal: 'Reveal period',
  finalize: 'Ready to finalize',
  ended: 'Ended',
}

export function formatAddress(address: Address) {
  const lowercase = address.toLowerCase()
  return `${lowercase.slice(0, 6)}...${lowercase.slice(-4)}`
}

export function localAuctionTime(
  timestamp: bigint,
  block: Pick<Auction, 'timestamp' | 'observedAt'>,
) {
  // Anvil advances its clock when the demo lots are seeded.
  return new Date(
    performance.timeOrigin + block.observedAt + Number(timestamp - block.timestamp) * 1000,
  )
}

export function formatAuctionTime(date: Date) {
  return new Intl.DateTimeFormat('en', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  }).format(date)
}

export function formatTimeLeft(endsAt: number, now: number) {
  const seconds = Math.ceil((endsAt - now) / 1000)
  if (seconds <= 0) return '0s'
  if (seconds < 60) return `${seconds}s`
  if (seconds < 3600)
    return `${Math.floor(seconds / 60)}m ${String(seconds % 60).padStart(2, '0')}s`
  const minutes = Math.floor(seconds / 60)
  const hours = Math.floor(minutes / 60)
  if (hours >= 24) return `${Math.floor(hours / 24)}d ${hours % 24}h`
  return `${hours}h ${minutes % 60}m`
}
