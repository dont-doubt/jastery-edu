import assert from 'node:assert/strict'
import test from 'node:test'
import { isTransactionMissing } from '../src/utils/auctions/transactionLookup.ts'

const hash = `0x${'a'.repeat(64)}`

function lookup({ chainId = 31337, transaction = null, receipt = null } = {}) {
  const client = {
    chain: { id: 31337 },
    getChainId: async () => chainId,
    async request({ method, params }) {
      assert.deepEqual(params, [hash])
      if (method === 'eth_getTransactionByHash') return transaction
      if (method === 'eth_getTransactionReceipt') return receipt
      throw new Error('Unexpected RPC method')
    },
  }
  return isTransactionMissing(client, hash)
}

test('a missing transaction and receipt on the configured network allow local dismissal', async () => {
  assert.equal(await lookup(), true)
})

test('pending transactions and mined receipts keep tracking active', async () => {
  assert.equal(await lookup({ transaction: { hash, blockNumber: null } }), false)
  assert.equal(await lookup({ receipt: { transactionHash: hash } }), false)
})

test('a different network or an unavailable RPC cannot establish absence', async () => {
  assert.equal(await lookup({ chainId: 1 }), false)
  assert.equal(await lookup({ transaction: Promise.reject(new Error('Offline')) }), false)
  assert.equal(await lookup({ receipt: Promise.reject(new Error('Timeout')) }), false)
})
