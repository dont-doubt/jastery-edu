import assert from 'node:assert/strict'
import test from 'node:test'
import { localAnvil } from '../script/demo/anvil.mjs'
import { createDemoFixtures } from '../script/demo/fixtures.mjs'

test('setup and backup accept a local Anvil port without a path', () => {
  assert.equal(localAnvil('http://localhost:9545').rpc.port, '9545')
  assert.throws(() => localAnvil('http://localhost:9545/other'))
  assert.throws(() => localAnvil('http://example.com:8545'))
})

test('account 3 can reveal on lot 2 and has the highest revealed bid on lot 11', () => {
  const { auctions } = createDemoFixtures()
  const nile = auctions.find((lot) => lot.id === 2n)
  const lorenzaccio = auctions.find((lot) => lot.id === 11n)

  assert.equal(nile.phase, 'revealing')
  assert.ok(
    nile.bids.some(
      ([account, amount, revealed]) => account === 3 && amount === '0.51' && !revealed,
    ),
  )
  assert.equal(lorenzaccio.phase, 'ready')
  assert.deepEqual(lorenzaccio.bids, [
    [3, '0.95', true],
    [1, '0.73', true],
  ])
})
