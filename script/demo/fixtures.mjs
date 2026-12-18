import { getAddress, keccak256, toHex } from 'viem'
import catalog from './catalog.json' with { type: 'json' }

const day = 86_400
const minute = 60
const phaseSequence = [
  'long',
  'revealing',
  'long',
  'sold',
  'open',
  'ready',
  'long',
  'unsold',
  'revealing',
  'open',
]
const prices = [
  ['0.06', '0.055'],
  ['0.12', '0.08'],
  ['0.18', '0.11'],
  ['0.065', '0.055'],
  ['0.62', '0.49'],
  ['0.95', '0.73'],
  ['1.24', '0.88'],
  ['2.15', '1.65'],
  ['3.6', '2.1'],
  ['5.25', '4.4'],
  ['8.35', '6.7'],
  ['11.2', '8.6'],
]

const firstCatalogId = 6
const initialAuctions = [
  {
    id: 2n,
    phase: 'revealing',
    bids: [
      [1, '0.38', true],
      [3, '0.51', false],
    ],
  },
  {
    id: 3n,
    phase: 'sold',
    bids: [
      [1, '0.72', true],
      [2, '0.54', true],
    ],
  },
  { id: 4n, phase: 'open', bids: [[3, '0.64', false]] },
  { id: 5n, phase: 'unsold', bids: [[2, '0.43', false]] },
]

export function demoBidSalt(id, account) {
  return keccak256(toHex(`jastery-demo:${id}:${getAddress(account)}`))
}

export function createDemoFixtures() {
  const listings = []
  const auctions = [...initialAuctions]

  for (const [index, item] of catalog.entries()) {
    const phase = phaseSequence[index % phaseSequence.length]
    const id = BigInt(firstCatalogId + index)
    const [high, low] = prices[index % prices.length]
    const firstBidder = (index % 3) + 1
    const secondBidder = (firstBidder % 3) + 1
    const isOpen = phase === 'long' || phase === 'open'

    let biddingDuration = 10 * minute
    let revealDuration = 5 * minute
    if (isOpen) {
      const days = phase === 'long' ? 45 + ((index * 7) % 31) : 2 + (index % 5)
      biddingDuration = days * day
      revealDuration = 2 * day
    } else if (phase === 'revealing') {
      revealDuration = (1 + (index % 3)) * day
    }

    const metadata = JSON.stringify({
      name: item.name,
      description: item.description,
      image: item.image,
      external_url: item.source,
    })
    const tokenUri = `data:application/json;base64,${Buffer.from(metadata).toString('base64')}`
    listings.push({ biddingDuration, revealDuration, tokenUri })

    const bids = []
    if (phase === 'sold' || phase === 'ready') {
      bids.push([firstBidder, high, true], [secondBidder, low, true])
    } else if (phase === 'revealing') {
      bids.push([firstBidder, low, true], [secondBidder, high, false])
    } else if (index % 4 !== 0 && (phase !== 'unsold' || index % 20 < 10)) {
      bids.push([firstBidder, low, false])
    }
    auctions.push({ id, phase, bids })
  }

  return { listings, auctions }
}
