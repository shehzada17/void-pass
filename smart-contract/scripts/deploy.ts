
import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
  const networkInfo = await ethers.provider.getNetwork();

  const baseURI =
    "ipfs://bafybeig7fsdomde3rtpkydiuthvqervtdx6gz2jorpy2yx2krouozeqqiq/";

  const feeRecipient =
    "0x86954763D94403d1727b8Cf06eC608bE03B62268";

  if (networkInfo.chainId !== 97n && networkInfo.chainId !== 56n) {
    throw new Error("Unsupported network. Use BNB Testnet or Mainnet.");
  }

  const networkName =
    networkInfo.chainId === 56n
      ? "BNB Smart Chain Mainnet"
      : "BNB Smart Chain Testnet";

  console.log("Deploying VOID PASS...");
  console.log("Network:", networkName);
  console.log("Chain ID:", networkInfo.chainId.toString());
  console.log("Fee recipient:", feeRecipient);

  const VOIDPass = await ethers.deployContract("VOIDPass", [
    baseURI,
    feeRecipient,
  ]);

  await VOIDPass.waitForDeployment();

  console.log("-----------------------------------");
  console.log("VOID PASS deployed successfully!");
  console.log("Contract address:", await VOIDPass.getAddress());
  console.log("Fee recipient:", feeRecipient);
  console.log("Network:", networkName);
  console.log("-----------------------------------");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
