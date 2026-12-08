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
    }

    error InvalidConfiguration();
    error UnknownAuction();
    error NotTokenOwner();

    event AuctionCreated(uint256 indexed auctionId, address indexed seller, uint256 indexed tokenId);

    IERC721 public immutable collection;
    uint256 public auctionCount;
    mapping(uint256 => Auction) private auctions;

    constructor(IERC721 collection_) {
        collection = collection_;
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

    function getAuction(uint256 auctionId) external view returns (Auction memory) {
        return auctionAt(auctionId);
    }

    function auctionAt(uint256 auctionId) private view returns (Auction storage auction) {
        auction = auctions[auctionId];
        if (auction.seller == address(0)) revert UnknownAuction();
    }
}
