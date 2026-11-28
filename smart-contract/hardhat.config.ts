
import "dotenv/config";
import { defineConfig } from "hardhat/config";
import hardhatToolboxMochaEthers from "@nomicfoundation/hardhat-toolbox-mocha-ethers";

export default defineConfig({
  plugins: [hardhatToolboxMochaEthers],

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
  },
});
