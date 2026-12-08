// SPDX-License-Identifier: MIT
pragma solidity 0.8.28;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {ERC721URIStorage} from "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";

contract DemoCollection is ERC721URIStorage, Ownable {
    uint256 public totalMinted;

    constructor() ERC721("Jastery Demo Collection", "JAST") Ownable(msg.sender) {}

    function mint(address to, string calldata tokenUri) external onlyOwner returns (uint256 tokenId) {
        tokenId = ++totalMinted;
        _safeMint(to, tokenId);
        _setTokenURI(tokenId, tokenUri);
    }
}
