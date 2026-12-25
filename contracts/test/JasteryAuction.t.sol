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

    function test_FullAuctionSettlesNftAndEther() public {
        uint256 aliceBalance = alice.balance;
        uint256 bobBalance = bob.balance;
        uint256 sellerBalance = seller.balance;
        assertEq(collection.ownerOf(tokenId), address(auction));

        _commit(alice, 0.7 ether, ALICE_SALT);
        _commit(bob, 0.3 ether, BOB_SALT);
        assertEq(address(auction).balance, 2 * BOND);
        assertEq(alice.balance, aliceBalance - BOND);
        assertEq(bob.balance, bobBalance - BOND);

        JasteryAuction.Auction memory committed = auction.getAuction(auctionId);
        assertEq(committed.commitmentCount, 2);
        assertEq(committed.revealCount, 0);
        assertEq(committed.winner, address(0));
        assertEq(committed.winningBid, 0);
        JasteryAuction.Bid memory aliceBid = auction.getBid(auctionId, alice);
        bytes32 expectedCommitment = keccak256(
            abi.encode(block.chainid, address(auction), auctionId, alice, uint256(0.7 ether), ALICE_SALT)
        );
        assertEq(aliceBid.amount, 0);
        assertEq(aliceBid.commitment, expectedCommitment);

        vm.warp(committed.biddingEndsAt);
        _reveal(alice, 0.7 ether, ALICE_SALT);
        _reveal(bob, 0.3 ether, BOB_SALT);
        assertEq(address(auction).balance, 1 ether);
        assertEq(auction.claimableEth(auctionId, bob), 0);
        assertEq(auction.claimableEth(auctionId, seller), 0);
        vm.prank(bob);
        vm.expectRevert(JasteryAuction.NothingToWithdraw.selector);
        auction.withdraw(auctionId);
        vm.prank(alice);
        vm.expectRevert(JasteryAuction.WrongPhase.selector);
        auction.claimNft(auctionId, alice);

        vm.warp(committed.revealEndsAt);
        vm.prank(observer);
        auction.finalize(auctionId);

        JasteryAuction.Auction memory finalized = auction.getAuction(auctionId);
        assertTrue(finalized.finalized);
        assertEq(finalized.revealCount, 2);
        assertEq(finalized.winner, alice);
        assertEq(finalized.winningBid, 0.7 ether);
        assertEq(finalized.proceeds, 0.7 ether);
        assertEq(auction.claimableEth(auctionId, seller), 0.7 ether);
        assertEq(auction.claimableEth(auctionId, bob), 0.3 ether);
        assertEq(auction.claimableEth(auctionId, alice), 0);

        vm.prank(alice);
        auction.claimNft(auctionId, alice);
        vm.prank(bob);
        auction.withdraw(auctionId);
        vm.prank(seller);
        auction.withdraw(auctionId);

        assertTrue(auction.getAuction(auctionId).nftClaimed);
        assertEq(collection.ownerOf(tokenId), alice);
        assertEq(alice.balance, aliceBalance - 0.7 ether);
        assertEq(bob.balance, bobBalance);
        assertEq(seller.balance, sellerBalance + 0.7 ether);
        assertEq(address(auction).balance, 0);
    }

    function test_FirstCommitWinsTieEvenWhenRevealedLast() public {
        _commit(alice, 0.5 ether, ALICE_SALT);
        _commit(bob, 0.5 ether, BOB_SALT);

        vm.warp(auction.getAuction(auctionId).biddingEndsAt);
        _reveal(bob, 0.5 ether, BOB_SALT);
        assertEq(auction.getAuction(auctionId).winner, bob);
        _reveal(alice, 0.5 ether, ALICE_SALT);
        _finalize();

        assertEq(auction.getAuction(auctionId).winner, alice);
        assertEq(auction.claimableEth(auctionId, bob), 0.5 ether);
    }

    function test_UnrevealedBidAddsOnlyItsBondToSellerProceeds() public {
        uint256 bobBalance = bob.balance;
        _commit(alice, 0.5 ether, ALICE_SALT);
        _commit(bob, 0.8 ether, BOB_SALT);

        vm.warp(auction.getAuction(auctionId).biddingEndsAt);
        _reveal(alice, 0.5 ether, ALICE_SALT);
        _finalize();

        assertEq(auction.getAuction(auctionId).winner, alice);
        assertEq(auction.claimableEth(auctionId, seller), 0.5 ether + BOND);
        assertEq(auction.claimableEth(auctionId, bob), 0);
        assertEq(bob.balance, bobBalance - BOND);
    }

    function test_SellerReclaimsNftWhenNobodyReveals() public {
        _commit(alice, 0.7 ether, ALICE_SALT);
        vm.warp(auction.getAuction(auctionId).revealEndsAt);

        assertEq(auction.getAuction(auctionId).winner, address(0));
        assertEq(auction.claimableEth(auctionId, seller), BOND);
        assertEq(auction.claimableEth(auctionId, alice), 0);
        vm.prank(seller);
        auction.claimNft(auctionId, seller);
        assertEq(collection.ownerOf(tokenId), seller);
    }

    function test_WinnerCanClaimAtRevealDeadline() public {
        _commit(alice, 0.7 ether, ALICE_SALT);
        vm.warp(auction.getAuction(auctionId).biddingEndsAt);
        _reveal(alice, 0.7 ether, ALICE_SALT);
        vm.warp(auction.getAuction(auctionId).revealEndsAt);

        assertFalse(auction.getAuction(auctionId).finalized);
        assertEq(auction.claimableEth(auctionId, seller), 0.7 ether);
        vm.prank(alice);
        auction.claimNft(auctionId, alice);
        assertTrue(auction.getAuction(auctionId).finalized);
        assertEq(collection.ownerOf(tokenId), alice);

        vm.prank(seller);
        auction.withdraw(auctionId);
        assertEq(seller.balance, 0.7 ether);
    }

    function test_SellerCanWithdrawBeforeWinnerClaims() public {
        _commit(alice, 0.7 ether, ALICE_SALT);
        _commit(bob, 0.3 ether, BOB_SALT);
        vm.warp(auction.getAuction(auctionId).biddingEndsAt);
        _reveal(alice, 0.7 ether, ALICE_SALT);
        vm.warp(auction.getAuction(auctionId).revealEndsAt);

        assertEq(auction.claimableEth(auctionId, seller), 0.7 ether + BOND);
        vm.prank(seller);
        auction.withdraw(auctionId);
        assertEq(seller.balance, 0.7 ether + BOND);
        assertTrue(auction.getAuction(auctionId).finalized);
        assertEq(auction.claimableEth(auctionId, seller), 0);

        vm.prank(alice);
        auction.claimNft(auctionId, alice);
        assertEq(collection.ownerOf(tokenId), alice);
    }

    function test_LosingBidderCanWithdrawFirst() public {
        _commit(alice, 0.7 ether, ALICE_SALT);
        _commit(bob, 0.3 ether, BOB_SALT);
        vm.warp(auction.getAuction(auctionId).biddingEndsAt);
        _reveal(alice, 0.7 ether, ALICE_SALT);
        _reveal(bob, 0.3 ether, BOB_SALT);
        vm.warp(auction.getAuction(auctionId).revealEndsAt);

        vm.prank(bob);
        auction.withdraw(auctionId);
        assertEq(bob.balance, 10 ether);
        assertEq(auction.getAuction(auctionId).proceeds, 0.7 ether);
        assertEq(auction.claimableEth(auctionId, alice), 0);
    }

    function test_EmptyAuctionReturnsNftWithoutProceeds() public {
        vm.warp(auction.getAuction(auctionId).revealEndsAt);

        assertEq(auction.claimableEth(auctionId, seller), 0);
        vm.prank(seller);
        auction.claimNft(auctionId, seller);
        assertEq(collection.ownerOf(tokenId), seller);
    }

    function test_EnforcesPhaseBoundaries() public {
        _commit(alice, 0.5 ether, ALICE_SALT);
        JasteryAuction.Auction memory terms = auction.getAuction(auctionId);

        vm.warp(terms.biddingEndsAt - 1);
        vm.prank(alice);
        vm.expectRevert(JasteryAuction.WrongPhase.selector);
        auction.revealBid{value: 0.5 ether - BOND}(auctionId, 0.5 ether, ALICE_SALT);

        bytes32 bobCommitment = auction.computeCommitment(auctionId, bob, 0.4 ether, BOB_SALT);
        vm.prank(bob);
        auction.commitBid{value: BOND}(auctionId, bobCommitment);

        vm.warp(terms.biddingEndsAt);
        bytes32 observerCommitment = auction.computeCommitment(auctionId, observer, 0.4 ether, BOB_SALT);
        vm.deal(observer, BOND);
        vm.prank(observer);
        vm.expectRevert(JasteryAuction.WrongPhase.selector);
        auction.commitBid{value: BOND}(auctionId, observerCommitment);
        _reveal(alice, 0.5 ether, ALICE_SALT);

        vm.warp(terms.revealEndsAt - 1);
        vm.expectRevert(JasteryAuction.WrongPhase.selector);
        auction.finalize(auctionId);
        _reveal(bob, 0.4 ether, BOB_SALT);

        vm.warp(terms.revealEndsAt);
        auction.finalize(auctionId);
        assertTrue(auction.getAuction(auctionId).finalized);
    }

    function test_RejectsLateRevealBeforeFinalization() public {
        _commit(alice, 0.5 ether, ALICE_SALT);
        vm.warp(auction.getAuction(auctionId).revealEndsAt);

        vm.prank(alice);
        vm.expectRevert(JasteryAuction.WrongPhase.selector);
        auction.revealBid{value: 0.5 ether - BOND}(auctionId, 0.5 ether, ALICE_SALT);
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
        _finalize();

        assertEq(auction.getAuction(auctionId).winner, alice);
        assertEq(auction.claimableEth(auctionId, seller), BOND);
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

    function test_OnlyWinnerCanClaimNftAndSettlementCannotRepeat() public {
        _commit(alice, 0.5 ether, ALICE_SALT);
        vm.warp(auction.getAuction(auctionId).biddingEndsAt);
        _reveal(alice, 0.5 ether, ALICE_SALT);
        _finalize();

        vm.expectRevert(JasteryAuction.AlreadyFinalized.selector);
        auction.finalize(auctionId);
        vm.prank(seller);
        vm.expectRevert(JasteryAuction.NotNftRecipient.selector);
        auction.claimNft(auctionId, seller);
        vm.prank(alice);
        vm.expectRevert(JasteryAuction.InvalidRecipient.selector);
        auction.claimNft(auctionId, address(0));
        vm.prank(alice);
        auction.claimNft(auctionId, alice);
        vm.prank(alice);
        vm.expectRevert(JasteryAuction.NftAlreadyClaimed.selector);
        auction.claimNft(auctionId, alice);

        vm.prank(seller);
        auction.withdraw(auctionId);
        vm.prank(seller);
        vm.expectRevert(JasteryAuction.NothingToWithdraw.selector);
        auction.withdraw(auctionId);
    }

    function test_SeparatesAuctionsForSameBidder() public {
        (uint256 secondTokenId, uint256 secondAuctionId) = _createAuction();
        uint256 amount = 0.5 ether;
        bytes32 firstCommitment = auction.computeCommitment(auctionId, alice, amount, ALICE_SALT);
        bytes32 secondCommitment = auction.computeCommitment(secondAuctionId, alice, amount, ALICE_SALT);
        assertNotEq(firstCommitment, secondCommitment);

        _commit(alice, amount, ALICE_SALT);
        vm.prank(alice);
        auction.commitBid{value: BOND}(secondAuctionId, secondCommitment);

        vm.warp(auction.getAuction(auctionId).biddingEndsAt);
        _reveal(alice, amount, ALICE_SALT);
        _finalize();

        assertEq(auction.getAuction(auctionId).winner, alice);
        assertFalse(auction.getAuction(secondAuctionId).finalized);
        assertEq(auction.getAuction(secondAuctionId).winningBid, 0);

        auction.finalize(secondAuctionId);
        vm.prank(seller);
        auction.claimNft(secondAuctionId, seller);
        vm.prank(alice);
        auction.claimNft(auctionId, alice);
        assertEq(collection.ownerOf(tokenId), alice);
        assertEq(collection.ownerOf(secondTokenId), seller);
        assertEq(auction.claimableEth(auctionId, seller), amount);
        assertEq(auction.claimableEth(secondAuctionId, seller), BOND);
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

    function _finalize() private {
        vm.warp(auction.getAuction(auctionId).revealEndsAt);
        auction.finalize(auctionId);
    }
}
