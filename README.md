# 🏆 CawBounty — Community Bounties in CAW

✅ **12 tests passing** · 🔍 **Slither: 4 INFO findings, 0 HIGH / 0 MEDIUM** · 🧪 Hardhat

> ⚠️ **Not audited. Testnet only. Do not deploy to mainnet as-is.**
> ⚠️ **ممیزی نشده. فقط تست‌نت. روی مین‌نت مستقر نکنید.**

## 🔍 Audit | ممیزی

**EN —** We ran **Slither 0.11.6** (Trail of Bits' free static-analysis tool) on `contracts/CawBounty.sol` with **solc 0.8.24**: **4 findings, all INFO level — 0 HIGH, 0 MEDIUM**. The only detector type is `timestamp` — the deadline comparisons in `createTask`, `submitWork`, `approveSubmission` and `reclaimAfterDeadline`, which are by design (deadlines last days, so a shift of seconds cannot change any outcome). Full output and the audit-prep package: [AUDIT-PREP.md](../audit-free/AUDIT-PREP.md) · [slither-report.txt](../audit-free/slither-report.txt).

⚠️ *This is a machine check, not a human audit — nothing here may be presented as audited.*

**FA —** ما ابزار **Slither 0.11.6** (ابزار رایگان تحلیل ایستای Trail of Bits) را روی `contracts/CawBounty.sol` با **solc 0.8.24** اجرا کردیم: **۴ مورد، همه در سطح اطلاع‌رسانی — ۰ مورد بحرانی، ۰ مورد متوسط**. تنها نوع یافته `timestamp` است — مقایسه‌های مهلت در `createTask` و `submitWork` و `approveSubmission` و `reclaimAfterDeadline`، که عمدی است (مهلت‌ها چند روزه‌اند و جابه‌جایی چند ثانیه‌ای نتیجه را عوض نمی‌کند). خروجی کامل و بسته آماده‌سازی ممیزی: [AUDIT-PREP.md](../audit-free/AUDIT-PREP.md) · [slither-report.txt](../audit-free/slither-report.txt).

⚠️ *این یک بررسی ماشینی است، نه ممیزی انسانی — هیچ‌چیز اینجا نباید «ممیزی‌شده» معرفی شود.*

## 🛠️ What we built | چه ساختیم

**EN —** We built CawBounty so anyone in the CAW community can post a task and pay for it in CAW, without trusting a middleman. The poster locks the reward in the contract when the task is created. Workers submit their work as a hash or link (for example an IPFS hash). The poster approves one submission and the reward is released to that worker. If nobody is approved before the deadline, the poster can reclaim the reward. The poster can also cancel — but only before anyone has submitted work, so a worker's effort is never thrown away by a cancellation.

There is no admin, no owner, no fee, and no one who can touch the escrowed rewards except the rules written in the contract itself.

**FA —** ما CawBounty را ساختیم تا هر کسی در جامعه CAW بتواند کاری را تعریف کند و پاداش آن را با CAW بپردازد، بدون اینکه به یک واسطه اعتماد کند. کسی که کار را ثبت می‌کند، پاداش را همان موقع ساخت تسک در قرارداد قفل می‌کند. انجام‌دهنده‌ها کارشان را به صورت هش یا لینک (مثلاً هش IPFS) ارسال می‌کنند. ثبت‌کننده یک ارسال را تأیید می‌کند و پاداش به همان انجام‌دهنده می‌رسد. اگر تا مهلت مقرر هیچ ارسالی تأیید نشد، ثبت‌کننده می‌تواند پاداش را پس بگیرد. لغو کار هم فقط پیش از اینکه کسی کاری ارسال کرده باشد ممکن است، تا زحمت یک انجام‌دهنده با لغو دور ریخته نشود.

نه ادمین دارد، نه مالک، نه کارمزد، و هیچ‌کس جز قوانینی که در خود قرارداد نوشته شده نمی‌تواند به پاداش‌های قفل‌شده دست بزند.

## ⚙️ How it works | چطور کار می‌کند

| Step | EN | FA |
|---|---|---|
| 1. `createTask(title, reward, deadline)` | Poster approves CAW to the contract, then creates the task. The reward moves into escrow. | ثبت‌کننده اول به قرارداد اجازه خرج CAW می‌دهد، بعد تسک را می‌سازد. پاداش به امانت می‌رود. |
| 2. `submitWork(taskId, workRef)` | Any worker submits a reference to their work (IPFS hash / URL). | هر انجام‌دهنده‌ای مرجع کارش (هش IPFS یا لینک) را ارسال می‌کند. |
| 3. `approveSubmission(taskId, submissionId)` | Only the poster, only before the deadline. The chosen worker is paid. | فقط ثبت‌کننده، فقط پیش از مهلت. انجام‌دهنده انتخاب‌شده پول را می‌گیرد. |
| 4. `cancelTask(taskId)` | Only the poster, only with zero submissions. Full refund. | فقط ثبت‌کننده، فقط وقتی هنوز هیچ ارسالی نیست. بازپرداخت کامل. |
| 5. `reclaimAfterDeadline(taskId)` | Only the poster, only after the deadline with no approved submission. Full refund. | فقط ثبت‌کننده، فقط بعد از مهلت و وقتی هیچ ارسالی تأیید نشده. بازپرداخت کامل. |

## 📜 CAW and the manifesto | توکن CAW و مانیفست

**EN —** CAW is an **external ERC20 token**. CawBounty takes its address in the constructor and only ever calls `transferFrom` / `transfer` on it. This contract **never mints, burns, changes, or redeploys CAW**. The token used in the tests is a `MockCAW` copy labelled **TEST ONLY** — it is freely mintable by design and must never be deployed on a live network or mistaken for CAW.

We did **not** build a username registry: bounties work with plain addresses, and usernames are not needed here. There is **no post-quantum claim** anywhere in this project — the contract contains no post-quantum cryptography. No mainnet addresses appear anywhere in this repo, and nothing here claims a real deployment.

**FA —** توکن CAW یک **توکن ERC20 خارجی** است. قرارداد CawBounty آدرس آن را در سازنده می‌گیرد و فقط `transferFrom` و `transfer` را روی آن صدا می‌زند. این قرارداد **هرگز CAW را مینت، سوزاندن، تغییر یا بازاستقرار نمی‌کند**. توکنی که در تست‌ها استفاده شده یک کپی `MockCAW` با برچسب **فقط تستی** است — عمداً آزادانه قابل مینت است و هرگز نباید روی شبکه واقعی مستقر شود یا با CAW اشتباه گرفته شود.

ما **رجیستری نام کاربری نساختیم**: جایزه‌ها با آدرس ساده کار می‌کنند و اینجا نام کاربری لازم نیست. در این پروژه **هیچ ادعای پساکوانتومی** نیست — قرارداد هیچ رمزنگاری پساکوانتومی ندارد. هیچ آدرس مین‌نتی در این ریپو نیست و چیزی هم ادعای استقرار واقعی نمی‌کند.

## 🟢 Super Simple Quick Start | شروع خیلی ساده

**Step 1.** Open the terminal.
**قدم ۱.** ترمینال را باز کن.

**Step 2.** Go into this folder:
**قدم ۲.** برو داخل همین پوشه:

```
cd caw-bounty
```

**Step 3.** Install the tools (only once):
**قدم ۳.** ابزارها را نصب کن (فقط یک بار):

```
npm install
```

**Step 4.** Run the tests:
**قدم ۴.** تست‌ها را اجرا کن:

```
npx hardhat test
```

**Step 5.** If the last line says `12 passing`, it worked.
**قدم ۵.** اگر خط آخر `12 passing` بود، یعنی درست کار کرده است.

**Step 6.** To try it on a test network, set the real CAW address first, then deploy:
**قدم ۶.** برای امتحان روی شبکه تستی، اول آدرس واقعی CAW را بده و بعد مستقر کن:

```
CAW_ADDRESS=0x... npx hardhat run scripts/deploy.js --network <your-testnet>
```

## 📁 Project structure | ساختار پروژه

```
contracts/CawBounty.sol        — the bounty contract
contracts/mocks/MockCAW.sol    — TEST ONLY ERC-20 stand-in for tests
test/caw-bounty.test.js         — 12 Hardhat tests (success + failure cases)
scripts/deploy.js              — deployment script (needs CAW_ADDRESS)
hardhat.config.js              — Hardhat, Solidity 0.8.24
```

## 📄 License | مجوز

MIT — see `LICENSE`.
