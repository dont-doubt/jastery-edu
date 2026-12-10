// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Test} from "forge-std/Test.sol";
import {DemoCollection} from "../src/DemoCollection.sol";
import {JasteryAuction} from "../src/JasteryAuction.sol";

contract JasteryAuctionTest is Test {
    uint256 private constant BOND = 0.05 ether;
    uint256 private constant BID_DURATION = 1 days;
    uint256 private constant REVEAL_DURATION = 1 days;
    bytes32 private constant ALICE_SALT = keccak256("alice's salt");
    bytes32 private constant BOB_SALT = keccak256("bob's salt");

    DemoCollection private collection;
    JasteryAuction private auction;
    address private seller;
    address private alice;
    address private bob;
    address private observer;
    uint256 private tokenId;
    uint256 private auctionId;

    function setUp() public {
        seller = makeAddr("seller");
        alice = makeAddr("alice");
        bob = makeAddr("bob");
        observer = makeAddr("observer");
        vm.deal(alice, 10 ether);
        vm.deal(bob, 10 ether);

        collection = new DemoCollection();
        auction = new JasteryAuction(collection, BOND);
        (tokenId, auctionId) = _createAuction();
    }

    function test_ListToken() public {
        assertEq(collection.ownerOf(tokenId), address(auction));
        JasteryAuction.Auction memory lot = auction.getAuction(auctionId);
        assertEq(lot.seller, seller);
        assertEq(lot.biddingEndsAt, block.timestamp + BID_DURATION);
    }

    function test_RejectsDuplicateCommitAndInvalidCommitPayment() public {
        bytes32 commitment = auction.computeCommitment(auctionId, alice, 0.5 ether, ALICE_SALT);

        vm.prank(alice);
        vm.expectRevert(JasteryAuction.IncorrectPayment.selector);
        auction.commitBid{value: BOND - 1}(auctionId, commitment);
        vm.prank(alice);
        vm.expectRevert(JasteryAuction.IncorrectPayment.selector);
        auction.commitBid{value: BOND + 1}(auctionId, commitment);

        vm.prank(alice);
        auction.commitBid{value: BOND}(auctionId, commitment);
        vm.prank(alice);
        vm.expectRevert(JasteryAuction.BidAlreadyCommitted.selector);
        auction.commitBid{value: BOND}(auctionId, commitment);
        assertEq(auction.getAuction(auctionId).commitmentCount, 1);
    }

    function test_RejectsWrongRevealWithoutConsumingCommitment() public {
        uint256 amount = 0.5 ether;
        _commit(alice, amount, ALICE_SALT);
        vm.warp(auction.getAuction(auctionId).biddingEndsAt);

        vm.prank(alice);
        vm.expectRevert(JasteryAuction.InvalidCommitment.selector);
        auction.revealBid{value: amount - BOND}(auctionId, amount, BOB_SALT);
        vm.prank(alice);
        vm.expectRevert(JasteryAuction.IncorrectPayment.selector);
        auction.revealBid{value: amount - BOND + 1}(auctionId, amount, ALICE_SALT);

        _reveal(alice, amount, ALICE_SALT);
        vm.prank(alice);
        vm.expectRevert(JasteryAuction.BidAlreadyRevealed.selector);
        auction.revealBid{value: amount - BOND}(auctionId, amount, ALICE_SALT);
        assertEq(auction.getAuction(auctionId).revealCount, 1);
    }

    function test_RejectsBidSmallerThanBond() public {
        uint256 amount = BOND - 1;
        _commit(alice, amount, ALICE_SALT);
        vm.warp(auction.getAuction(auctionId).biddingEndsAt);

        vm.prank(alice);
        vm.expectRevert(JasteryAuction.BidBelowBond.selector);
        auction.revealBid(auctionId, amount, ALICE_SALT);
    }

    function test_BidEqualToBondNeedsNoAdditionalPayment() public {
        _commit(alice, BOND, ALICE_SALT);
        vm.warp(auction.getAuction(auctionId).biddingEndsAt);
        _reveal(alice, BOND, ALICE_SALT);

        assertEq(auction.getAuction(auctionId).winner, alice);
    }

    function test_OnlyOwnerCanListAndSellerCannotBid() public {
        uint256 unlistedToken = collection.mint(seller, "ipfs://unlisted");
        vm.prank(alice);
        vm.expectRevert(JasteryAuction.NotTokenOwner.selector);
        auction.createAuction(unlistedToken, BID_DURATION, REVEAL_DURATION);

        bytes32 commitment = auction.computeCommitment(auctionId, seller, 0.5 ether, ALICE_SALT);
        vm.deal(seller, BOND);
        vm.prank(seller);
        vm.expectRevert(JasteryAuction.SellerCannotBid.selector);
        auction.commitBid{value: BOND}(auctionId, commitment);
    }

    function _createAuction() private returns (uint256 listedTokenId, uint256 newAuctionId) {
        listedTokenId = collection.mint(seller, "ipfs://evening-city");
        vm.startPrank(seller);
        collection.approve(address(auction), listedTokenId);
        newAuctionId = auction.createAuction(listedTokenId, BID_DURATION, REVEAL_DURATION);
        vm.stopPrank();
    }

    function _commit(address bidder, uint256 amount, bytes32 salt) private {
        bytes32 commitment = auction.computeCommitment(auctionId, bidder, amount, salt);
        vm.prank(bidder);
        auction.commitBid{value: BOND}(auctionId, commitment);
    }

    function _reveal(address bidder, uint256 amount, bytes32 salt) private {
        vm.prank(bidder);
        auction.revealBid{value: amount - BOND}(auctionId, amount, salt);
    }
}
