import { network } from "hardhat";

const { ethers } = await network.connect();

async function main() {
  const [deployer] = await ethers.getSigners();
  const net = await ethers.provider.getNetwork();
  console.log(`Deploying VeilRollConfidential to chainId=${net.chainId} from ${deployer.address}`);

  const contract = await ethers.deployContract("VeilRollConfidential");
  await contract.waitForDeployment();

  const address = await contract.getAddress();
  const tx = contract.deploymentTransaction();
  console.log(`VeilRollConfidential deployed at: ${address}`);
  console.log(`Deployment tx hash: ${tx?.hash ?? "unknown"}`);
  console.log(`Explorer: https://testnet.bscscan.com/address/${address}`);
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
