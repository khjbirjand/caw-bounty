const { expect } = require("chai");
const { ethers } = require("hardhat");

// NOTE: Hardhat's chain clock only moves forward and persists across tests
// (evm_increaseTime is cumulative), so deadlines are always computed from
// the chain's latest block timestamp, never from the wall clock.
async function chainTime() {
  return (await ethers.provider.getBlock("latest")).timestamp;
}

async function deploy() {
  const [poster, worker1, worker2, other] = await ethers.getSigners();
  const Mock = await ethers.getContractFactory("MockCAW");
  const caw = await Mock.deploy();
  const Bounty = await ethers.getContractFactory("CawBounty");
  const bounty = await Bounty.deploy(await caw.getAddress());
  const reward = ethers.parseEther("100");
  for (const a of [poster, worker1, worker2]) {
    await caw.mint(a.address, ethers.parseEther("1000"));
    await caw.connect(a).approve(await bounty.getAddress(), ethers.parseEther("1000"));
  }
  return { caw, bounty, poster, worker1, worker2, other, reward };
}

describe("CawBounty", function () {
  it("creates a task and escrows the reward", async function () {
    const { caw, bounty, poster, reward } = await deploy();
    await expect(bounty.connect(poster).createTask("Fix the docs", reward, (await chainTime()) + 86400))
      .to.emit(bounty, "TaskCreated");
    expect(await caw.balanceOf(await bounty.getAddress())).to.equal(reward);
    const t = await bounty.tasks(0);
    expect(t.poster).to.equal(poster.address);
    expect(t.status).to.equal(0); // Open
  });
  it("rejects zero reward, empty title and past deadline", async function () {
    const { bounty, poster, reward } = await deploy();
    const now = await chainTime();
    await expect(bounty.connect(poster).createTask("x", 0, now + 100)).to.be.revertedWith("reward zero");
    await expect(bounty.connect(poster).createTask("", reward, now + 100)).to.be.revertedWith("bad title");
    await expect(bounty.connect(poster).createTask("x", reward, now - 10)).to.be.revertedWith("deadline past");
  });
  it("accepts submissions from any worker while open", async function () {
    const { bounty, poster, worker1, worker2, reward } = await deploy();
    await bounty.connect(poster).createTask("Logo", reward, (await chainTime()) + 86400);
    await expect(bounty.connect(worker1).submitWork(0, "ipfs://QmWork1"))
      .to.emit(bounty, "WorkSubmitted");
    await bounty.connect(worker2).submitWork(0, "ipfs://QmWork2");
    const s = await bounty.getSubmission(0, 1);
    expect(s.worker).to.equal(worker2.address);
    expect(s.workRef).to.equal("ipfs://QmWork2");
  });
  it("rejects submissions after the deadline and on unknown tasks", async function () {
    const { bounty, poster, worker1, reward } = await deploy();
    await bounty.connect(poster).createTask("T", reward, (await chainTime()) + 3600);
    await ethers.provider.send("evm_increaseTime", [7200]);
    await ethers.provider.send("evm_mine");
    await expect(bounty.connect(worker1).submitWork(0, "ipfs://x")).to.be.revertedWith("deadline passed");
    await expect(bounty.connect(worker1).submitWork(99, "ipfs://x")).to.be.revertedWith("no task");
  });
  it("poster approves one submission and the worker is paid", async function () {
    const { caw, bounty, poster, worker1, worker2, reward } = await deploy();
    await bounty.connect(poster).createTask("T", reward, (await chainTime()) + 86400);
    await bounty.connect(worker1).submitWork(0, "ipfs://a");
    await bounty.connect(worker2).submitWork(0, "ipfs://b");
    const before = await caw.balanceOf(worker2.address);
    await expect(bounty.connect(poster).approveSubmission(0, 1))
      .to.emit(bounty, "TaskApproved");
    expect(await caw.balanceOf(worker2.address)).to.equal(before + reward);
    expect(await caw.balanceOf(await bounty.getAddress())).to.equal(0);
    expect((await bounty.tasks(0)).status).to.equal(1); // Approved
  });
  it("only the poster can approve, and only once", async function () {
    const { bounty, poster, worker1, other, reward } = await deploy();
    await bounty.connect(poster).createTask("T", reward, (await chainTime()) + 86400);
    await bounty.connect(worker1).submitWork(0, "ipfs://a");
    await expect(bounty.connect(other).approveSubmission(0, 0)).to.be.revertedWith("not poster");
    await expect(bounty.connect(poster).approveSubmission(0, 5)).to.be.revertedWith("no submission");
    await bounty.connect(poster).approveSubmission(0, 0);
    await expect(bounty.connect(poster).approveSubmission(0, 0)).to.be.revertedWith("not open");
  });
  it("poster can cancel before any submission and gets a refund", async function () {
    const { caw, bounty, poster, reward } = await deploy();
    await bounty.connect(poster).createTask("T", reward, (await chainTime()) + 86400);
    const before = await caw.balanceOf(poster.address);
    await expect(bounty.connect(poster).cancelTask(0)).to.emit(bounty, "TaskCancelled");
    expect(await caw.balanceOf(poster.address)).to.equal(before + reward);
    expect((await bounty.tasks(0)).status).to.equal(2); // Cancelled
  });
  it("cannot cancel after a submission", async function () {
    const { bounty, poster, worker1, reward } = await deploy();
    await bounty.connect(poster).createTask("T", reward, (await chainTime()) + 86400);
    await bounty.connect(worker1).submitWork(0, "ipfs://a");
    await expect(bounty.connect(poster).cancelTask(0)).to.be.revertedWith("has submissions");
  });
  it("poster reclaims the reward after the deadline, not before", async function () {
    const { caw, bounty, poster, worker1, reward } = await deploy();
    await bounty.connect(poster).createTask("T", reward, (await chainTime()) + 3600);
    await bounty.connect(worker1).submitWork(0, "ipfs://a");
    await expect(bounty.connect(poster).reclaimAfterDeadline(0)).to.be.revertedWith("deadline not passed");
    await ethers.provider.send("evm_increaseTime", [7200]);
    await ethers.provider.send("evm_mine");
    const before = await caw.balanceOf(poster.address);
    await expect(bounty.connect(poster).reclaimAfterDeadline(0)).to.emit(bounty, "TaskReclaimed");
    expect(await caw.balanceOf(poster.address)).to.equal(before + reward);
    expect((await bounty.tasks(0)).status).to.equal(3); // Reclaimed
  });
  it("only the poster can cancel or reclaim", async function () {
    const { bounty, poster, other, reward } = await deploy();
    await bounty.connect(poster).createTask("T", reward, (await chainTime()) + 3600);
    await expect(bounty.connect(other).cancelTask(0)).to.be.revertedWith("not poster");
    await expect(bounty.connect(other).reclaimAfterDeadline(0)).to.be.revertedWith("not poster");
  });
  it("approve after the deadline reverts, reclaim is the only way out", async function () {
    const { bounty, poster, worker1, reward } = await deploy();
    await bounty.connect(poster).createTask("T", reward, (await chainTime()) + 3600);
    await bounty.connect(worker1).submitWork(0, "ipfs://a");
    await ethers.provider.send("evm_increaseTime", [7200]);
    await ethers.provider.send("evm_mine");
    await expect(bounty.connect(poster).approveSubmission(0, 0)).to.be.revertedWith("deadline passed");
    await bounty.connect(poster).reclaimAfterDeadline(0);
    expect((await bounty.tasks(0)).status).to.equal(3);
  });
  it("tasks are independent: two posters, two escrows", async function () {
    const { caw, bounty, poster, worker1, reward } = await deploy();
    await bounty.connect(poster).createTask("A", reward, (await chainTime()) + 86400);
    await bounty.connect(worker1).createTask("B", reward, (await chainTime()) + 86400);
    expect(await caw.balanceOf(await bounty.getAddress())).to.equal(reward * 2n);
    expect(await bounty.taskCount()).to.equal(2n);
  });
});
