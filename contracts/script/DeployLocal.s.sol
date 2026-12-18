// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {Script} from "forge-std/Script.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";
import {DemoCollection} from "../src/DemoCollection.sol";
import {JasteryAuction} from "../src/JasteryAuction.sol";

contract DeployLocal is Script {
    string private constant ANVIL_MNEMONIC = "test test test test test test test test test test test junk";

    struct Lot {
        string name;
        string description;
        string image;
        string source;
        uint256 biddingDuration;
        uint256 revealDuration;
    }

    struct CatalogLot {
        uint256 biddingDuration;
        uint256 revealDuration;
        string tokenUri;
    }

    function run() external returns (JasteryAuction auction) {
        require(block.chainid == 31337, "DeployLocal requires Anvil chain 31337");

        uint256 sellerKey = vm.deriveKey(ANVIL_MNEMONIC, 0);
        address seller = vm.addr(sellerKey);

        vm.startBroadcast(sellerKey);

        DemoCollection collection = new DemoCollection();
        auction = new JasteryAuction(collection, 0.05 ether);

        addLot(
            collection,
            auction,
            seller,
            Lot(
                "City After Dark",
                "Paris and the Seine photographed from the International Space Station. Image: NASA.",
                "/demo/city-after-dark.jpg",
                "https://science.nasa.gov/svs/paris-at-night-101/",
                2 days,
                24 hours
            )
        );
        addLot(
            collection,
            auction,
            seller,
            Lot(
                "Lights of the Nile",
                "The Nile valley and delta at night, photographed by the Expedition 25 crew. Image: NASA.",
                "/demo/lights-of-the-nile.jpg",
                "https://science.nasa.gov/earth/earth-observatory/nile-river-delta-at-night-46820/",
                10 minutes,
                24 hours
            )
        );
        addLot(
            collection,
            auction,
            seller,
            Lot(
                "Blue Marble",
                "Earth seen from Apollo 17, with Africa and Antarctica in view. Image: NASA.",
                "/demo/blue-marble.jpg",
                "https://science.nasa.gov/svs/the-blue-marble-from-apollo-17-101/",
                10 minutes,
                5 minutes
            )
        );
        addLot(
            collection,
            auction,
            seller,
            Lot(
                "Aurora over Quebec",
                "An aurora above the Manicouagan Reservoir, seen from the International Space Station. Image: NASA.",
                "/demo/aurora-over-quebec.jpg",
                "https://science.nasa.gov/earth/earth-observatory/aurora-and-manicouagan-crater-88519/",
                5 days,
                2 days
            )
        );
        addLot(
            collection,
            auction,
            seller,
            Lot(
                "The Sand Sea",
                "Dune ridges across the Marzuq Sand Sea in southwest Libya. Image: NASA.",
                "/demo/the-sand-sea.jpg",
                "https://science.nasa.gov/earth/earth-observatory/sand-dunes-marzuq-sand-sea-southwest-libya-36675/",
                10 minutes,
                5 minutes
            )
        );
        collection.mint(
            seller,
            tokenUri(
                "Earthrise",
                "Earth rising over the Moon, photographed by William Anders on Apollo 8. Image: NASA.",
                "/demo/earthrise.jpg",
                "https://science.nasa.gov/resource/image-earthrise/"
            )
        );

        addCatalog(collection, auction, seller);
        vm.stopBroadcast();
    }

    function addCatalog(DemoCollection collection, JasteryAuction auction, address seller) private {
        string memory catalogJson = vm.envOr("JASTERY_DEMO_CATALOG", string("[]"));
        CatalogLot[] memory catalog = abi.decode(vm.parseJson(catalogJson), (CatalogLot[]));
        if (catalog.length == 0) return;

        collection.setApprovalForAll(address(auction), true);
        for (uint256 i = 0; i < catalog.length; i++) {
            CatalogLot memory lot = catalog[i];
            uint256 tokenId = collection.mint(seller, lot.tokenUri);
            auction.createAuction(tokenId, lot.biddingDuration, lot.revealDuration);
        }
        collection.setApprovalForAll(address(auction), false);
    }

    function addLot(DemoCollection collection, JasteryAuction auction, address seller, Lot memory lot)
        private
    {
        uint256 tokenId = collection.mint(seller, tokenUri(lot.name, lot.description, lot.image, lot.source));
        collection.approve(address(auction), tokenId);
        auction.createAuction(tokenId, lot.biddingDuration, lot.revealDuration);
    }

    function tokenUri(
        string memory name,
        string memory description,
        string memory image,
        string memory source
    ) private pure returns (string memory) {
        bytes memory metadata = abi.encodePacked(
            '{"name":"',
            name,
            '","description":"',
            description,
            '","image":"',
            image,
            '","external_url":"',
            source,
            '"}'
        );
        return string.concat("data:application/json;base64,", Base64.encode(metadata));
    }
}
