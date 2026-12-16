import { createPublicClient, defineChain, getAddress, http, isAddress, parseAbi } from 'viem'

const rpcUrl = process.env.NEXT_PUBLIC_RPC_URL ?? 'http://127.0.0.1:8545'
const configuredAddress = process.env.NEXT_PUBLIC_AUCTION_ADDRESS

export const auctionAddress =
  configuredAddress && isAddress(configuredAddress) ? getAddress(configuredAddress) : null

export const auctionChain = defineChain({
  id: 31337,
  name: 'Jastery Local',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: { default: { http: [rpcUrl] } },
})

export const publicClient = createPublicClient({
  chain: auctionChain,
  transport: http(undefined, { batch: { batchSize: 32 }, retryCount: 0, timeout: 5000 }),
})

export const auctionAbi = parseAbi([
  'struct Auction { address seller; uint256 tokenId; uint256 biddingEndsAt; uint256 revealEndsAt; address winner; uint256 winningBid; uint256 commitmentCount; uint256 revealCount; uint256 winningCommitOrder; uint256 proceeds; bool finalized; bool nftClaimed; }',
  'struct Bid { bytes32 commitment; uint256 commitOrder; uint256 amount; }',
  'function collection() view returns (address)',
  'function bondAmount() view returns (uint256)',
  'function auctionCount() view returns (uint256)',
  'function getAuction(uint256 auctionId) view returns (Auction)',
  'function getBid(uint256 auctionId, address bidder) view returns (Bid)',
  'function claimableEth(uint256 auctionId, address account) view returns (uint256)',
  'function computeCommitment(uint256 auctionId, address bidder, uint256 amount, bytes32 salt) view returns (bytes32)',
  'function createAuction(uint256 tokenId, uint256 biddingDuration, uint256 revealDuration) returns (uint256)',
  'function commitBid(uint256 auctionId, bytes32 commitment) payable',
  'function revealBid(uint256 auctionId, uint256 amount, bytes32 salt) payable',
  'function finalize(uint256 auctionId)',
  'function claimNft(uint256 auctionId, address recipient)',
  'function withdraw(uint256 auctionId)',
  'event AuctionCreated(uint256 indexed auctionId, address indexed seller, uint256 indexed tokenId)',
  'event BidCommitted(uint256 indexed auctionId, address indexed bidder, uint256 commitOrder)',
  'event BidRevealed(uint256 indexed auctionId, address indexed bidder, uint256 amount)',
  'event AuctionFinalized(uint256 indexed auctionId, address indexed winner, uint256 winningBid)',
  'event NftClaimed(uint256 indexed auctionId, address indexed recipient)',
  'event EthWithdrawn(uint256 indexed auctionId, address indexed account, uint256 amount)',
  'error InvalidConfiguration()',
  'error UnknownAuction()',
  'error WrongPhase()',
  'error AlreadyFinalized()',
  'error NotTokenOwner()',
  'error SellerCannotBid()',
  'error InvalidCommitment()',
  'error BidAlreadyCommitted()',
  'error NoCommitment()',
  'error BidAlreadyRevealed()',
  'error BidBelowBond()',
  'error IncorrectPayment()',
  'error NotNftRecipient()',
  'error InvalidRecipient()',
  'error NftAlreadyClaimed()',
  'error NothingToWithdraw()',
  'error EthTransferFailed()',
])

export const collectionAbi = parseAbi([
  'function totalMinted() view returns (uint256)',
  'function balanceOf(address owner) view returns (uint256)',
  'function ownerOf(uint256 tokenId) view returns (address)',
  'function tokenURI(uint256 tokenId) view returns (string)',
  'function getApproved(uint256 tokenId) view returns (address)',
  'function isApprovedForAll(address owner, address operator) view returns (bool)',
  'function approve(address to, uint256 tokenId)',
])

export function getAuctionContract() {
  if (!auctionAddress) {
    throw new Error('The auction contract has not been configured.')
  }

  return { address: auctionAddress, abi: auctionAbi } as const
}
