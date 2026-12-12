import type { AuctionPhase } from './readAuctions'

export const phaseLabels: Record<AuctionPhase, string> = {
  commit: 'Open for bids',
  reveal: 'Reveal period',
  finalize: 'Ready to finalize',
  ended: 'Ended',
}
