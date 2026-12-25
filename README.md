# Jastery

A sealed-bid NFT auction built with Next.js, viem and Solidity. Everyone pays the same 0.05 ETH bond. Bidders reveal their amounts later and pay the difference.

Once the reveal window closes, the winner can claim the NFT and the seller and losing bidders can withdraw ETH in any order. If nobody reveals a bid, the seller can reclaim the NFT. The first claim or withdrawal finalizes the auction. Anyone can still call `finalize` separately.

## Run locally

Install Node.js 24+, pnpm 12 and [Foundry](https://getfoundry.sh/introduction/installation/). From the project root, run these commands once.

```sh
pnpm install --frozen-lockfile
cd contracts
forge soldeer install
cd ..
```

Start a fresh local chain in one terminal.

```sh
anvil --block-time 1
```

In another terminal, deploy the contracts and open [Jastery](http://127.0.0.1:43137).

```sh
pnpm setup:local
pnpm dev
```

Setup writes the contract address to `.env.local` and creates demo lots. For transactions, connect a browser wallet to `http://127.0.0.1:8545` (chain ID 31337, ETH). Use Anvil accounts only with this local network.

Run `pnpm test` for the client and demo scripts, and `pnpm test:contracts` for Solidity. `pnpm test:coverage` runs the contract tests with coverage and fails if total line coverage falls below 75%.

Build with `pnpm build` and `cd contracts && forge build`.
