
import { describe, it } from "mocha";
import { expect } from "chai";
import { network } from "hardhat";

async function expectRevert(promise: Promise<unknown>) {
  let reverted = false;

  try {
    await promise;
  } catch {
    reverted = true;
  }

  expect(reverted).to.equal(true);
}

describe("VOIDPass", function () {
  async function deployPass() {
    const { ethers } = await network.connect();
    const [wallet, recipient, secondWallet] = await ethers.getSigners();

    const nft = await ethers.deployContract("VOIDPass", ["", recipient.address]);
    await nft.waitForDeployment();

    const fee = ethers.parseEther("0.00018");

    return { ethers, nft, wallet, recipient, secondWallet, fee };
  }

  it("allows the first NFT for free", async function () {
    const { ethers, nft, wallet, recipient } = await deployPass();
    const before = await ethers.provider.getBalance(recipient.address);

    await nft.mint(1);

    const after = await ethers.provider.getBalance(recipient.address);

    expect(await nft.totalMinted()).to.equal(1n);
    expect(await nft.mintedByWallet(wallet.address)).to.equal(1n);
    expect(after - before).to.equal(0n);
  });

  it("charges for 9 NFTs when minting 10 for the first time", async function () {
    const { ethers, nft, wallet, recipient, fee } = await deployPass();
    const before = await ethers.provider.getBalance(recipient.address);

    await nft.mint(10, { value: fee * 9n });

    const after = await ethers.provider.getBalance(recipient.address);

    expect(await nft.totalMinted()).to.equal(10n);
    expect(await nft.mintedByWallet(wallet.address)).to.equal(10n);
    expect(after - before).to.equal(fee * 9n);
  });

  it("charges one fee when minting 2 NFTs for the first time", async function () {
    const { nft, fee } = await deployPass();
    await nft.mint(2, { value: fee });
    expect(await nft.totalMinted()).to.equal(2n);
  });

  it("charges for every NFT after the free first NFT", async function () {
    const { nft, fee, wallet } = await deployPass();
    await nft.mint(1);
    await nft.mint(1, { value: fee });
    expect(await nft.mintedByWallet(wallet.address)).to.equal(2n);
  });

  it("allows 9 paid NFTs after the free first NFT", async function () {
    const { nft, fee, wallet } = await deployPass();
    await nft.mint(1);
    await nft.mint(9, { value: fee * 9n });
    expect(await nft.mintedByWallet(wallet.address)).to.equal(10n);
  });

  it("rejects incorrect payment", async function () {
    const { nft, fee } = await deployPass();

    await expectRevert(nft.mint(2, { value: fee - 1n }));
    await expectRevert(nft.mint(2, { value: fee + 1n }));

    expect(await nft.totalMinted()).to.equal(0n);
  });

  it("rejects minting 11 NFTs", async function () {
    const { nft } = await deployPass();
    await expectRevert(nft.mint(11));
    expect(await nft.totalMinted()).to.equal(0n);
  });

  it("enforces the wallet limit across multiple mints", async function () {
    const { nft, fee, wallet } = await deployPass();

    await nft.mint(1);
    await nft.mint(9, { value: fee * 9n });

    await expectRevert(nft.mint(1, { value: fee }));
    expect(await nft.mintedByWallet(wallet.address)).to.equal(10n);
  });

  it("gives each wallet its own free first NFT", async function () {
    const { nft, secondWallet } = await deployPass();

    await nft.mint(1);
    await nft.connect(secondWallet).mint(1);

    expect(await nft.mintedByWallet(secondWallet.address)).to.equal(1n);
    expect(await nft.totalMinted()).to.equal(2n);
  });

  it("rejects quantity zero", async function () {
    const { nft } = await deployPass();
    await expectRevert(nft.mint(0));
    expect(await nft.totalMinted()).to.equal(0n);
  });

  it("rejects a zero address fee recipient", async function () {
    const { ethers } = await network.connect();

    await expectRevert(
      ethers.deployContract("VOIDPass", ["", ethers.ZeroAddress])
    );
  });
});
