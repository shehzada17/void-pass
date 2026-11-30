export const VOID_TOKEN_ADDRESS = "0x4daBE3b74685Cd4c31a742987952712Aa41fEEa2";

export const VOID_REWARDS_ADDRESS = "0x7c5292C3Aff384Ef986d9c354f8b9268f6716972";

export const VOID_TOKEN_ABI = [
  "function balanceOf(address account) view returns (uint256)",
  "function totalSupply() view returns (uint256)",
  "function decimals() view returns (uint8)",
  "function symbol() view returns (string)",
];

export const VOID_REWARDS_ABI = [
  "function nft() view returns (address)",
  "function token() view returns (address)",
  "function REWARD_POOL() view returns (uint256)",
  "function totalClaimed() view returns (uint256)",
  "function claimedRewards(address wallet) view returns (uint256)",
  "function rewardForMintCount(uint256 count) view returns (uint256)",
  "function claim()",
  "event RewardClaimed(address indexed wallet, uint256 indexed nftCount, uint256 amount)",
];

export const VOID_REWARD_TIERS = [
  0, 100, 1000, 2500, 5000, 8000,
  12000, 18000, 25000, 35000, 50000
];
