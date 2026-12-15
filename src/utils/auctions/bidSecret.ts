import {
  bytesToHex,
  encodeAbiParameters,
  isHex,
  keccak256,
  parseAbiParameters,
  type Address,
  type Hex,
} from 'viem'
import { auctionAddress, auctionChain } from './contracts'

type BidSecret = {
  amount: string
  salt: Hex
}

export function parseBidSecret(value: string) {
  const data: unknown = JSON.parse(value)
  if (!data || typeof data !== 'object' || !('amount' in data) || !('salt' in data)) {
    throw new Error('This file is not a Jastery bid backup.')
  }
  const { amount, salt } = data
  if (
    typeof amount !== 'string' ||
    !/^[1-9]\d{0,77}$/.test(amount) ||
    BigInt(amount) >= 1n << 256n ||
    typeof salt !== 'string' ||
    !isHex(salt, { strict: true }) ||
    salt.length !== 66
  ) {
    throw new Error('This file is not a valid bid backup.')
  }
  return { amount, salt } satisfies BidSecret
}

function storageKey(id: bigint, account: Address, commitment: Hex) {
  return `jastery:bid:v1:${auctionChain.id}:${auctionAddress}:${id}:${account.toLowerCase()}:${commitment}`
}

export function buildBidSecret(amount: bigint) {
  const salt = bytesToHex(crypto.getRandomValues(new Uint8Array(32)))
  return { amount: amount.toString(), salt } satisfies BidSecret
}

export function loadBidSecret(id: bigint, account: Address, commitment: Hex) {
  try {
    const stored = localStorage.getItem(storageKey(id, account, commitment))
    return stored ? parseBidSecret(stored) : null
  } catch {
    return null
  }
}

export function saveBidSecret(id: bigint, account: Address, commitment: Hex, secret: BidSecret) {
  try {
    localStorage.setItem(storageKey(id, account, commitment), JSON.stringify(secret))
  } catch {
    throw new Error('This browser could not save the reveal key. Check your storage permissions.')
  }
}

export function hashBidSecret(id: bigint, account: Address, secret: BidSecret) {
  if (!auctionAddress) throw new Error('The auction contract has not been configured.')

  return keccak256(
    encodeAbiParameters(
      parseAbiParameters('uint256, address, uint256, address, uint256, bytes32'),
      [BigInt(auctionChain.id), auctionAddress, id, account, BigInt(secret.amount), secret.salt],
    ),
  )
}

export type { BidSecret }
