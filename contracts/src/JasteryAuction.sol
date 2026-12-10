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
    }

    struct Bid {
        bytes32 commitment;
        uint256 commitOrder;
        uint256 amount;
    }

    error InvalidConfiguration();
    error UnknownAuction();
    error WrongPhase();
    error NotTokenOwner();
    error SellerCannotBid();
    error InvalidCommitment();
    error BidAlreadyCommitted();
    error NoCommitment();
    error BidAlreadyRevealed();
    error BidBelowBond();
    error IncorrectPayment();

    event AuctionCreated(uint256 indexed auctionId, address indexed seller, uint256 indexed tokenId);
    event BidCommitted(uint256 indexed auctionId, address indexed bidder, uint256 commitOrder);
    event BidRevealed(uint256 indexed auctionId, address indexed bidder, uint256 amount);

    IERC721 public immutable collection;
    uint256 public immutable bondAmount;
    uint256 public auctionCount;

    mapping(uint256 auctionId => Auction) private auctions;
    mapping(uint256 auctionId => mapping(address bidder => Bid)) private bids;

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

        if (amount > auction.winningBid) {
            auction.winner = msg.sender;
            auction.winningBid = amount;
        }

        emit BidRevealed(auctionId, msg.sender, amount);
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
