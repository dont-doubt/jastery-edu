// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

contract JasteryAuction is ReentrancyGuard {
    struct Auction {
        address seller;
        uint256 tokenId;
        uint256 biddingEndsAt;
        uint256 revealEndsAt;
        address winner;
        uint256 winningBid;
        uint256 commitmentCount;
        uint256 revealCount;
        uint256 winningCommitOrder;
        uint256 proceeds;
        bool finalized;
        bool nftClaimed;
    }

    struct Bid {
        bytes32 commitment;
        uint256 commitOrder;
        uint256 amount;
    }

    error InvalidConfiguration();
    error UnknownAuction();
    error WrongPhase();
    error AlreadyFinalized();
    error NotTokenOwner();
    error SellerCannotBid();
    error InvalidCommitment();
    error BidAlreadyCommitted();
    error NoCommitment();
    error BidAlreadyRevealed();
    error BidBelowBond();
    error IncorrectPayment();
    error NotNftRecipient();
    error InvalidRecipient();
    error NftAlreadyClaimed();
    error NothingToWithdraw();
    error EthTransferFailed();

    event AuctionCreated(uint256 indexed auctionId, address indexed seller, uint256 indexed tokenId);
    event BidCommitted(uint256 indexed auctionId, address indexed bidder, uint256 commitOrder);
    event BidRevealed(uint256 indexed auctionId, address indexed bidder, uint256 amount);
    event AuctionFinalized(uint256 indexed auctionId, address indexed winner, uint256 winningBid);
    event NftClaimed(uint256 indexed auctionId, address indexed recipient);
    event EthWithdrawn(uint256 indexed auctionId, address indexed account, uint256 amount);

    IERC721 public immutable collection;
    uint256 public immutable bondAmount;
    uint256 public auctionCount;

    mapping(uint256 auctionId => Auction) private auctions;
    mapping(uint256 auctionId => mapping(address bidder => Bid)) private bids;
    mapping(uint256 auctionId => mapping(address account => bool)) private withdrawn;

    constructor(IERC721 collection_, uint256 bondAmount_) {
        if (address(collection_).code.length == 0 || bondAmount_ == 0) revert InvalidConfiguration();
        collection = collection_;
        bondAmount = bondAmount_;
    }

    function createAuction(uint256 tokenId, uint256 biddingDuration, uint256 revealDuration)
        external
        nonReentrant
        returns (uint256 auctionId)
    {
        if (biddingDuration == 0 || revealDuration == 0) revert InvalidConfiguration();
        if (collection.ownerOf(tokenId) != msg.sender) revert NotTokenOwner();

        auctionId = ++auctionCount;
        Auction storage auction = auctions[auctionId];
        auction.seller = msg.sender;
        auction.tokenId = tokenId;
        auction.biddingEndsAt = block.timestamp + biddingDuration;
        auction.revealEndsAt = auction.biddingEndsAt + revealDuration;

        emit AuctionCreated(auctionId, msg.sender, tokenId);
        collection.transferFrom(msg.sender, address(this), tokenId);
    }

    function commitBid(uint256 auctionId, bytes32 commitment) external payable {
        Auction storage auction = auctionAt(auctionId);
        if (block.timestamp >= auction.biddingEndsAt) revert WrongPhase();
        if (msg.sender == auction.seller) revert SellerCannotBid();
        if (msg.value != bondAmount) revert IncorrectPayment();
        if (commitment == bytes32(0)) revert InvalidCommitment();
        if (bids[auctionId][msg.sender].commitOrder != 0) revert BidAlreadyCommitted();

        uint256 commitOrder = ++auction.commitmentCount;
        bids[auctionId][msg.sender] = Bid(commitment, commitOrder, 0);
        emit BidCommitted(auctionId, msg.sender, commitOrder);
    }

    function revealBid(uint256 auctionId, uint256 amount, bytes32 salt) external payable {
        Auction storage auction = auctionAt(auctionId);
        if (block.timestamp < auction.biddingEndsAt || block.timestamp >= auction.revealEndsAt) {
            revert WrongPhase();
        }

        Bid storage bid = bids[auctionId][msg.sender];
        if (bid.commitOrder == 0) revert NoCommitment();
        if (bid.amount != 0) revert BidAlreadyRevealed();
        if (amount < bondAmount) revert BidBelowBond();
        if (msg.value != amount - bondAmount) revert IncorrectPayment();
        if (computeCommitment(auctionId, msg.sender, amount, salt) != bid.commitment) {
            revert InvalidCommitment();
        }

        bid.amount = amount;
        ++auction.revealCount;

        if (
            amount > auction.winningBid
                || (amount == auction.winningBid && bid.commitOrder < auction.winningCommitOrder)
        ) {
            auction.winner = msg.sender;
            auction.winningBid = amount;
            auction.winningCommitOrder = bid.commitOrder;
        }

        emit BidRevealed(auctionId, msg.sender, amount);
    }

    function finalize(uint256 auctionId) external {
        Auction storage auction = auctionAt(auctionId);
        if (auction.finalized) revert AlreadyFinalized();
        finalizeIfNeeded(auctionId, auction);
    }

    function sellerProceeds(Auction storage auction) private view returns (uint256) {
        uint256 forfeitedBonds = (auction.commitmentCount - auction.revealCount) * bondAmount;
        return auction.winningBid + forfeitedBonds;
    }

    function finalizeIfNeeded(uint256 auctionId, Auction storage auction) private {
        if (auction.finalized) return;
        if (block.timestamp < auction.revealEndsAt) revert WrongPhase();

        auction.finalized = true;
        auction.proceeds = sellerProceeds(auction);
        emit AuctionFinalized(auctionId, auction.winner, auction.winningBid);
    }

    function claimNft(uint256 auctionId, address recipient) external nonReentrant {
        Auction storage auction = auctionAt(auctionId);
        finalizeIfNeeded(auctionId, auction);
        address beneficiary = auction.winner == address(0) ? auction.seller : auction.winner;
        if (msg.sender != beneficiary) revert NotNftRecipient();
        if (auction.nftClaimed) revert NftAlreadyClaimed();
        if (recipient == address(0) || recipient == address(this)) revert InvalidRecipient();

        auction.nftClaimed = true;
        emit NftClaimed(auctionId, recipient);
        collection.safeTransferFrom(address(this), recipient, auction.tokenId);
    }

    function withdraw(uint256 auctionId) external nonReentrant {
        uint256 amount = claimableEth(auctionId, msg.sender);
        if (amount == 0) revert NothingToWithdraw();

        finalizeIfNeeded(auctionId, auctionAt(auctionId));
        withdrawn[auctionId][msg.sender] = true;
        emit EthWithdrawn(auctionId, msg.sender, amount);
        (bool success,) = payable(msg.sender).call{value: amount}("");
        if (!success) revert EthTransferFailed();
    }

    function claimableEth(uint256 auctionId, address account) public view returns (uint256) {
        Auction storage auction = auctionAt(auctionId);
        if (
            block.timestamp < auction.revealEndsAt || withdrawn[auctionId][account]
                || account == auction.winner
        ) return 0;
        if (account == auction.seller) return auction.finalized ? auction.proceeds : sellerProceeds(auction);
        return bids[auctionId][account].amount;
    }

    function getAuction(uint256 auctionId) external view returns (Auction memory) {
        return auctionAt(auctionId);
    }

    function getBid(uint256 auctionId, address bidder) external view returns (Bid memory) {
        auctionAt(auctionId);
        return bids[auctionId][bidder];
    }

    function computeCommitment(uint256 auctionId, address bidder, uint256 amount, bytes32 salt)
        public
        view
        returns (bytes32)
    {
        return keccak256(abi.encode(block.chainid, address(this), auctionId, bidder, amount, salt));
    }

    function auctionAt(uint256 auctionId) private view returns (Auction storage auction) {
        auction = auctions[auctionId];
        if (auction.seller == address(0)) revert UnknownAuction();
    }
}
