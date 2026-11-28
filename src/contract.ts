export const CONTRACT_ADDRESS = "0x1eA4C8Da8A6e34cEbd3eBC850f48DE8DE528E01C";

export const CONTRACT_ABI = [
  "function MAX_SUPPLY() view returns (uint256)",
  "function MAX_PER_WALLET() view returns (uint256)",
  "function MINT_FEE() view returns (uint256)",
  "function totalMinted() view returns (uint256)",
  "function mintedByWallet(address) view returns (uint256)",
  "function feeRecipient() view returns (address)",
  "function mint(uint256 quantity) payable",
  "function tokenURI(uint256 tokenId) view returns (string)",
];