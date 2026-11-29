
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";

contract VOIDPass is ERC721, Ownable, ReentrancyGuard {
    uint256 public constant MAX_SUPPLY = 10_000;
    uint256 public constant MAX_PER_WALLET = 10;
    uint256 public constant MINT_FEE = 0.00018 ether;

    uint256 public totalMinted;
    string private baseTokenURI;

    address payable public immutable feeRecipient;

    mapping(address => uint256) public mintedByWallet;

    event BatchMinted(address indexed recipient, uint256 quantity);
    event FeePaid(address indexed payer, uint256 quantity, uint256 amount);

    constructor(string memory initialBaseURI, address payable recipient)
        ERC721("VOID PASS", "VOID")
        Ownable(msg.sender)
    {
        require(recipient != address(0), "Invalid fee recipient");
        baseTokenURI = initialBaseURI;
        feeRecipient = recipient;
    }

    function mint(uint256 quantity) external payable nonReentrant {
        require(quantity > 0, "Quantity must be at least 1");
        require(totalMinted + quantity <= MAX_SUPPLY, "Max supply reached");

        uint256 alreadyMinted = mintedByWallet[msg.sender];

        require(
            alreadyMinted + quantity <= MAX_PER_WALLET,
            "Wallet mint limit exceeded"
        );

        uint256 freeQuantity = alreadyMinted == 0 ? 1 : 0;
        if (freeQuantity > quantity) {
            freeQuantity = quantity;
        }

        uint256 paidQuantity = quantity - freeQuantity;
        uint256 requiredFee = MINT_FEE * paidQuantity;

        require(msg.value == requiredFee, "Incorrect BNB fee");

        mintedByWallet[msg.sender] += quantity;
        totalMinted += quantity;

        uint256 firstTokenId = totalMinted - quantity + 1;

        for (uint256 i = 0; i < quantity; i++) {
            _safeMint(msg.sender, firstTokenId + i);
        }

        if (requiredFee > 0) {
            (bool success, ) = feeRecipient.call{value: requiredFee}("");
            require(success, "Fee transfer failed");

            emit FeePaid(msg.sender, paidQuantity, requiredFee);
        }

        emit BatchMinted(msg.sender, quantity);
    }

    function tokenURI(uint256 tokenId)
        public
        view
        override
        returns (string memory)
    {
        require(
            _ownerOf(tokenId) != address(0),
            "URI query for nonexistent token"
        );

        return string.concat(
            baseTokenURI,
            Strings.toString(tokenId),
            ".json"
        );
    }

    function setBaseURI(string calldata newBaseURI) external onlyOwner {
        baseTokenURI = newBaseURI;
    }
}
