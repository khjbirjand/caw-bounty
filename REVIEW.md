# CawBounty — Hostile Review

Findings from a hostile reviewer, and what we changed in the code for each.

## 1. "The poster can approve their own fake submission and drain the escrow"

**The attack:** the poster creates a task, submits "work" from a second wallet they control, approves it, and gets their own reward back — making the bounty a no-op. Worse, a poster could approve a friend's empty submission over a real worker's work.

**What is true:** yes, the poster chooses the winner — that is the design (the poster is the judge of the work). But the money cannot leave the contract except to a submitted worker or back to the poster on cancel/reclaim, and every approval is a public on-chain event, so a poster who always approves themselves is visible to everyone.

**Fix in code:** `approveSubmission` requires `msg.sender == poster`, the task to be `Open`, the deadline not passed, and a submission that exists. The status is set to `Approved` *before* the transfer (checks-effects-interactions), so a second approval is impossible. We did not add an arbiter, because that would add a trusted third party the manifesto forbids — the tradeoff is documented in the README.

## 2. "Reentrancy: the payout calls an ERC20 transfer, and a malicious token could re-enter"

**The attack:** if the CAW token were malicious (or a worker were a contract), the `transfer` inside `approveSubmission` / `cancelTask` / `reclaimAfterDeadline` could call back into the contract and drain the escrow twice.

**Fix in code:** every function that moves funds is guarded by an inline `nonReentrant` lock (the same pattern as the core `CawNameRegistry`), and every payout sets the new status *before* the external call. A second entry reverts on the lock, and even without the lock the status is already changed so there is nothing left to pay out.

## 3. "The poster can cancel after workers did the work and steal their effort"

**The attack:** workers submit, then the poster cancels and gets the full refund — free work.

**Fix in code:** `cancelTask` requires `submissionCount == 0`. Once a single submission exists, cancellation is impossible; the only exits are approval (worker paid) or reclaim after the deadline (poster refunded only if *no* submission was approved). The deadline is therefore the worker's protection window.

## 4. "Deadline games: approve after the deadline, or reclaim while an approval is in flight"

**The attack:** approve a submission after the deadline has passed, or reclaim the reward while the poster is also approving.

**Fix in code:** `approveSubmission` requires `block.timestamp <= deadline`; `reclaimAfterDeadline` requires `block.timestamp > deadline` and status `Open`. The two windows never overlap, and the status flip makes the first completed call win — the second reverts with "not open".

## 5. "A task with a zero reward, an empty title, or a past deadline locks nothing but pollutes the board"

**Fix in code:** `createTask` requires a non-empty title (max 200 chars), `reward > 0`, and `deadline > block.timestamp`. `submitWork` requires a non-empty work reference (max 200 chars) and rejects unknown task IDs.

## 6. "This is just another fake CAW — the tests deploy their own token"

**Fix (documentation + code):** the test token is a `MockCAW` copy kept in `contracts/mocks/`, labelled **TEST ONLY** in its header, with permissionless `mint()` by design. The production contract takes an external CAW address in its constructor and has no mint/burn/upgrade function at all. `scripts/deploy.js` refuses to run without `CAW_ADDRESS` and never deploys the mock.
