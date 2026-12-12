# Jastery

Sealed-bid auctions for ERC-721 tokens.

Run `forge soldeer install` in `contracts/` before building with `forge build`.

Start Anvil with `anvil --block-time 1`, then run this from `contracts/`:

```sh
forge script script/DeployLocal.s.sol --rpc-url http://127.0.0.1:8545 --broadcast
```
