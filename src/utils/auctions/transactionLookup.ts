import type { Hash, PublicClient } from 'viem'

export async function isTransactionMissing(
  client: Pick<PublicClient, 'chain' | 'getChainId' | 'request'>,
  hash: Hash,
) {
  try {
    const [chainId, transaction, receipt] = await Promise.all([
      client.getChainId(),
      client.request({ method: 'eth_getTransactionByHash', params: [hash] }),
      client.request({ method: 'eth_getTransactionReceipt', params: [hash] }),
    ])
    return chainId === client.chain?.id && transaction === null && receipt === null
  } catch {
    return false
  }
}
