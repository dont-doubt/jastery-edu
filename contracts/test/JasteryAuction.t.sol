// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {DemoCollection} from "../src/DemoCollection.sol";
import {JasteryAuction} from "../src/JasteryAuction.sol";

contract JasteryAuctionTest is Test {
    uint256 private constant BID_DURATION = 1 days;
    uint256 private constant REVEAL_DURATION = 1 days;

    DemoCollection private collection;
    JasteryAuction private auction;
    address private seller;
    uint256 private tokenId;
    uint256 private auctionId;

    function setUp() public {
        seller = makeAddr("seller");

        collection = new DemoCollection();
        auction = new JasteryAuction(collection);
        (tokenId, auctionId) = _createAuction();
    }

    function test_ListToken() public {
        assertEq(collection.ownerOf(tokenId), address(auction));
        JasteryAuction.Auction memory lot = auction.getAuction(auctionId);
        assertEq(lot.seller, seller);
        assertEq(lot.biddingEndsAt, block.timestamp + BID_DURATION);
    }

    function _createAuction() private returns (uint256 listedTokenId, uint256 newAuctionId) {
        listedTokenId = collection.mint(seller, "ipfs://evening-city");
        vm.startPrank(seller);
        collection.approve(address(auction), listedTokenId);
        newAuctionId = auction.createAuction(listedTokenId, BID_DURATION, REVEAL_DURATION);
        vm.stopPrank();
    }
}
