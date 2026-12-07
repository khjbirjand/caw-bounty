// Deploy CawBounty. CAW is an existing external token: pass its address
// with CAW_ADDRESS. Never deploy the MockCAW test token on a live network.
const hre = require("hardhat");
async function main() {
  const caw = process.env.CAW_ADDRESS;
  if (!caw) throw new Error("Set CAW_ADDRESS to the CAW token address first.");
  const Bounty = await hre.ethers.getContractFactory("CawBounty");
  const bounty = await Bounty.deploy(caw);
  await bounty.waitForDeployment();
  console.log("CawBounty deployed to:", await bounty.getAddress());
  console.log("CAW token:", caw);
}
main().catch((e) => { console.error(e); process.exit(1); });
