import assert from 'node:assert/strict'
import test from 'node:test'
import {
  listingAfterReceipt,
  parseTransactionRecord,
  parseWindow,
} from '../src/utils/auctions/transactionRecord.ts'

const hash = `0x${'a'.repeat(64)}`
const listing = { tokenId: '4', biddingMinutes: '15', revealMinutes: '5' }

test('a submitted approval retains its hash and exact listing across storage round trips', () => {
  const broadcast = { status: 'broadcast', hash, listing }
  assert.deepEqual(parseTransactionRecord(JSON.stringify(broadcast)), broadcast)
})

test('only a successful approval can resume the same listing', () => {
  const broadcast = { status: 'broadcast', hash, listing }
  const ready = listingAfterReceipt(broadcast, true)
  assert.deepEqual(parseTransactionRecord(JSON.stringify(ready)), { status: 'ready', listing })
  assert.equal(listingAfterReceipt(broadcast, false), null)
  assert.equal(listingAfterReceipt({ status: 'broadcast', hash }, true), null)
})

test('malformed stored hashes and listing drafts cannot be resumed', () => {
  for (const record of [
    { status: 'broadcast', hash: '0xdead', listing },
    { status: 'ready', listing: { ...listing, tokenId: '0' } },
    { status: 'ready', listing: { ...listing, revealMinutes: '1e2' } },
    { status: 'ready', listing: { ...listing, biddingMinutes: '10081' } },
  ]) {
    assert.equal(parseTransactionRecord(JSON.stringify(record)), null)
  }
})

test('window input allows only whole minutes in the supported range', () => {
  assert.equal(parseWindow('1'), 60n)
  assert.equal(parseWindow('10080'), 604_800n)
  for (const value of ['0', '1e2', '1.5', '10081']) {
    assert.throws(() => parseWindow(value), /whole number/)
  }
})
