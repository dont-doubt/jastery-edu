import { http } from 'viem'

export function localAnvil(url) {
  const rpc = new URL(url)
  if (
    rpc.protocol !== 'http:' ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(rpc.hostname) ||
    rpc.username ||
    rpc.password ||
    rpc.pathname !== '/' ||
    rpc.search ||
    rpc.hash
  ) {
    throw new Error('Use a local Anvil URL such as http://127.0.0.1:8545.')
  }
  const transport = http(rpc.href, {
    retryCount: 0,
    timeout: 5_000,
    fetchOptions: { redirect: 'error' },
  })
  return { rpc, transport }
}
