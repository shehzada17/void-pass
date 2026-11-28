import { describe, it } from "mocha";
import { expect } from "chai";
import { network } from "hardhat";

describe("VOIDPass", function () {
  async function deployPass() {
    const { ethers } = await network.connect();
    const [wallet, recipient, secondWallet] = await ethers.getSigners();

    const nft = await ethers.deployContract("VOIDPass", ["", recipient.address]);
    await nft.waitForDeployment();

    const fee = ethers.parseEther("0.00018");

    return { ethers, nft, wallet, recipient, secondWallet, fee };
  }

  it("allows minting 1 NFT with exact fee", async function () {
    const { nft, wallet, fee } = await deployPass();
    await nft.mint(1, { value: fee });
    expect(await nft.totalMinted()).to.equal(1n);
    expect(await nft.mintedByWallet(wallet.address)).to.equal(1n);
  });

  it("allows minting 10 NFTs with exact fee", async function () {
    const { nft, wallet, fee } = await deployPass();
    await nft.mint(10, { value: fee * 10n });
    expect(await nft.totalMinted()).to.equal(10n);
    expect(await nft.mintedByWallet(wallet.address)).to.equal(10n);
  });

  it("rejects minting without fee", async function () {
    const { nft } = await deployPass();
    await expect(nft.mint(1)).to.be.rejected;
    expect(await nft.totalMinted()).to.equal(0n);
  });

  it("rejects incorrect fee", async function () {
    const { ethers } = await network.connect();
    const [wallet, recipient] = await ethers.getSigners();
    const nft = await ethers.deployContract("VOIDPass", ["", recipient.address]);
    await nft.waitForDeployment();
    const fee = ethers.parseEther("0.00018");
    await expect(nft.mint(1, { value: fee - 1n })).to.be.rejected;
    expect(await nft.totalMinted()).to.equal(0n);
  });

  it("rejects minting 11 NFTs at once", async function () {
    const { ethers } = await network.connect();
    const [wallet, recipient] = await ethers.getSigners();
    const nft = await ethers.deployContract("VOIDPass", ["", recipient.address]);
    await nft.waitForDeployment();
    const fee = ethers.parseEther("0.00018");
    await expect(nft.mint(11, { value: fee * 11n })).to.be.rejected;
    expect(await nft.totalMinted()).to.equal(0n);
  });

  it("enforces wallet limit across multiple mints", async function () {
    const { nft, wallet, fee } = await deployPass();
    await nft.mint(6, { value: fee * 6n });
    await expect(nft.mint(5, { value: fee * 5n })).to.be.rejected;
    expect(await nft.mintedByWallet(wallet.address)).to.equal(6n);
  });

  it("allows a second wallet its own 10 NFT limit", async function () {
    const { nft, secondWallet, fee } = await deployPass();
    await nft.mint(10, { value: fee * 10n });
    await nft.connect(secondWallet).mint(10, { value: fee * 10n });
    expect(await nft.totalMinted()).to.equal(20n);
    expect(await nft.mintedByWallet(secondWallet.address)).to.equal(10n);
  });

  it("transfers exact mint fee to recipient", async function () {
    const { nft, recipient, fee } = await deployPass();
    const balanceBefore = await recipient.provider.getBalance(recipient.address);
    await nft.mint(1, { value: fee });
    const balanceAfter = await recipient.provider.getBalance(recipient.address);
    expect(balanceAfter - balanceBefore).to.equal(fee);
  });

  it("rejects quantity zero", async function () {
    const { nft } = await deployPass();
    await expect(nft.mint(0)).to.be.rejected;
    expect(await nft.totalMinted()).to.equal(0n);
  });
});
  it("rejects overpayment", async function () {
    const { ethers } = await network.connect();
    const [wallet, recipient] = await ethers.getSigners();
    const nft = await ethers.deployContract("VOIDPass", ["", recipient.address]);
    await nft.waitForDeployment();
    const fee = ethers.parseEther("0.00018");

    await expect(
      nft.mint(1, { value: fee + 1n })
    ).to.be.rejected;

    expect(await nft.totalMinted()).to.equal(0n);
  });

  it("rejects zero address as fee recipient", async function () {
    const { ethers } = await network.connect();

    await expect(
      ethers.deployContract("VOIDPass", ["", ethers.ZeroAddress])
    ).to.be.rejected;
  });

