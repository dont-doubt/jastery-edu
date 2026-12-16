import { isHex, type Hash } from 'viem'

export type ListingDraft = {
  tokenId: string
  biddingMinutes: string
  revealMinutes: string
}

export type TransactionRecord =
  | { status: 'broadcast'; hash: Hash; listing?: ListingDraft }
  | { status: 'ready'; listing: ListingDraft }

export function parseWindow(value: string) {
  if (!/^\d{1,5}$/.test(value) || Number(value) < 1 || Number(value) > 10_080) {
    throw new Error('Enter a whole number from 1 to 10,080 minutes for each window.')
  }
  return BigInt(value) * 60n
}

function isListingDraft(value: unknown): value is ListingDraft {
  if (!value || typeof value !== 'object') return false
  const { tokenId, biddingMinutes, revealMinutes } = value as Partial<ListingDraft>
  if (
    typeof tokenId !== 'string' ||
    !/^[1-9]\d{0,77}$/.test(tokenId) ||
    BigInt(tokenId) >= 1n << 256n ||
    typeof biddingMinutes !== 'string' ||
    typeof revealMinutes !== 'string'
  ) {
    return false
  }
  try {
    parseWindow(biddingMinutes)
    parseWindow(revealMinutes)
    return true
  } catch {
    return false
  }
}

export function parseTransactionRecord(serialized: string | null): TransactionRecord | null {
  if (!serialized) return null
  try {
    const record = JSON.parse(serialized) as Partial<TransactionRecord> & { hash?: unknown }
    if (record.status === 'ready' && isListingDraft(record.listing)) {
      return { status: 'ready', listing: record.listing }
    }
    if (
      record.status === 'broadcast' &&
      isHex(record.hash, { strict: true }) &&
      record.hash.length === 66
    ) {
      if (record.listing !== undefined && !isListingDraft(record.listing)) return null
      return { status: 'broadcast', hash: record.hash, listing: record.listing }
    }
  } catch {
    return null
  }
  return null
}

export function listingAfterReceipt(
  record: Extract<TransactionRecord, { status: 'broadcast' }>,
  confirmed: boolean,
): TransactionRecord | null {
  return confirmed && record.listing ? { status: 'ready', listing: record.listing } : null
}
