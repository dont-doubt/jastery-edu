import type { Address } from 'viem'
import type { AuctionPhase } from './readAuctions'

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
