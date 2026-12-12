import { spawnSync } from 'node:child_process'
import { readFile, writeFile } from 'node:fs/promises'
import { parseEnv } from 'node:util'
import { fileURLToPath } from 'node:url'
import { createPublicClient, isAddress } from 'viem'
import { foundry } from 'viem/chains'
import { localAnvil } from './demo/anvil.mjs'

const contractsPath = fileURLToPath(new URL('../contracts/', import.meta.url))
const envFile = new URL('../.env.local', import.meta.url)
const deploymentFile = new URL(
  '../contracts/broadcast/DeployLocal.s.sol/31337/run-latest.json',
  import.meta.url,
)

async function setup() {
  const { rpc, transport } = localAnvil(process.argv[2] ?? 'http://127.0.0.1:8545')
  const publicClient = createPublicClient({ chain: foundry, transport, pollingInterval: 300 })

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
  const deploy = spawnSync(
    process.env.JASTERY_FORGE ?? 'forge',
    ['script', 'script/DeployLocal.s.sol:DeployLocal', '--rpc-url', rpc.href, '--broadcast'],
    {
      cwd: contractsPath,
      stdio: 'inherit',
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

  await updateEnv({
    NEXT_PUBLIC_RPC_URL: rpc.href,
    NEXT_PUBLIC_AUCTION_ADDRESS: auction.contractAddress,
  })
  console.log(`Configured Jastery at ${auction.contractAddress}.`)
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
