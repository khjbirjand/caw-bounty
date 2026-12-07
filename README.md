# 🏆 CawBounty — Community Bounties in CAW

✅ **12 tests passing** · 🔍 **Slither: 4 INFO findings, 0 HIGH / 0 MEDIUM** · 🧪 Hardhat

> ⚠️ **Not audited. Testnet only. Do not deploy to mainnet as-is.**

## 🔍 Audit

We ran **Slither 0.11.6** (Trail of Bits' free static-analysis tool) on `contracts/CawBounty.sol` with **solc 0.8.24**: **4 findings, all INFO level — 0 HIGH, 0 MEDIUM**. The only detector type is `timestamp` — the deadline comparisons in `createTask`, `submitWork`, `approveSubmission` and `reclaimAfterDeadline`, which are by design (deadlines last days, so a shift of seconds cannot change any outcome). Full output and the audit-prep package: [AUDIT-PREP.md](../audit-free/AUDIT-PREP.md) · [slither-report.txt](../audit-free/slither-report.txt).

⚠️ *This is a machine check, not a human audit — nothing here may be presented as audited.*

## 🛠️ What we built

We built CawBounty so anyone in the CAW community can post a task and pay for it in CAW, without trusting a middleman. The poster locks the reward in the contract when the task is created. Workers submit their work as a hash or link (for example an IPFS hash). The poster approves one submission and the reward is released to that worker. If nobody is approved before the deadline, the poster can reclaim the reward. The poster can also cancel — but only before anyone has submitted work, so a worker's effort is never thrown away by a cancellation.

There is no admin, no owner, no fee, and no one who can touch the escrowed rewards except the rules written in the contract itself.

## ⚙️ How it works

| Step | What happens |
|---|---|
| 1. `createTask(title, reward, deadline)` | Poster approves CAW to the contract, then creates the task. The reward moves into escrow. |
| 2. `submitWork(taskId, workRef)` | Any worker submits a reference to their work (IPFS hash / URL). |
| 3. `approveSubmission(taskId, submissionId)` | Only the poster, only before the deadline. The chosen worker is paid. |
| 4. `cancelTask(taskId)` | Only the poster, only with zero submissions. Full refund. |
| 5. `reclaimAfterDeadline(taskId)` | Only the poster, only after the deadline with no approved submission. Full refund. |

## 📜 CAW and the manifesto

CAW is an **external ERC20 token**. CawBounty takes its address in the constructor and only ever calls `transferFrom` / `transfer` on it. This contract **never mints, burns, changes, or redeploys CAW**. The token used in the tests is a `MockCAW` copy labelled **TEST ONLY** — it is freely mintable by design and must never be deployed on a live network or mistaken for CAW.

We did **not** build a username registry: bounties work with plain addresses, and usernames are not needed here. There is **no post-quantum claim** anywhere in this project — the contract contains no post-quantum cryptography. No mainnet addresses appear anywhere in this repo, and nothing here claims a real deployment.

## 🟢 Super Simple Quick Start

**Step 1.** Open the terminal.

**Step 2.** Go into this folder:

```
cd caw-bounty
```

**Step 3.** Install the tools (only once):

```
npm install
```

**Step 4.** Run the tests:

```
npx hardhat test
```

**Step 5.** If the last line says `12 passing`, it worked.

**Step 6.** To try it on a test network, set the real CAW address first, then deploy:

```
CAW_ADDRESS=0x... npx hardhat run scripts/deploy.js --network <your-testnet>
```

## 📁 Project structure

```
contracts/CawBounty.sol        — the bounty contract
contracts/mocks/MockCAW.sol    — TEST ONLY ERC-20 stand-in for tests
test/caw-bounty.test.js         — 12 Hardhat tests (success + failure cases)
scripts/deploy.js              — deployment script (needs CAW_ADDRESS)
hardhat.config.js              — Hardhat, Solidity 0.8.24
```

## 📬 Contact

Find us here: 💻 GitHub — [khjbirjand](https://github.com/khjbirjand) (CAW community) · [HamedAsoodeh](https://github.com/HamedAsoodeh)

## 📄 License

MIT — see `LICENSE`.
