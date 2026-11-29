import "dotenv/config";
import { defineConfig } from "hardhat/config";
import hardhatToolboxMochaEthers from "@nomicfoundation/hardhat-toolbox-mocha-ethers";
import hardhatVerify from "@nomicfoundation/hardhat-verify";

export default defineConfig({
  plugins: [hardhatToolboxMochaEthers, hardhatVerify],

  solidity: {
    version: "0.8.39",
  },

  networks: {
    bscTestnet: {
      type: "http",
      chainType: "l1",
      url: "https://bsc-testnet-dataseed.bnbchain.org",
      chainId: 97,
      accounts: process.env.BSC_TESTNET_PRIVATE_KEY
        ? [process.env.BSC_TESTNET_PRIVATE_KEY]
        : [],
    },

    bscMainnet: {
      type: "http",
      chainType: "l1",
      url: "https://bsc-dataseed.bnbchain.org",
      chainId: 56,
      accounts: process.env.BSC_MAINNET_PRIVATE_KEY
        ? [process.env.BSC_MAINNET_PRIVATE_KEY]
        : [],
    },
  },

  verify: {
    etherscan: {
      apiKey: process.env.ETHERSCAN_API_KEY || "",
    },
  },

  chainDescriptors: {
    56: {
      name: "BNB Smart Chain Mainnet",
      blockExplorers: {
        etherscan: {
          name: "BscScan",
          url: "https://bscscan.com",
          apiUrl: "https://api.etherscan.io/v2/api",
        },
      },
    },
  },
});
