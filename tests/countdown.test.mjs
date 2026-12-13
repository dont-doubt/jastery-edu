import assert from 'node:assert/strict'
import test from 'node:test'
import { formatTimeLeft, localAuctionTime } from '../src/utils/auctions/auctionDisplay.ts'

test('the countdown follows elapsed time even between block reads', () => {
  const deadline = 65_000
  assert.equal(formatTimeLeft(deadline, 4_000), '1m 01s')
  assert.equal(formatTimeLeft(deadline, 5_000), '1m 00s')
  assert.equal(formatTimeLeft(deadline, 6_000), '59s')
  assert.equal(formatTimeLeft(deadline, 32_000), '33s')
  assert.equal(formatTimeLeft(deadline, 32_999), '33s')
  assert.equal(formatTimeLeft(deadline, 33_000), '32s')
  assert.equal(formatTimeLeft(deadline, 64_999), '1s')
  assert.equal(formatTimeLeft(deadline, 65_000), '0s')
  assert.equal(formatTimeLeft(deadline, 70_000), '0s')
})

test('a two-minute deadline stays two minutes away after Anvil advances by 15 minutes', () => {
  const block = { timestamp: 1_800_000_900n, observedAt: 5000 }
  const localBlock = Math.floor(performance.timeOrigin + block.observedAt)
  assert.equal(localAuctionTime(block.timestamp + 120n, block).getTime(), localBlock + 120_000)
  assert.equal(localAuctionTime(block.timestamp - 20n, block).getTime(), localBlock - 20_000)
})
