import { expect } from "chai";
import { network } from "hardhat";

const { ethers, fhevm } = await network.connect();

describe("VeilRollConfidential (Zama FHEVM + ERC-7984)", function () {
  async function deployFixture() {
    const [employer, employee, coworker, contractorA, contractorB, contractorC] =
      await ethers.getSigners();

    const token = await ethers.deployContract("MockERC7984Token", [
      "Confidential USDC (Test)",
      "cUSDCTest",
      6,
    ]);
    const veilRoll = await ethers.deployContract("VeilRollConfidential");

    const tokenAddress = await token.getAddress();
    const veilRollAddress = await veilRoll.getAddress();

    // Fund employer with 5,000 cUSDCTest (6 decimals)
    await (await token.mint(employer.address, 5_000_000_000n)).wait();

    // Grant VeilRoll operator rights on employer's confidential token
    const futureExpiry = Math.floor(Date.now() / 1000) + 86400 * 30;
    await (await token.connect(employer).setOperator(veilRollAddress, futureExpiry)).wait();

    return {
      token,
      tokenAddress,
      veilRoll,
      veilRollAddress,
      employer,
      employee,
      coworker,
      contractorA,
      contractorB,
      contractorC,
    };
  }

  it("1. creates confidential paycheck with homomorphic bonus cap (1500 + min(800, 500) = 2000)", async function () {
    const { tokenAddress, veilRoll, veilRollAddress, employer, employee, coworker } =
      await deployFixture();

    const latestBlock = await ethers.provider.getBlock("latest");
    const unlockTime = (latestBlock?.timestamp ?? 0) + 60;

    const encBase = await fhevm.helpers.encryptUint64({
      value: 1_500_000_000n,
      contractAddress: veilRollAddress,
      userAddress: employer.address,
    });
    const encBonus = await fhevm.helpers.encryptUint64({
      value: 800_000_000n,
      contractAddress: veilRollAddress,
      userAddress: employer.address,
    });

    await (
      await veilRoll
        .connect(employer)
        .createConfidentialPaycheck(
          employee.address,
          tokenAddress,
          unlockTime,
          encBase.externalEuint64,
          encBase.inputProof,
          encBonus.externalEuint64,
          encBonus.inputProof,
          500_000_000n,
        )
    ).wait();

    const pc = await veilRoll.getPaycheck(0n);
    expect(pc.employer).to.eq(employer.address);
    expect(pc.employee).to.eq(employee.address);
    expect(pc.claimed).to.eq(false);

    // Employee and employer can both decrypt the capped escrow handle
    const employeeView = await fhevm.helpers.decryptUint64({
      euint64: pc.escrowedAmount,
      contractAddress: veilRollAddress,
      userAddress: employee.address,
    });
    const employerView = await fhevm.helpers.decryptUint64({
      euint64: pc.escrowedAmount,
      contractAddress: veilRollAddress,
      userAddress: employer.address,
    });

    expect(employeeView).to.eq(2_000_000_000n);
    expect(employerView).to.eq(2_000_000_000n);

    // Coworker has NO ACL permission and decryption must fail
    let coworkerDenied = false;
    try {
      await fhevm.helpers.decryptUint64({
        euint64: pc.escrowedAmount,
        contractAddress: veilRollAddress,
        userAddress: coworker.address,
      });
    } catch {
      coworkerDenied = true;
    }
    expect(coworkerDenied).to.eq(true);
  });

  it("2. enforces ERC-7984 insufficient-balance invariant (stores actual moved = 0, never fake credit)", async function () {
    const { tokenAddress, veilRoll, veilRollAddress, employer, employee } = await deployFixture();

    const latestBlock = await ethers.provider.getBlock("latest");
    const unlockTime = latestBlock?.timestamp ?? 0;

    // Employer only has 5,000 cUSDCTest, attempts to escrow 9,000 cUSDCTest
    const encBase = await fhevm.helpers.encryptUint64({
      value: 9_000_000_000n,
      contractAddress: veilRollAddress,
      userAddress: employer.address,
    });
    const encBonus = await fhevm.helpers.encryptUint64({
      value: 0n,
      contractAddress: veilRollAddress,
      userAddress: employer.address,
    });

    await (
      await veilRoll
        .connect(employer)
        .createConfidentialPaycheck(
          employee.address,
          tokenAddress,
          unlockTime,
          encBase.externalEuint64,
          encBase.inputProof,
          encBonus.externalEuint64,
          encBonus.inputProof,
          0n,
        )
    ).wait();

    const pc = await veilRoll.getPaycheck(0n);
    const actualEscrowed = await fhevm.helpers.decryptUint64({
      euint64: pc.escrowedAmount,
      contractAddress: veilRollAddress,
      userAddress: employee.address,
    });

    expect(actualEscrowed).to.eq(0n);
  });

  it("3. claims unlocked confidential paycheck into employee wallet", async function () {
    const { token, tokenAddress, veilRoll, veilRollAddress, employer, employee } =
      await deployFixture();

    const latestBlock = await ethers.provider.getBlock("latest");
    const unlockTime = (latestBlock?.timestamp ?? 0) + 120;

    const encBase = await fhevm.helpers.encryptUint64({
      value: 1_500_000_000n,
      contractAddress: veilRollAddress,
      userAddress: employer.address,
    });
    const encBonus = await fhevm.helpers.encryptUint64({
      value: 800_000_000n,
      contractAddress: veilRollAddress,
      userAddress: employer.address,
    });

    await (
      await veilRoll
        .connect(employer)
        .createConfidentialPaycheck(
          employee.address,
          tokenAddress,
          unlockTime,
          encBase.externalEuint64,
          encBase.inputProof,
          encBonus.externalEuint64,
          encBonus.inputProof,
          500_000_000n,
        )
    ).wait();

    // Advance chain clock past unlockTime
    await ethers.provider.send("evm_increaseTime", [180]);
    await ethers.provider.send("evm_mine", []);

    await (await veilRoll.connect(employee).claimPaycheck(0n)).wait();

    const pc = await veilRoll.getPaycheck(0n);
    expect(pc.claimed).to.eq(true);

    const employeeBal = await fhevm.helpers.decryptUint64({
      euint64: await token.confidentialBalanceOf(employee.address),
      contractAddress: tokenAddress,
      userAddress: employee.address,
    });
    expect(employeeBal).to.eq(2_000_000_000n);
  });

  it("4. runs sealed-bid contractor RFP and reveals only the winning lowest bid", async function () {
    const {
      veilRoll,
      veilRollAddress,
      employer,
      contractorA,
      contractorB,
      contractorC,
    } = await deployFixture();

    const latestBlock = await ethers.provider.getBlock("latest");
    const deadline = (latestBlock?.timestamp ?? 0) + 300;

    await (await veilRoll.connect(employer).createRFP("ipfs://veilroll-rfp-001", deadline)).wait();

    const quotes: Array<[typeof contractorA, bigint]> = [
      [contractorA, 2_400_000_000n],
      [contractorB, 1_850_000_000n],
      [contractorC, 2_100_000_000n],
    ];

    for (const [bidder, quote] of quotes) {
      const encBid = await fhevm.helpers.encryptUint64({
        value: quote,
        contractAddress: veilRollAddress,
        userAddress: bidder.address,
      });
      await (
        await veilRoll
          .connect(bidder)
          .submitSealedBid(0n, encBid.externalEuint64, encBid.inputProof)
      ).wait();
    }

    // Advance past deadline and finalize
    await ethers.provider.send("evm_increaseTime", [400]);
    await ethers.provider.send("evm_mine", []);

    await (await veilRoll.finalizeRFP(0n)).wait();

    const rfp = await veilRoll.getRFP(0n);
    expect(rfp.finalized).to.eq(true);
    expect(rfp.bidCount).to.eq(3);

    const winningBid = await fhevm.helpers.decryptPublicUint64({
      euint64: rfp.lowestBid,
    });
    const winningIndex = await fhevm.helpers.decryptPublicUint32({
      euint32: rfp.winningBidIndex,
    });

    expect(winningBid).to.eq(1_850_000_000n);
    expect(winningIndex).to.eq(1);
    expect(await veilRoll.getRFPBidder(0n, winningIndex)).to.eq(contractorB.address);
  });
});
