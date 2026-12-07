// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

// CawBounty — community bounty board for CAW.
// Anyone posts a task with a CAW reward escrowed in this contract.
// Workers submit work (a hash/URI reference). The poster approves one
// submission and the reward is released to that worker.
// No admin, no owner, no fee, no custody beyond the escrowed reward.
// CAW is an EXTERNAL ERC20 passed in the constructor. This contract
// never mints, burns, changes or redeploys CAW.
// NOT audited. Testnet only. Do NOT deploy to mainnet as-is.

interface IERC20 {
    function transfer(address to, uint256 amount) external returns (bool);
    function transferFrom(address from, address to, uint256 amount) external returns (bool);
}

contract CawBounty {
    IERC20 public immutable caw;

    enum Status { Open, Approved, Cancelled, Reclaimed }

    struct Task {
        address poster;
        string title;
        uint256 reward;
        uint256 deadline;
        Status status;
        uint256 submissionCount;
    }

    struct Submission {
        address worker;
        string workRef; // IPFS hash, URL or content hash of the delivered work
        uint256 submittedAt;
    }

    uint256 public taskCount;
    mapping(uint256 => Task) public tasks;
    mapping(uint256 => Submission[]) public submissions;

    event TaskCreated(uint256 indexed taskId, address indexed poster, string title, uint256 reward, uint256 deadline);
    event WorkSubmitted(uint256 indexed taskId, uint256 indexed submissionId, address indexed worker, string workRef);
    event TaskApproved(uint256 indexed taskId, uint256 indexed submissionId, address indexed worker, uint256 reward);
    event TaskCancelled(uint256 indexed taskId, address indexed poster, uint256 reward);
    event TaskReclaimed(uint256 indexed taskId, address indexed poster, uint256 reward);

    uint256 private _guardStatus = 1;
    modifier nonReentrant() {
        require(_guardStatus == 1, "reentrant");
        _guardStatus = 2;
        _;
        _guardStatus = 1;
    }

    constructor(address _caw) {
        require(_caw != address(0), "no token");
        caw = IERC20(_caw);
    }

    function createTask(string calldata title, uint256 reward, uint256 deadline)
        external
        nonReentrant
        returns (uint256 taskId)
    {
        require(bytes(title).length > 0 && bytes(title).length <= 200, "bad title");
        require(reward > 0, "reward zero");
        require(deadline > block.timestamp, "deadline past");
        taskId = taskCount++;
        tasks[taskId] = Task({
            poster: msg.sender,
            title: title,
            reward: reward,
            deadline: deadline,
            status: Status.Open,
            submissionCount: 0
        });
        require(caw.transferFrom(msg.sender, address(this), reward), "escrow failed");
        emit TaskCreated(taskId, msg.sender, title, reward, deadline);
    }

    function submitWork(uint256 taskId, string calldata workRef) external returns (uint256 submissionId) {
        Task storage t = tasks[taskId];
        require(t.poster != address(0), "no task");
        require(t.status == Status.Open, "not open");
        require(block.timestamp <= t.deadline, "deadline passed");
        require(bytes(workRef).length > 0 && bytes(workRef).length <= 200, "bad workRef");
        submissionId = t.submissionCount++;
        submissions[taskId].push(Submission({worker: msg.sender, workRef: workRef, submittedAt: block.timestamp}));
        emit WorkSubmitted(taskId, submissionId, msg.sender, workRef);
    }

    function approveSubmission(uint256 taskId, uint256 submissionId) external nonReentrant {
        Task storage t = tasks[taskId];
        require(t.poster != address(0), "no task");
        require(msg.sender == t.poster, "not poster");
        require(t.status == Status.Open, "not open");
        require(block.timestamp <= t.deadline, "deadline passed");
        require(submissionId < t.submissionCount, "no submission");
        Submission storage s = submissions[taskId][submissionId];
        t.status = Status.Approved; // state first (checks-effects-interactions)
        require(caw.transfer(s.worker, t.reward), "payout failed");
        emit TaskApproved(taskId, submissionId, s.worker, t.reward);
    }

    /// Poster can cancel only while nobody has submitted yet.
    function cancelTask(uint256 taskId) external nonReentrant {
        Task storage t = tasks[taskId];
        require(t.poster != address(0), "no task");
        require(msg.sender == t.poster, "not poster");
        require(t.status == Status.Open, "not open");
        require(t.submissionCount == 0, "has submissions");
        t.status = Status.Cancelled;
        require(caw.transfer(t.poster, t.reward), "refund failed");
        emit TaskCancelled(taskId, t.poster, t.reward);
    }

    /// After the deadline, with no approved submission, the poster reclaims the reward.
    function reclaimAfterDeadline(uint256 taskId) external nonReentrant {
        Task storage t = tasks[taskId];
        require(t.poster != address(0), "no task");
        require(msg.sender == t.poster, "not poster");
        require(t.status == Status.Open, "not open");
        require(block.timestamp > t.deadline, "deadline not passed");
        t.status = Status.Reclaimed;
        require(caw.transfer(t.poster, t.reward), "refund failed");
        emit TaskReclaimed(taskId, t.poster, t.reward);
    }

    function getSubmission(uint256 taskId, uint256 submissionId) external view returns (address worker, string memory workRef, uint256 submittedAt) {
        Submission storage s = submissions[taskId][submissionId];
        return (s.worker, s.workRef, s.submittedAt);
    }
}
