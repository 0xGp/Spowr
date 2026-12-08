// SPDX-License-Identifier: MIT
pragma solidity ^0.8.26;

import {IERC20} from "./interfaces/IERC20.sol";

/// @title SalaryStream
/// @notice Funded salary streams: Employer locks a Deposit; Worker withdraws Accrued;
///         Cancel returns only Unvested (Clawback Rule). Manager may create within a spend cap.
///         Worker may assign a claimant who can withdraw (Stream Claim prototype).
contract SalaryStream {
    struct Stream {
        address employer;
        address worker;
        uint128 deposit;
        uint128 withdrawn;
        uint64 start;
        uint64 end;
        bool cancelled;
    }

    struct Org {
        address manager;
        uint128 maxPerStream;
    }

    IERC20 public immutable token;
    uint256 public nextStreamId;
    mapping(uint256 => Stream) public streams;
    /// @notice Optional withdraw caller besides Worker (Stream Claim).
    mapping(uint256 => address) public claimant;
    mapping(address => Org) public orgs;

    event StreamCreated(
        uint256 indexed streamId,
        address indexed employer,
        address indexed worker,
        uint256 deposit,
        uint64 start,
        uint64 end
    );
    event Withdrawn(uint256 indexed streamId, address indexed to, uint256 amount);
    event Cancelled(uint256 indexed streamId, uint256 toWorker, uint256 toEmployer);
    event ManagerSet(address indexed employer, address indexed manager, uint128 maxPerStream);
    event ClaimantAssigned(uint256 indexed streamId, address indexed claimant);

    error ZeroAddress();
    error ZeroAmount();
    error BadSchedule();
    error TransferFailed();
    error NotWorker();
    error NotEmployer();
    error NothingToWithdraw();
    error AlreadyCancelled();
    error UnknownStream();
    error NotManager();
    error ExceedsCap();
    error NotAuthorized();

    /// @param token_ tUSD8 (or test mock) ERC-20 with 6 decimals on Aevum.
    constructor(address token_) {
        if (token_ == address(0)) revert ZeroAddress();
        token = IERC20(token_);
    }

    /// @notice Employer sets a Manager and per-stream spend cap (0 disables manager creates).
    function setManager(address manager, uint128 maxPerStream) external {
        orgs[msg.sender] = Org({manager: manager, maxPerStream: maxPerStream});
        emit ManagerSet(msg.sender, manager, maxPerStream);
    }

    /// @notice Create a Salary Stream; Employer is msg.sender and pays the Deposit.
    function createStream(address worker, uint256 amount, uint64 start, uint64 end)
        external
        returns (uint256 streamId)
    {
        return _create(msg.sender, msg.sender, worker, amount, start, end);
    }

    /// @notice Manager creates a stream funded by Employer, within maxPerStream.
    function createStreamAsManager(
        address employer,
        address worker,
        uint256 amount,
        uint64 start,
        uint64 end
    ) external returns (uint256 streamId) {
        Org memory org = orgs[employer];
        if (org.manager == address(0) || msg.sender != org.manager) revert NotManager();
        if (org.maxPerStream == 0 || amount > org.maxPerStream) revert ExceedsCap();
        return _create(employer, employer, worker, amount, start, end);
    }

    /// @notice Worker assigns who may call withdraw (self or StreamClaim / buyer).
    function assignClaimant(uint256 streamId, address newClaimant) external {
        Stream storage s = streams[streamId];
        if (s.employer == address(0)) revert UnknownStream();
        if (msg.sender != s.worker) revert NotWorker();
        if (s.cancelled) revert AlreadyCancelled();
        claimant[streamId] = newClaimant;
        emit ClaimantAssigned(streamId, newClaimant);
    }

    /// @notice Accrued amount for a stream at the current timestamp (not net of withdrawn).
    function accrued(uint256 streamId) public view returns (uint256) {
        Stream storage s = streams[streamId];
        if (s.employer == address(0)) revert UnknownStream();
        return _accrued(s, block.timestamp);
    }

    /// @notice Withdrawable = Accrued − withdrawn.
    function withdrawable(uint256 streamId) public view returns (uint256) {
        Stream storage s = streams[streamId];
        if (s.employer == address(0)) revert UnknownStream();
        if (s.cancelled) return 0;
        return _accrued(s, block.timestamp) - s.withdrawn;
    }

    /// @notice Worker or assigned claimant withdraws newly Accrued funds to the Worker address.
    function withdraw(uint256 streamId) external {
        Stream storage s = streams[streamId];
        if (s.employer == address(0)) revert UnknownStream();
        if (s.cancelled) revert AlreadyCancelled();
        if (msg.sender != s.worker && msg.sender != claimant[streamId]) revert NotAuthorized();

        uint256 totalAccrued = _accrued(s, block.timestamp);
        uint256 amount = totalAccrued - s.withdrawn;
        if (amount == 0) revert NothingToWithdraw();

        s.withdrawn = uint128(totalAccrued);
        address to = s.worker;
        // If a non-worker claimant calls, pay the claimant (buyer of Stream Claim).
        if (msg.sender == claimant[streamId] && msg.sender != s.worker) {
            to = msg.sender;
        }
        emit Withdrawn(streamId, to, amount);
        if (!token.transfer(to, amount)) revert TransferFailed();
    }

    /// @notice Employer cancels: Worker keeps Accrued unpaid; Unvested returns to Employer.
    function cancel(uint256 streamId) external {
        Stream storage s = streams[streamId];
        if (s.employer == address(0)) revert UnknownStream();
        if (msg.sender != s.employer) revert NotEmployer();
        if (s.cancelled) revert AlreadyCancelled();

        uint256 totalAccrued = _accrued(s, block.timestamp);
        uint256 toWorker = totalAccrued - s.withdrawn;
        uint256 toEmployer = uint256(s.deposit) - totalAccrued;

        s.cancelled = true;
        s.withdrawn = uint128(totalAccrued);
        emit Cancelled(streamId, toWorker, toEmployer);

        if (toWorker > 0) {
            if (!token.transfer(s.worker, toWorker)) revert TransferFailed();
        }
        if (toEmployer > 0) {
            if (!token.transfer(s.employer, toEmployer)) revert TransferFailed();
        }
    }

    function _create(
        address payer,
        address employer,
        address worker,
        uint256 amount,
        uint64 start,
        uint64 end
    ) private returns (uint256 streamId) {
        if (worker == address(0) || employer == address(0)) revert ZeroAddress();
        if (amount == 0) revert ZeroAmount();
        if (end <= start) revert BadSchedule();
        if (amount > type(uint128).max) revert ZeroAmount();

        if (!token.transferFrom(payer, address(this), amount)) revert TransferFailed();

        streamId = ++nextStreamId;
        streams[streamId] = Stream({
            employer: employer,
            worker: worker,
            deposit: uint128(amount),
            withdrawn: 0,
            start: start,
            end: end,
            cancelled: false
        });

        emit StreamCreated(streamId, employer, worker, amount, start, end);
    }

    function _accrued(Stream storage s, uint256 timestamp) private view returns (uint256) {
        if (timestamp <= s.start) return 0;
        if (timestamp >= s.end) return s.deposit;
        uint256 elapsed = timestamp - s.start;
        uint256 span = uint256(s.end) - s.start;
        return (uint256(s.deposit) * elapsed) / span;
    }
}
