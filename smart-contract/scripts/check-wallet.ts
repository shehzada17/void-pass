
import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
  const networkInfo = await ethers.provider.getNetwork();
  const [signer] = await ethers.getSigners();

  if (networkInfo.chainId !== 97n && networkInfo.chainId !== 56n) {
    throw new Error("Unsupported network.");
  }

  const address = await signer.getAddress();
  const balance = await ethers.provider.getBalance(address);

  const networkName =
    networkInfo.chainId === 56n
      ? "BNB Smart Chain Mainnet"
      : "BNB Smart Chain Testnet";

  const currency =
    networkInfo.chainId === 56n ? "BNB" : "tBNB";

  console.log("-----------------------------------");
  console.log("Network:", networkName);
  console.log("Chain ID:", networkInfo.chainId.toString());
  console.log("Wallet address:", address);
  console.log("Wallet balance:", ethers.formatEther(balance), currency);
  console.log("-----------------------------------");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
