import { mkdtemp, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseEnv } from 'node:util'
import { createPublicClient, getAddress, parseEther } from 'viem'
import { foundry } from 'viem/chains'
import { localAnvil } from './anvil.mjs'
import { createDemoFixtures, demoBidSalt } from './fixtures.mjs'

async function exportBid() {
  const lotId = process.argv[2] ?? '2'
  if (process.argv.length > 3 || !/^[1-9]\d*$/.test(lotId)) {
    throw new Error('Usage: pnpm demo:backup [positive lot ID]')
  }
  const id = BigInt(lotId)
  const lot = createDemoFixtures().auctions.find((auction) => auction.id === id)
  const fixture = lot?.bids.find(([, , revealed]) => !revealed)
  if (!fixture) throw new Error(`No sealed demo bid for lot ${id}.`)
  const [accountIndex, amountEth] = fixture
  const env = parseEnv(await readFile(new URL('../../.env.local', import.meta.url), 'utf8'))
  const { transport } = localAnvil(env.NEXT_PUBLIC_RPC_URL)
  const client = createPublicClient({ chain: foundry, transport })
  if ((await client.getChainId()) !== foundry.id) throw new Error('Expected Anvil on chain 31337.')
  const accounts = await client.request({ method: 'eth_accounts' })
  if (!accounts[accountIndex]) throw new Error(`Anvil account ${accountIndex} is missing.`)
  const account = getAddress(accounts[accountIndex])
  const address = getAddress(env.NEXT_PUBLIC_AUCTION_ADDRESS)
  const artifact = new URL(
    '../../contracts/out/JasteryAuction.sol/JasteryAuction.json',
    import.meta.url,
  )
  const { abi } = JSON.parse(await readFile(artifact, 'utf8'))
  const amount = parseEther(amountEth)
  const salt = demoBidSalt(id, account)
  const block = await client.getBlock()
  const contract = { address, abi, blockNumber: block.number }
  const [auction, bid, commitment, bond] = await Promise.all([
    client.readContract({ ...contract, functionName: 'getAuction', args: [id] }),
    client.readContract({ ...contract, functionName: 'getBid', args: [id, account] }),
    client.readContract({
      ...contract,
      functionName: 'computeCommitment',
      args: [id, account, amount, salt],
    }),
    client.readContract({ ...contract, functionName: 'bondAmount' }),
  ])
  if (
    auction.finalized ||
    block.timestamp < auction.biddingEndsAt ||
    block.timestamp >= auction.revealEndsAt
  ) {
    throw new Error(`Lot ${id} is outside the reveal phase.`)
  }
  if (bid.amount !== 0n)
    throw new Error(`Account ${accountIndex} has already revealed its bid on lot ${id}.`)
  if (bid.commitOrder === 0n || bid.commitment !== commitment || amount < bond) {
    throw new Error(`The demo bid does not match account ${account} at ${address}.`)
  }

  const directory = await mkdtemp(join(tmpdir(), 'jastery-'))
  const file = join(directory, `jastery-bid-${id}.json`)
  await writeFile(file, JSON.stringify({ amount: amount.toString(), salt }, null, 2), {
    mode: 0o600,
  })
  console.log(`Lot ${id}, ${amountEth} ETH, Anvil account ${accountIndex} (${account})`)
  console.log(`Auction contract: ${address}`)
  console.log(file)
}

exportBid().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
