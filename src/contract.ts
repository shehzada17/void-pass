export const CONTRACT_ADDRESS = "0xa4A7b50a04a288c52C41dB2f93c56e69f04F8775";

export const CONTRACT_ABI = [
  "function MAX_SUPPLY() view returns (uint256)",
  "function MAX_PER_WALLET() view returns (uint256)",
  "function MINT_FEE() view returns (uint256)",
  "function totalMinted() view returns (uint256)",
  "function mintedByWallet(address) view returns (uint256)",
  "function feeRecipient() view returns (address)",
  "function mint(uint256 quantity) payable",
  "function tokenURI(uint256 tokenId) view returns (string)",
  "event BatchMinted(address indexed recipient, uint256 quantity)",
];
