import { getAddress, keccak256, toHex } from 'viem'

export const auctions = [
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
