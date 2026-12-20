import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { auctionAbi, collectionAbi } from '../src/utils/auctions/contracts.ts'

function describeParameters(parameters = [], includeNames = false) {
  return parameters.map(({ name, type, indexed, components }) => ({
    type,
    indexed: indexed ?? false,
    ...(includeNames && { name }),
    ...(components && { components: describeParameters(components, true) }),
  }))
}

function describeEntry({ type, name, stateMutability, anonymous, inputs, outputs }) {
  return {
    type,
    name,
    stateMutability,
    anonymous: anonymous ?? false,
    inputs: describeParameters(inputs),
    outputs: describeParameters(outputs),
  }
}

for (const [contract, clientAbi] of [
  ['JasteryAuction', auctionAbi],
  ['DemoCollection', collectionAbi],
]) {
  const artifact = new URL(`../contracts/out/${contract}.sol/${contract}.json`, import.meta.url)
  const { abi } = JSON.parse(readFileSync(artifact, 'utf8'))

  for (const entry of clientAbi) {
    const built = abi.find(({ type, name }) => type === entry.type && name === entry.name)
    assert.ok(built, `${contract} is missing the client ABI entry ${entry.name}`)
    assert.deepEqual(
      describeEntry(entry),
      describeEntry(built),
      `${contract}.${entry.name} differs`,
    )
  }
  console.log(`${contract}: ${clientAbi.length} client ABI entries match`)
}
