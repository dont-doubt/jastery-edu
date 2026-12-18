import { spawnSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { parseEnv } from 'node:util'
import { fileURLToPath } from 'node:url'
import {
  createPublicClient,
  createTestClient,
  createWalletClient,
  isAddress,
  parseEther,
} from 'viem'
import { foundry } from 'viem/chains'
import { localAnvil } from './demo/anvil.mjs'
import { createDemoFixtures, demoBidSalt } from './demo/fixtures.mjs'

const contractsPath = fileURLToPath(new URL('../contracts/', import.meta.url))
const envFile = new URL('../.env.local', import.meta.url)
const deploymentFile = new URL(
  '../contracts/broadcast/DeployLocal.s.sol/31337/run-latest.json',
  import.meta.url,
)
const auctionArtifact = new URL(
  '../contracts/out/JasteryAuction.sol/JasteryAuction.json',
  import.meta.url,
)

async function setup() {
  const { rpc, transport } = localAnvil(process.argv[2] ?? 'http://127.0.0.1:8545')
  const publicClient = createPublicClient({ chain: foundry, transport, pollingInterval: 300 })
  const wallet = createWalletClient({ chain: foundry, transport })
  const testClient = createTestClient({ chain: foundry, transport, mode: 'anvil' })

  const chainId = await publicClient.getChainId().catch(() => {
    throw new Error(`Start Anvil at ${rpc.href} before deploying.`)
  })
  if (chainId !== foundry.id) {
    throw new Error('Expected Anvil on chain 31337.')
  }
  const previous = parseEnv(await readLocalEnv()).NEXT_PUBLIC_AUCTION_ADDRESS
  if (previous && isAddress(previous) && (await publicClient.getCode({ address: previous }))) {
    throw new Error(
      'Jastery is already deployed here. To reset the demo, start a fresh Anvil instance.',
    )
  }
  const accounts = await wallet.getAddresses()
  if (accounts.length < 4) throw new Error('Start Anvil with at least four unlocked demo accounts.')

  const { listings, auctions } = createDemoFixtures()
  const deploy = spawnSync(
    process.env.JASTERY_FORGE ?? 'forge',
    ['script', 'script/DeployLocal.s.sol:DeployLocal', '--rpc-url', rpc.href, '--broadcast'],
    {
      cwd: contractsPath,
      stdio: 'inherit',
      env: { ...process.env, JASTERY_DEMO_CATALOG: JSON.stringify(listings) },
    },
  )
  if (deploy.error) throw deploy.error
  if (deploy.status !== 0) throw new Error('The deployment did not complete.')

  const { transactions } = JSON.parse(await readFile(deploymentFile, 'utf8'))
  const auction = transactions.find(
    ({ contractName, transactionType }) =>
      contractName === 'JasteryAuction' && transactionType === 'CREATE',
  )
  if (!auction?.contractAddress) throw new Error('Could not find the deployed auction contract.')

  const { abi } = JSON.parse(await readFile(auctionArtifact, 'utf8'))
  const contract = { address: auction.contractAddress, abi }
  const count = await publicClient.readContract({ ...contract, functionName: 'auctionCount' })
  if (count !== auctions.at(-1).id)
    throw new Error('Deployed auction IDs do not match the demo catalog.')
  await seedAuctionPhases(contract, publicClient, wallet, testClient, accounts, auctions)

  await updateEnv({
    NEXT_PUBLIC_RPC_URL: rpc.href,
    NEXT_PUBLIC_AUCTION_ADDRESS: auction.contractAddress,
  })
  console.log(`Configured Jastery at ${auction.contractAddress} with ${count} auctions.`)
}

async function seedAuctionPhases(contract, publicClient, wallet, testClient, accounts, auctions) {
  const [seller] = accounts
  const stagedAuctions = auctions.filter(({ phase }) => phase !== 'open' && phase !== 'long')
  const [bond, stagedTimings] = await Promise.all([
    publicClient.readContract({ ...contract, functionName: 'bondAmount' }),
    Promise.all(
      stagedAuctions.map(async ({ id, phase }) => ({
        id,
        phase,
        ...(await publicClient.readContract({
          ...contract,
          functionName: 'getAuction',
          args: [id],
        })),
      })),
    ),
  ])

  async function sendWave(functionName, transactions) {
    const transactionsByAccount = new Map()
    for (const transaction of transactions) {
      const { account } = transaction
      if (!transactionsByAccount.has(account)) transactionsByAccount.set(account, [])
      transactionsByAccount.get(account).push(transaction)
    }

    const submitted = await Promise.all(
      [...transactionsByAccount.values()].map(async (pending) => {
        const hashes = []
        for (const transaction of pending) {
          hashes.push(await wallet.writeContract({ ...contract, functionName, ...transaction }))
        }
        return hashes
      }),
    )
    const receipts = await Promise.all(
      submitted
        .flat()
        .map((hash) => publicClient.waitForTransactionReceipt({ hash, timeout: 30_000 })),
    )
    if (receipts.some((receipt) => receipt.status !== 'success')) {
      throw new Error(`Could not seed ${functionName}.`)
    }
  }

  async function advanceTo(timestamp) {
    const block = await publicClient.getBlock()
    if (block.timestamp >= timestamp) return
    await testClient.setNextBlockTimestamp({ timestamp })
    await testClient.mine({ blocks: 1 })
  }

  const bids = await Promise.all(
    auctions.flatMap(({ id, bids }) =>
      bids.map(async ([accountIndex, amountEth, reveal]) => {
        const account = accounts[accountIndex]
        const amount = parseEther(amountEth)
        const salt = demoBidSalt(id, account)
        const commitment = await publicClient.readContract({
          ...contract,
          functionName: 'computeCommitment',
          args: [id, account, amount, salt],
        })
        return { id, account, amount, salt, commitment, reveal }
      }),
    ),
  )

  await sendWave(
    'commitBid',
    bids.map(({ account, id, commitment }) => ({
      account,
      args: [id, commitment],
      value: bond,
    })),
  )

  await advanceTo(lastDeadline(stagedTimings, 'biddingEndsAt'))
  await sendWave(
    'revealBid',
    bids
      .filter((bid) => bid.reveal)
      .map(({ account, id, amount, salt }) => ({
        account,
        args: [id, amount, salt],
        value: amount - bond,
      })),
  )

  const ended = stagedTimings.filter(({ phase }) => phase !== 'revealing')
  await advanceTo(lastDeadline(ended, 'revealEndsAt'))
  await sendWave(
    'finalize',
    ended
      .filter(({ phase }) => phase !== 'ready')
      .map(({ id }) => ({
        account: seller,
        args: [id],
      })),
  )
}

function lastDeadline(auctions, field) {
  return auctions.reduce(
    (latest, auction) => (auction[field] > latest ? auction[field] : latest),
    0n,
  )
}

async function readLocalEnv() {
  return readFile(envFile, 'utf8').catch((error) => {
    if (error.code === 'ENOENT') return ''
    throw error
  })
}

async function updateEnv(values) {
  let contents = await readLocalEnv()
  const newline = contents.includes('\r\n') ? '\r\n' : '\n'

  for (const [name, value] of Object.entries(values)) {
    const setting = new RegExp(`^[ \\t]*(?:export[ \\t]+)?${name}[ \\t]*=[^\\r\\n]*`, 'gm')
    const entry = `${name}=${value}`
    if (setting.test(contents)) {
      contents = contents.replace(setting, entry)
    } else {
      const separator = contents && !contents.endsWith('\n') ? newline : ''
      contents += `${separator}${entry}${newline}`
    }
  }

  await writeFile(envFile, contents)
}

setup().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
