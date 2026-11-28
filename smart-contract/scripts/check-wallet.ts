import { network } from "hardhat";

const { ethers } = await network.connect();

const [signer] = await ethers.getSigners();
const address = await signer.getAddress();
const balance = await ethers.provider.getBalance(address);

console.log("Deployer wallet:", address);
console.log("Testnet balance:", ethers.formatEther(balance), "tBNB");